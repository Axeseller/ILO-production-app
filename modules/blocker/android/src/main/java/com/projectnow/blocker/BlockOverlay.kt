package com.projectnow.blocker

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.os.Build
import android.text.format.DateUtils
import android.view.LayoutInflater
import android.view.View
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

  fun show(packageName: String, decision: Decision) {
    if (shown == packageName to decision) return
    val screen = view ?: inflate()
    bind(screen, packageName, decision)
    if (view == null) {
      try {
        windows.addView(screen, layoutParams())
      } catch (error: WindowManager.BadTokenException) {
        DebugLog.add("Overlay could not be shown", error)
        return
      }
      view = screen
    }
    shown = packageName to decision
    DebugLog.add("Overlay on: $packageName ${decision.verdict.id} ${decision.reason.id}")
  }

  fun hide() {
    val screen = view ?: return
    windows.removeViewImmediate(screen)
    view = null
    shown = null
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
      else -> R.string.block_reason_schedule
    }
    screen.findViewById<TextView>(R.id.block_title).text = context.getString(title, label)
    screen.findViewById<TextView>(R.id.block_reason).setText(reason)
    screen.findViewById<TextView>(R.id.block_until).text = until(decision, gated)
    screen.findViewById<View>(R.id.block_pass).visibility = visibleIf(gated)
    screen.findViewById<View>(R.id.block_home_secondary).visibility = visibleIf(gated)
    screen.findViewById<View>(R.id.block_home).visibility = visibleIf(!gated)
  }

  private fun until(decision: Decision, gated: Boolean): String {
    val endsAtMs = decision.nextChangeAtMs
    return when {
      gated -> context.getString(R.string.block_until_pass)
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
  private fun layoutParams() = LayoutParams(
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
  }
}
