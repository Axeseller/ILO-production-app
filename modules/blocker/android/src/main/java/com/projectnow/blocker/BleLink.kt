package com.projectnow.blocker

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat

enum class LinkState(val id: String) {
  NOT_CHOSEN("not_chosen"),
  NO_PERMISSION("no_permission"),
  BLUETOOTH_OFF("bluetooth_off"),
  NOT_PAIRED("not_paired"),
  SEARCHING("searching"),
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

  private val bluetooth = context.getSystemService(BluetoothManager::class.java)
  private var address: String? = null
  private var gatt: BluetoothGatt? = null
  private var retryDelayMs = FIRST_RETRY_MS
  private var retryPending = false

  private val retry = Runnable {
    retryPending = false
    ensure()
  }
  private val attachToLink = Runnable {
    if (state != LinkState.CONNECTED) restart("link is up but GATT is not")
  }
  private val discoveryTimeout = Runnable { fail("service discovery timed out") }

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
        handler.postDelayed(discoveryTimeout, DISCOVERY_TIMEOUT_MS)
        if (!client.discoverServices()) fail("service discovery did not start")
      } else {
        fail("GATT disconnected, status $status")
      }
    }

    override fun onServicesDiscovered(client: BluetoothGatt, status: Int) = onMain(client) {
      if (status != BluetoothGatt.GATT_SUCCESS) return@onMain fail("service discovery failed, status $status")
      handler.removeCallbacks(discoveryTimeout)
      // Android may hide the HID service (0x1812) from apps, so its absence here is not a failure.
      DebugLog.add("Focus Device connected, services: ${client.services.joinToString { it.uuid.toString().substring(4, 8) }}")
      retryDelayMs = FIRST_RETRY_MS
      setState(LinkState.CONNECTED)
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
    handler.removeCallbacks(discoveryTimeout)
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
    private const val DISCOVERY_TIMEOUT_MS = 15_000L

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
