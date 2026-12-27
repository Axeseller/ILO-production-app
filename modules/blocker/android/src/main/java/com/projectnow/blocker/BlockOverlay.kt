package com.projectnow.blocker

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.os.Build
import android.text.format.DateUtils
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.TextView
import java.util.Formatter
import java.util.Locale

/** The block screen. Drawn over the app, which stays open underneath. Main thread only. */
class BlockOverlay(
  private val service: AccessibilityService,
  /** "en" or "es". Null follows the phone. */
  private val language: () -> String?,
  private val onOpenPass: (packageName: String) -> Unit,
  private val onHome: () -> Unit,
) {
  private val windows = service.getSystemService(WindowManager::class.java)
  private var context: Context = service
  private var view: View? = null
  private var shown: Pair<String, Decision>? = null
  private var uncovered: Bar? = null

  val visible get() = view != null

  /** [keepFree]: a browser's toolbar. Only the page beside it is covered. */
  fun show(packageName: String, decision: Decision, keepFree: Bar? = null) {
    if (shown == packageName to decision && uncovered == keepFree) return
    val screen = view ?: inflate()
    bind(screen, packageName, decision)
    if (view == null) {
      try {
        windows.addView(screen, layoutParams(keepFree))
      } catch (error: WindowManager.BadTokenException) {
        DebugLog.add("Overlay could not be shown", error)
        return
      }
      view = screen
    } else if (uncovered != keepFree) {
      windows.updateViewLayout(screen, layoutParams(keepFree))
    }
    uncovered = keepFree
    shown = packageName to decision
    DebugLog.add("Overlay on: $packageName ${decision.verdict.id} ${decision.reason.id}${if (keepFree == null) "" else " (website)"}")
  }

  fun hide() {
    val screen = view ?: return
    windows.removeViewImmediate(screen)
    view = null
    shown = null
    uncovered = null
    DebugLog.add("Overlay off")
  }

  /** The language chosen in the app wins over the phone's. Read anew each time the screen appears. */
  private fun localized(): Context {
    val chosen = language() ?: return service
    val config = Configuration(service.resources.configuration).apply { setLocale(Locale.forLanguageTag(chosen)) }
    return service.createConfigurationContext(config)
  }

  private fun inflate(): View {
    context = localized()
    return LayoutInflater.from(context).inflate(R.layout.block_screen, null).apply { connectButtons() }
  }

  private fun View.connectButtons() {
    findViewById<View>(R.id.block_pass).setOnClickListener { shown?.let { (name) -> onOpenPass(name) } }
    findViewById<View>(R.id.block_home).setOnClickListener { onHome() }
    findViewById<View>(R.id.block_home_secondary).setOnClickListener { onHome() }
  }

  private fun bind(screen: View, packageName: String, decision: Decision) {
    val gated = decision.verdict == AppVerdict.GATED
    val label = AppCatalog.label(service, packageName)
    val title = if (gated) R.string.block_title_gated else R.string.block_title_locked
    val reason = when {
      gated -> R.string.block_reason_gated
      decision.reason == LockReason.FOCUS_DEVICE -> R.string.block_reason_device
      decision.reason == LockReason.LIMIT -> R.string.block_reason_limit
      else -> R.string.block_reason_schedule
    }
    screen.findViewById<TextView>(R.id.block_title).text = context.getString(title, label)
    screen.findViewById<TextView>(R.id.block_reason).setText(reason)
    screen.findViewById<TextView>(R.id.block_until).text = until(decision, gated)
    val open = screen.findViewById<TextView>(R.id.block_pass)
    open.visibility = visibleIf(gated)
    open.text = decision.openMinutes?.let { context.getString(R.string.block_open_pass, it) }
    screen.findViewById<View>(R.id.block_home_secondary).visibility = visibleIf(gated)
    screen.findViewById<View>(R.id.block_home).visibility = visibleIf(!gated)
  }

  private fun until(decision: Decision, gated: Boolean): String {
    val endsAtMs = decision.nextChangeAtMs
    return when {
      gated -> listOfNotNull(
        decision.opensLeft?.let { context.resources.getQuantityString(R.plurals.block_opens_left, it, it) },
        context.getString(R.string.block_until_pass, decision.openMinutes),
      ).joinToString(" ")
      decision.reason == LockReason.LIMIT -> context.getString(R.string.block_until_tomorrow)
      decision.reason == LockReason.FOCUS_DEVICE -> context.getString(R.string.block_until_away)
      endsAtMs == null -> context.getString(R.string.block_until_changed)
      else -> {
        val day = if (DateUtils.isToday(endsAtMs)) 0 else DateUtils.FORMAT_SHOW_WEEKDAY
        // formatDateTime would use the phone's language here, not the chosen one.
        val formatter = Formatter(StringBuilder(), context.resources.configuration.locales[0])
        val flags = DateUtils.FORMAT_SHOW_TIME or day
        val time = DateUtils.formatDateRange(context, formatter, endsAtMs, endsAtMs, flags).toString()
        context.getString(R.string.block_until_time, time)
      }
    }
  }

  private fun visibleIf(visible: Boolean) = if (visible) View.VISIBLE else View.GONE

  /** Covers the status bar but not the navigation bar, so Home and Back always work. */
  private fun layoutParams(keepFree: Bar?) = LayoutParams(
    LayoutParams.MATCH_PARENT,
    LayoutParams.MATCH_PARENT,
    LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
    LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_NOT_FOCUSABLE,
    PixelFormat.OPAQUE,
  ).apply {
    title = "ProjectNow block screen"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
    }
    if (keepFree != null) besides(keepFree)
  }

  private fun LayoutParams.besides(bar: Bar) {
    val screenBottom: Int
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      // The height is worked out here, so the system must not move the window for its bars as well.
      fitInsetsTypes = 0
      val metrics = windows.maximumWindowMetrics
      val navigation = metrics.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.navigationBars())
      screenBottom = metrics.bounds.bottom - navigation.bottom
    } else {
      screenBottom = service.resources.displayMetrics.heightPixels
    }
    gravity = Gravity.TOP or Gravity.START
    val barAtBottom = bar.top + bar.bottom > screenBottom
    y = if (barAtBottom) 0 else bar.bottom
    height = (if (barAtBottom) bar.top else screenBottom) - y
  }
}
