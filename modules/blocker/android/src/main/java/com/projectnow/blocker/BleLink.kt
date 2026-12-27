package com.projectnow.blocker

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.BluetoothStatusCodes
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import java.util.UUID

enum class LinkState(val id: String) {
  NOT_CHOSEN("not_chosen"),
  NO_PERMISSION("no_permission"),
  BLUETOOTH_OFF("bluetooth_off"),
  NOT_PAIRED("not_paired"),
  SEARCHING("searching"),

  /** Linked, but the device offers no range: old firmware, or Android remembers its old services. */
  NO_RANGE("no_range"),
  CONNECTED("connected"),
}

/**
 * Keeps a GATT client on the paired Focus Device. The system already holds a Bluetooth link to it as a
 * media remote; this attaches to that link, and reconnects by itself. Never scans. Main thread only.
 */
@SuppressLint("MissingPermission") // Every entry point goes through ensure(), which checks it.
class BleLink(private val context: Context, private val handler: Handler, private val onChange: () -> Unit) {
  var state = LinkState.NOT_CHOSEN
    private set

  /** Latest range message, or null when there is none to trust. */
  var reading: RangeReading? = null
    private set

  /** Latest news of a calibration started from the app, or null when none is running on this link. */
  var calibration: CalibrationStep? = null
    private set

  private val queue = GattQueue()
  private val bluetooth = context.getSystemService(BluetoothManager::class.java)
  private var address: String? = null
  private var gatt: BluetoothGatt? = null
  private var retryDelayMs = FIRST_RETRY_MS
  private var subscriptionsLeft = 0
  private var retryPending = false

  private val retry = Runnable {
    retryPending = false
    ensure()
  }
  private val attachToLink = Runnable {
    if (state != LinkState.CONNECTED && state != LinkState.NO_RANGE) restart("link is up but GATT is not")
  }
  private val setupTimeout = Runnable { fail("setup timed out") }
  private val staleReading = Runnable {
    DebugLog.add("No range message for ${READING_VALID_MS / 1000}s, counting as away")
    setReading(null)
  }

  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (intent.action == BluetoothAdapter.ACTION_STATE_CHANGED) {
        when (intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, -1)) {
          BluetoothAdapter.STATE_ON -> restart("Bluetooth on")
          BluetoothAdapter.STATE_TURNING_OFF, BluetoothAdapter.STATE_OFF -> restart("Bluetooth off")
        }
        return
      }
      val device = IntentCompat.getParcelableExtra(intent, BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
      if (device == null || device.address != address) return
      when (intent.action) {
        // Our own client usually connects within this time; then nothing is left to do.
        BluetoothDevice.ACTION_ACL_CONNECTED -> {
          DebugLog.add("Link up")
          handler.removeCallbacks(attachToLink)
          handler.postDelayed(attachToLink, ATTACH_WAIT_MS)
        }
        BluetoothDevice.ACTION_ACL_DISCONNECTED -> {
          DebugLog.add("Link down")
          handler.removeCallbacks(attachToLink)
        }
        BluetoothDevice.ACTION_BOND_STATE_CHANGED ->
          when (intent.getIntExtra(BluetoothDevice.EXTRA_BOND_STATE, -1)) {
            BluetoothDevice.BOND_BONDED -> restart("paired")
            BluetoothDevice.BOND_NONE -> restart("unpaired")
          }
      }
    }
  }

  private val callback = object : BluetoothGattCallback() {
    override fun onConnectionStateChange(client: BluetoothGatt, status: Int, newState: Int) = onMain(client) {
      if (status == BluetoothGatt.GATT_SUCCESS && newState == BluetoothProfile.STATE_CONNECTED) {
        DebugLog.add("GATT connected, discovering services")
        discover(client)
      } else {
        fail("GATT disconnected, status $status")
      }
    }

    override fun onServicesDiscovered(client: BluetoothGatt, status: Int) = onMain(client) {
      if (status != BluetoothGatt.GATT_SUCCESS) return@onMain fail("service discovery failed, status $status")
      val range = client.getService(RangeReading.SERVICE)?.getCharacteristic(RangeReading.RANGE)
      if (range == null) {
        handler.removeCallbacks(setupTimeout)
        DebugLog.add("Connected without a range service: ${client.services.joinToString { it.uuid.toString().substring(4, 8) }}")
        retryDelayMs = FIRST_RETRY_MS
        setState(LinkState.NO_RANGE)
      } else {
        // Subscribe to everything first, then ask for the range: the device does not notice a second
        // subscription on a link that stayed up, so it would not send one by itself.
        val items = listOfNotNull(range, client.getService(RangeReading.SERVICE)?.getCharacteristic(CalibrationStep.CHARACTERISTIC))
        subscriptionsLeft = items.size
        items.forEach { item -> queue.add { subscribe(client, item) } }
        queue.add { client.readCharacteristic(range) }
      }
    }

    override fun onDescriptorWrite(client: BluetoothGatt, descriptor: BluetoothGattDescriptor, status: Int) =
      onMain(client) {
        if (status != BluetoothGatt.GATT_SUCCESS) return@onMain fail("subscribing failed, status $status")
        if (--subscriptionsLeft > 0) return@onMain queue.finished()
        handler.removeCallbacks(setupTimeout)
        retryDelayMs = FIRST_RETRY_MS
        DebugLog.add("Focus Device connected, range on")
        setState(LinkState.CONNECTED)
        queue.finished()
      }

    override fun onCharacteristicWrite(client: BluetoothGatt, item: BluetoothGattCharacteristic, status: Int) =
      onMain(client) {
        if (status != BluetoothGatt.GATT_SUCCESS) DebugLog.add("The Focus Device refused a write, status $status")
        queue.finished()
      }

    override fun onCharacteristicRead(
      client: BluetoothGatt,
      item: BluetoothGattCharacteristic,
      value: ByteArray,
      status: Int,
    ) = onMain(client) {
      if (status == BluetoothGatt.GATT_SUCCESS) received(value)
      queue.finished()
    }

    override fun onCharacteristicChanged(client: BluetoothGatt, item: BluetoothGattCharacteristic, value: ByteArray) =
      onMain(client) {
        if (item.uuid == CalibrationStep.CHARACTERISTIC) calibrationReceived(value) else received(value)
      }

    // Before Android 13 only these two are called. The value is copied at once: the object is reused.
    @Deprecated("Replaced in API 33")
    @Suppress("DEPRECATION")
    override fun onCharacteristicRead(client: BluetoothGatt, item: BluetoothGattCharacteristic, status: Int) =
      onCharacteristicRead(client, item, item.value?.copyOf() ?: ByteArray(0), status)

    @Deprecated("Replaced in API 33")
    @Suppress("DEPRECATION")
    override fun onCharacteristicChanged(client: BluetoothGatt, item: BluetoothGattCharacteristic) =
      onCharacteristicChanged(client, item, item.value?.copyOf() ?: ByteArray(0))

    // The device's services changed, as after a firmware update.
    override fun onServiceChanged(client: BluetoothGatt) = onMain(client) {
      DebugLog.add("Services changed")
      queue.clear()
      discover(client)
    }
  }

  fun start() {
    val filter = IntentFilter().apply {
      addAction(BluetoothAdapter.ACTION_STATE_CHANGED)
      addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
      addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
      addAction(BluetoothDevice.ACTION_BOND_STATE_CHANGED)
    }
    // Sent by the Bluetooth app, which is not the system user: a non-exported receiver would miss them.
    // All four are protected broadcasts, so other apps cannot fake them.
    ContextCompat.registerReceiver(context, receiver, filter, ContextCompat.RECEIVER_EXPORTED)
  }

  fun stop() {
    context.unregisterReceiver(receiver)
    close()
  }

  /** Follow this device. Also call it when something may have changed, such as a new permission. */
  fun follow(next: String?) {
    if (next != address) {
      address = next
      restart(if (next == null) "no Focus Device chosen" else "Focus Device chosen")
    } else {
      ensure()
    }
  }

  /** Ask for a fresh reading, for showing the distance live. Skipped while something else is running. */
  fun readRange() {
    val client = gatt ?: return
    val range = client.getService(RangeReading.SERVICE)?.getCharacteristic(RangeReading.RANGE) ?: return
    if (state == LinkState.CONNECTED && !queue.busy) queue.add { client.readCharacteristic(range) }
  }

  /** The device saves it and answers with a range message that carries the new value. */
  fun setBlockDistance(cm: Int) {
    val client = gatt ?: return
    val settings = client.getService(RangeReading.SERVICE)?.getCharacteristic(RangeReading.SETTINGS) ?: return
    DebugLog.add("Setting the blocking distance to $cm cm")
    queue.add { write(client, settings, RangeReading.encodeBlock(cm)) }
  }

  /** One of [CalibrationStep.COMMANDS]. The device answers with a [calibration] step. */
  fun calibrate(command: String) {
    val client = gatt ?: return
    val item = client.getService(RangeReading.SERVICE)?.getCharacteristic(CalibrationStep.CHARACTERISTIC) ?: return
    DebugLog.add("Calibration: $command")
    if (command != "next") setCalibration(null)
    queue.add { write(client, item, CalibrationStep.encode(command)) }
  }

  private fun calibrationReceived(value: ByteArray) {
    val next = CalibrationStep.parse(value) ?: return DebugLog.add("Calibration message not understood")
    DebugLog.add("Calibration: ${next.state}, step ${next.step}, ${next.why}")
    setCalibration(next.takeIf { it.state != "idle" })
  }

  private fun setCalibration(next: CalibrationStep?) {
    if (next == calibration) return
    calibration = next
    onChange()
  }

  private fun discover(client: BluetoothGatt) {
    handler.removeCallbacks(setupTimeout)
    handler.postDelayed(setupTimeout, SETUP_TIMEOUT_MS)
    if (!client.discoverServices()) fail("service discovery did not start")
  }

  private fun received(value: ByteArray) {
    val next = RangeReading.parse(value) ?: return DebugLog.add("Range message not understood")
    if (next.inRange != reading?.inRange) DebugLog.add(if (next.inRange) "In range" else "Out of range")
    handler.removeCallbacks(staleReading)
    handler.postDelayed(staleReading, READING_VALID_MS)
    setReading(next)
  }

  private fun setReading(next: RangeReading?) {
    if (next == reading) return
    reading = next
    onChange()
  }

  // Android 13 replaced the calls that keep the value on the shared object.

  @Suppress("DEPRECATION")
  private fun subscribe(client: BluetoothGatt, item: BluetoothGattCharacteristic): Boolean {
    val descriptor = item.getDescriptor(CLIENT_CONFIG) ?: return false
    if (!client.setCharacteristicNotification(item, true)) return false
    val on = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      return client.writeDescriptor(descriptor, on) == BluetoothStatusCodes.SUCCESS
    }
    descriptor.value = on
    return client.writeDescriptor(descriptor)
  }

  @Suppress("DEPRECATION")
  private fun write(client: BluetoothGatt, item: BluetoothGattCharacteristic, value: ByteArray): Boolean {
    val type = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      return client.writeCharacteristic(item, value, type) == BluetoothStatusCodes.SUCCESS
    }
    item.writeType = type
    item.value = value
    return client.writeCharacteristic(item)
  }

  private fun restart(why: String) {
    DebugLog.add("Bluetooth: $why")
    close()
    retryDelayMs = FIRST_RETRY_MS
    ensure()
  }

  private fun ensure() {
    val adapter = bluetooth?.adapter
    val target = address
    val problem = when {
      target == null -> LinkState.NOT_CHOSEN
      !canConnect(context) -> LinkState.NO_PERMISSION
      adapter == null || !adapter.isEnabled -> LinkState.BLUETOOTH_OFF
      else -> null
    }
    if (problem != null) return setState(problem)
    if (gatt != null || retryPending) return

    val device = adapter?.bondedDevices?.find { it.address == target } ?: return setState(LinkState.NOT_PAIRED)
    setState(LinkState.SEARCHING)
    // Already linked as a media remote: attach now. Otherwise let the system connect when it appears.
    val linked = bluetooth.getConnectedDevices(BluetoothProfile.GATT).any { it.address == target }
    gatt = connect(device, autoConnect = !linked)
    if (gatt == null) fail("connectGatt returned nothing")
  }

  /** Deprecated in API 37 for a settings object, but it is the one call that works on every version. */
  @Suppress("DEPRECATION")
  private fun connect(device: BluetoothDevice, autoConnect: Boolean): BluetoothGatt? {
    DebugLog.add("Connecting, autoConnect=$autoConnect")
    return device.connectGatt(context, autoConnect, callback, BluetoothDevice.TRANSPORT_LE)
  }

  private fun fail(why: String) {
    DebugLog.add("$why; retry in ${retryDelayMs / 1000}s")
    close()
    setState(LinkState.SEARCHING)
    retryPending = true
    handler.postDelayed(retry, retryDelayMs)
    retryDelayMs = minOf(retryDelayMs * 2, MAX_RETRY_MS)
  }

  /** Always closes the client: a leaked one causes status 133 on later attempts. */
  private fun close() {
    handler.removeCallbacks(retry)
    handler.removeCallbacks(attachToLink)
    handler.removeCallbacks(setupTimeout)
    handler.removeCallbacks(staleReading)
    queue.clear()
    reading = null
    calibration = null
    retryPending = false
    val client = gatt ?: return
    gatt = null
    client.disconnect()
    client.close()
  }

  private fun setState(next: LinkState) {
    if (next == state) return
    state = next
    onChange()
  }

  /** Callbacks arrive on a Bluetooth thread, sometimes from a client that was already replaced. */
  private fun onMain(client: BluetoothGatt, block: () -> Unit) {
    handler.post { if (client === gatt) block() }
  }

  companion object {
    private const val FIRST_RETRY_MS = 1_000L
    private const val MAX_RETRY_MS = 30_000L
    private const val ATTACH_WAIT_MS = 3_000L
    private const val SETUP_TIMEOUT_MS = 15_000L

    /** The device repeats itself every 10 s, so this is three missed messages. */
    private const val READING_VALID_MS = 35_000L
    private val CLIENT_CONFIG = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

    fun canConnect(context: Context) = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

    /** Paired devices as address to name. Empty without permission. */
    fun paired(context: Context): List<Pair<String, String>> {
      if (!canConnect(context)) return emptyList()
      val adapter = context.getSystemService(BluetoothManager::class.java)?.adapter ?: return emptyList()
      return adapter.bondedDevices.orEmpty().map { it.address to (it.name ?: it.address) }.sortedBy { it.second }
    }
  }
}
