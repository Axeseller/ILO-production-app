package com.projectnow.blocker

import android.accessibilityservice.AccessibilityService
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import androidx.core.content.ContextCompat
import java.util.TimeZone
import java.util.concurrent.CopyOnWriteArraySet

/**
 * Enforcement. The system starts this service after a reboot and restarts it if the process dies, so
 * blocking never depends on the UI or JavaScript. Everything runs on the main thread.
 */
class BlockerService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val evaluateTask = Runnable { evaluate() }
  private val onRulesChanged: () -> Unit = {
    handler.post {
      if (connected) link.follow(store.deviceAddress)
      evaluate()
    }
  }
  private val range = RangeState()

  private lateinit var store: RulesStore
  private lateinit var neverBlock: NeverBlock
  private lateinit var overlay: BlockOverlay
  private lateinit var alarm: AlarmScheduler
  private lateinit var link: BleLink
  private lateinit var dns: DnsSync
  private var ownActivity: String? = null
  private var currentPackage: String? = null
  private var connected = false

  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (intent.action == Intent.ACTION_USER_PRESENT) {
        neverBlock.refresh()
        link.follow(store.deviceAddress)
        // The lock screen can still report itself as showing at this moment.
        handler.postDelayed(evaluateTask, UNLOCK_SETTLE_MS)
      }
      evaluate()
    }
  }

  override fun onServiceConnected() {
    if (connected) return
    store = RulesStore.get(this)
    neverBlock = NeverBlock(this)
    overlay = BlockOverlay(this, { store.language }, ::openPass) { performGlobalAction(GLOBAL_ACTION_HOME) }
    alarm = AlarmScheduler(this, handler, ::evaluate)
    link = BleLink(this, handler, ::evaluate)
    dns = DnsSync(this, handler, store, ::evaluate)
    ownActivity = packageManager.getLaunchIntentForPackage(packageName)?.component?.className
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_USER_PRESENT)
      addAction(Intent.ACTION_TIME_CHANGED)
      addAction(Intent.ACTION_TIMEZONE_CHANGED)
    }
    ContextCompat.registerReceiver(this, receiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    store.addListener(onRulesChanged)
    connected = true
    running = this
    DebugLog.add("Service connected, ${store.rules.apps.size} chosen apps")
    link.start()
    dns.start()
    link.follow(store.deviceAddress)
    evaluate()
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent) {
    if (!connected || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val name = event.packageName?.toString() ?: return
    if (name in neverBlock.passing) return
    if (name == currentPackage) return
    // Our own overlay also sends events. Only the app's real screen counts as leaving the other app.
    val window = event.className?.toString()
    if (name == packageName && window != ownActivity) return
    if (isFloatingWindow(window) && store.rules.apps.none { it.packageName == name }) return
    currentPackage = name
    evaluate()
  }

  override fun onInterrupt() = Unit

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    if (!connected) return
    // Rebuild for a new language, font size or orientation.
    overlay.hide()
    evaluate()
  }

  override fun onDestroy() {
    if (connected) {
      connected = false
      running = null
      unregisterReceiver(receiver)
      store.removeListener(onRulesChanged)
      handler.removeCallbacks(evaluateTask)
      alarm.schedule(null)
      link.stop()
      dns.stop()
      overlay.hide()
      DebugLog.add("Service stopped")
      publish(null)
    }
    super.onDestroy()
  }

  private fun input(): EngineInput {
    val elapsedMs = SystemClock.elapsedRealtime()
    // Connected without a reading counts as away.
    range.update(store.pretendNear || link.reading?.inRange == true, elapsedMs)
    return EngineInput(
      nowMs = System.currentTimeMillis(),
      timeZone = TimeZone.getDefault().id,
      inRange = range.inRange(elapsedMs),
      passes = store.passes,
      rules = store.rules,
    )
  }

  private fun evaluate() {
    if (!connected) return
    val input = input()
    store.savePasses(PolicyEngine.survivingPasses(input))

    val name = currentPackage
    val decision = if (name == null || name in neverBlock) OPEN else PolicyEngine.decide(input, name)
    if (name == null || decision.verdict == AppVerdict.OPEN || screenLockedOrOff()) {
      overlay.hide()
    } else {
      overlay.show(name, decision)
    }

    val lock = lockStatus(input)
    // The app's own screens show locks and passes too, so their next change counts as well.
    alarm.schedule((store.passes.map { it.endsAtMs } + listOfNotNull(decision.nextChangeAtMs, lock?.nextChangeAtMs)).minOrNull())
    handler.removeCallbacks(leaveTask)
    range.remainingMs(SystemClock.elapsedRealtime())?.let { handler.postDelayed(leaveTask, it) }
    dns.update(DnsReport.of(input, WebsiteServices.get(this)))
    publish(Status(input.inRange, link.state, link.reading, link.calibration, lock, store.passes, dns.status))
  }

  /** What holds every chosen app right now, whichever app is open. Null when no app is chosen. */
  private fun lockStatus(input: EngineInput): Decision? =
    // Locks cover all chosen apps alike, so any of them answers. Passes never affect a lock.
    input.rules.apps.firstOrNull()?.let { PolicyEngine.decide(input.copy(passes = emptyList()), it.packageName) }

  private val leaveTask = Runnable { evaluate() }

  private fun openPass(name: String) {
    val pass = PolicyEngine.startPass(input(), name)
    if (pass != null) {
      store.savePasses(store.passes + pass)
      DebugLog.add("Pass started: $name")
    }
    evaluate()
  }

  /** Accessibility overlays sit above the lock screen, so the block screen must come down for it. */
  private fun screenLockedOrOff() =
    !getSystemService(PowerManager::class.java).isInteractive ||
      getSystemService(KeyguardManager::class.java).isKeyguardLocked

  data class Status(
    val inRange: Boolean,
    val link: LinkState,
    val reading: RangeReading?,
    val calibration: CalibrationStep?,
    val lock: Decision?,
    val passes: List<Pass>,
    val dns: DnsSync.Status?,
  )

  companion object {
    private const val UNLOCK_SETTLE_MS = 500L
    private val OPEN = Decision(AppVerdict.OPEN, LockReason.NONE)
    private val listeners = CopyOnWriteArraySet<() -> Unit>()

    /** Null while the service is not running. */
    @Volatile
    var status: Status? = null
      private set

    @Volatile
    private var running: BlockerService? = null

    /** Runs on the service's thread; does nothing while the service is off. */
    fun withLink(block: (BleLink) -> Unit) {
      val service = running ?: return
      service.handler.post { if (service.connected) block(service.link) }
    }

    fun addStatusListener(listener: () -> Unit) = listeners.add(listener)

    fun removeStatusListener(listener: () -> Unit) = listeners.remove(listener)

    /**
     * Screens report their activity or dialog class. Bubbles, islands and other apps' overlays report a
     * plain view class: they float above the current app, which is still the one in use.
     */
    internal fun isFloatingWindow(className: String?) =
      className != null && (className.startsWith("android.view.") || className.startsWith("android.widget."))

    private fun publish(next: Status?) {
      if (next == status) return
      status = next
      listeners.forEach { it() }
    }
  }
}
