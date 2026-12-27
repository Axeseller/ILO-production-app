package com.projectnow.blocker

import android.accessibilityservice.AccessibilityService
import android.graphics.Rect
import android.os.Handler
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Reads the address bar of the browsers it knows, and nothing else on their screen. Addresses stay in
 * memory until the next look: they are never stored, logged or sent. Main thread only.
 */
class BrowserWatch(
  private val service: AccessibilityService,
  private val handler: Handler,
  private val focusedApp: () -> AccessibilityNodeInfo?,
  private val isCovered: () -> Boolean,
  private val onChange: () -> Unit,
) {
  private val tracker = SiteTracker()
  private var browser: String? = null
  private var nextLookAtMs = 0L
  private var found = false
  private var quickLooksLeft = 0

  val host get() = tracker.host
  val bar get() = tracker.bar

  private val look = Runnable {
    val name = browser ?: return@Runnable
    val before = tracker.host to tracker.bar
    focusedApp()?.takeIf { it.packageName == name }?.let { root ->
      val reading = READERS.getValue(name)(root)
      tracker.update(reading, isCovered())
      if (reading != BarReading.NoBar) found = true
    }
    // Never rely on events alone: a browser that comes back to a finished page may send none after
    // its opening animation, and until that ends its address bar cannot be read.
    lookIn(if (!found && quickLooksLeft-- > 0) QUICK_LOOK_MS else STEADY_LOOK_MS)
    if (tracker.host to tracker.bar != before) onChange()
  }

  /** Watches [packageName] if it is a known browser. Null, or any other app, stops watching. */
  fun follow(packageName: String?) {
    val next = packageName?.takeIf { it in READERS }
    if (next == browser) return
    browser = next
    tracker.clear()
    handler.removeCallbacks(look)
    nextLookAtMs = 0
    listenToContent(next != null)
    if (next != null) lookAgain()
  }

  fun onEvent(packageName: String) {
    if (packageName == browser) lookIn(QUICK_LOOK_MS)
  }

  /** The browser came to the front, or shows another window: its toolbar may take a moment. */
  fun lookAgain() {
    found = false
    quickLooksLeft = QUICK_LOOKS
    lookIn(QUICK_LOOK_MS)
  }

  fun stop() = follow(null)

  /** Moves the next look forward, never back: pages send events in bursts that would postpone it forever. */
  private fun lookIn(delayMs: Long) {
    val nowMs = SystemClock.uptimeMillis()
    val atMs = nowMs + delayMs
    if (nextLookAtMs in (nowMs + 1)..atMs) return
    nextLookAtMs = atMs
    handler.removeCallbacks(look)
    handler.postAtTime(look, atMs)
  }

  /** Content events exist only for an address changing in place, so they are off in every other app. */
  private fun listenToContent(on: Boolean) {
    val info = service.serviceInfo ?: return
    val content = AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED
    info.eventTypes = if (on) info.eventTypes or content else info.eventTypes and content.inv()
    service.serviceInfo = info
  }

  companion object {
    private const val QUICK_LOOK_MS = 150L
    private const val QUICK_LOOKS = 20
    private const val STEADY_LOOK_MS = 1000L
    private const val VANADIUM = "app.vanadium.browser"
    private const val FIREFOX = "org.mozilla.firefox"
    private const val MAX_FIREFOX_NODES = 80

    private val READERS: Map<String, (AccessibilityNodeInfo) -> BarReading> = mapOf(
      VANADIUM to ::readChromium,
      FIREFOX to ::readFirefox,
    )

    private fun readChromium(root: AccessibilityNodeInfo): BarReading {
      val address = root.byId("url_bar") ?: return BarReading.NoBar
      if (address.isFocused) return BarReading.Typing
      // A new tab shows a hint instead of an address, which is no host either.
      return BarReading.Page(SiteTracker.host(address.text?.toString()), (root.byId("toolbar") ?: address).bar())
    }

    /** Its toolbar is drawn with Compose, whose parts can only be found by walking through them. */
    private fun readFirefox(root: AccessibilityNodeInfo): BarReading {
      val toolbar = root.byId("composable_toolbar") ?: return BarReading.NoBar
      val nodes = ArrayDeque(listOf(toolbar))
      var seen = 0
      while (nodes.isNotEmpty() && seen++ < MAX_FIREFOX_NODES) {
        val node = nodes.removeFirst()
        when (node.viewIdResourceName) {
          "ADDRESSBAR_SEARCH_BOX" -> return BarReading.Typing
          "ADDRESSBAR_URL_BOX" ->
            return BarReading.Page(SiteTracker.host(node.contentDescription?.toString()), toolbar.bar())
        }
        for (index in 0 until node.childCount) node.getChild(index)?.let(nodes::addLast)
      }
      return BarReading.NoBar
    }

    private fun AccessibilityNodeInfo.byId(id: String) =
      findAccessibilityNodeInfosByViewId("$packageName:id/$id").firstOrNull { it.isVisibleToUser }

    private fun AccessibilityNodeInfo.bar() = Rect().also(::getBoundsInScreen).let { Bar(it.top, it.bottom) }
  }
}
