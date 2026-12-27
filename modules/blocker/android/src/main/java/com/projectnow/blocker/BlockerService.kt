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
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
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
  private lateinit var browsers: BrowserWatch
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
    browsers = BrowserWatch(this, handler, ::focusedApp, { overlay.visible }, ::evaluate)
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
    if (!connected) return
    if (event.eventType == AccessibilityEvent.TYPE_WINDOWS_CHANGED) return confirmFrontIn(WINDOWS_SETTLE_MS)
    val name = event.packageName?.toString() ?: return
    browsers.onEvent(name)
    if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    if (name == currentPackage) browsers.lookAgain()
    if (name in neverBlock.passing) return
    if (name == currentPackage) return
    // Our own overlay also sends events. Only the app's real screen counts as leaving the other app.
    val window = event.className?.toString()
    if (name == packageName && window != ownActivity) return
    if (isFloatingWindow(window) && store.rules.apps.none { it.packageName == name }) return
    currentPackage = name
    evaluate()
    confirmFrontIn(FRONT_SETTLE_MS)
  }

  /**
   * Events alone can be wrong about the app in front. After a swipe home that is let go halfway, the
   * launcher's event arrives last although the app never left, and the app sends no new one.
   */
  private val confirmFront = Runnable {
    val name = focusedApp()?.packageName?.toString() ?: return@Runnable
    if (!connected || name == currentPackage || name in neverBlock.passing) return@Runnable
    currentPackage = name
    evaluate()
  }

  private fun confirmFrontIn(delayMs: Long) {
    handler.removeCallbacks(confirmFront)
    handler.postDelayed(confirmFront, delayMs)
  }

  /** The app window that has the focus. The block screen never takes it, so this is the app underneath. */
  private fun focusedApp(): AccessibilityNodeInfo? =
    windows.firstOrNull { it.type == AccessibilityWindowInfo.TYPE_APPLICATION && it.isFocused }?.root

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
      handler.removeCallbacks(confirmFront)
      alarm.schedule(null)
      link.stop()
      dns.stop()
      browsers.stop()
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
      opens = store.opens,
    )
  }

  private fun evaluate() {
    if (!connected) return
    val input = input()
    store.savePasses(PolicyEngine.survivingPasses(input))
    store.saveOpens(PolicyEngine.opensToday(input))

    val lockedOrOff = screenLockedOrOff()
    // Nothing is in use behind the lock screen, so no browser is watched either.
    val app = currentPackage?.takeIf { it !in neverBlock && !lockedOrOff }
    val appDecision = app?.let { PolicyEngine.decide(input, it) } ?: OPEN
    // A blocked browser is covered as a whole, so its pages do not matter.
    val site = if (appDecision.verdict == AppVerdict.OPEN) siteDecision(app, input) else null
    val name = site?.first ?: app
    val decision = site?.second ?: appDecision
    if (name == null || decision.verdict == AppVerdict.OPEN || lockedOrOff) {
      overlay.hide()
    } else {
      overlay.show(name, decision, if (site == null) null else browsers.bar)
    }

    val lock = lockStatus(input)
    // The app's own screens show locks and passes too, so their next change counts as well.
    alarm.schedule((store.passes.map { it.endsAtMs } + listOfNotNull(decision.nextChangeAtMs, lock?.checkAgainAtMs)).minOrNull())
    handler.removeCallbacks(leaveTask)
    range.remainingMs(SystemClock.elapsedRealtime())?.let { handler.postDelayed(leaveTask, it) }
    dns.update(DnsReport.of(input, Websites.get(this)))
    publish(Status(input.inRange, link.state, link.reading, link.calibration, lock, store.passes, store.opens, dns.status))
  }

  /** For a page in a browser: the chosen app it belongs to, and that app's decision. */
  private fun siteDecision(app: String?, input: EngineInput): Pair<String, Decision>? {
    val websites = Websites.get(this)
    // Without a chosen app that has a website there is no reason to look at any address.
    browsers.follow(app?.takeIf { input.rules.apps.any { rule -> websites.service(rule.packageName) != null } })
    val owners = browsers.host?.let(websites::packages) ?: return null
    return input.rules.apps.filter { it.packageName in owners }
      .map { it.packageName to PolicyEngine.decide(input, it.packageName) }
      // Of two apps with one website, the stricter counts.
      .maxByOrNull { (_, decision) -> decision.verdict }
  }

  /** What holds the chosen apps right now, whichever app is open. Null when no app is chosen. */
  private fun lockStatus(input: EngineInput): Lock? {
    val decisions = input.rules.apps.map { PolicyEngine.decide(input, it.packageName) }
    if (decisions.isEmpty()) return null
    val shared = decisions.map { it.reason }.distinct().singleOrNull()
    return Lock(
      reason = shared ?: LockReason.NONE,
      closedApps = decisions.count { it.verdict == AppVerdict.LOCKED },
      nextScheduleAtMs = if (input.inRange) null else PolicyEngine.nextScheduleChange(input),
      checkAgainAtMs = decisions.mapNotNull { it.nextChangeAtMs }.minOrNull(),
    )
  }

  private val leaveTask = Runnable { evaluate() }

  private fun openPass(name: String) {
    val pass = PolicyEngine.startPass(input(), name)
    if (pass != null) {
      store.savePasses(store.passes + pass)
      store.saveOpens(store.opens + Open(name, pass.startedAtMs))
      DebugLog.add("Pass started: $name")
    }
    evaluate()
  }

  /** Accessibility overlays sit above the lock screen, so the block screen must come down for it. */
  private fun screenLockedOrOff() =
    !getSystemService(PowerManager::class.java).isInteractive ||
      getSystemService(KeyguardManager::class.java).isKeyguardLocked

  data class Lock(
    /** Holds every chosen app. NONE when some are open, or when different things hold them. */
    val reason: LockReason,
    val closedApps: Int,
    val nextScheduleAtMs: Long?,
    /** When the clock alone next changes any of this. */
    val checkAgainAtMs: Long?,
  )

  data class Status(
    val inRange: Boolean,
    val link: LinkState,
    val reading: RangeReading?,
    val calibration: CalibrationStep?,
    val lock: Lock?,
    val passes: List<Pass>,
    val opens: List<Open>,
    val dns: DnsSync.Status?,
  )

  companion object {
    private const val UNLOCK_SETTLE_MS = 500L
    private const val WINDOWS_SETTLE_MS = 150L
    private const val FRONT_SETTLE_MS = 400L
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
