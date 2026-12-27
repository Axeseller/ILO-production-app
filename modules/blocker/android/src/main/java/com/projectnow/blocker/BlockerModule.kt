package com.projectnow.blocker

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Build
import android.security.advancedprotection.AdvancedProtectionManager
import android.view.accessibility.AccessibilityManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

private const val STATE_CHANGED = "onStateChange"
private val LANGUAGES = setOf("en", "es")

/** Bridge for the UI. It edits rules and reads state; it takes no part in blocking. */
class BlockerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val store get() = RulesStore.get(context)
  private val onChange: () -> Unit = { sendEvent(STATE_CHANGED) }

  override fun definition() = ModuleDefinition {
    Name("Blocker")
    Events(STATE_CHANGED)

    OnCreate {
      BlockerService.addStatusListener(onChange)
    }

    OnDestroy {
      BlockerService.removeStatusListener(onChange)
    }

    AsyncFunction("getState") {
      val store = store // Loads the settings, the log switch included.
      mapOf(
        "serviceEnabled" to serviceEnabled(),
        "serviceRunning" to (BlockerService.status != null),
        "advancedProtection" to advancedProtection(),
        "inRange" to (BlockerService.status?.inRange ?: false),
        "link" to BlockerService.status?.link?.id,
        "distanceCm" to BlockerService.status?.reading?.distanceCm,
        "blockCm" to BlockerService.status?.reading?.blockCm,
        "calibration" to BlockerService.status?.calibration?.let {
          mapOf("state" to it.state, "step" to it.step, "steps" to it.steps, "distanceCm" to it.distanceCm, "why" to it.why)
        },
        "deviceAddress" to store.deviceAddress,
        "pretendNear" to store.pretendNear,
        "logging" to DebugLog.enabled,
        "lock" to BlockerService.status?.lock?.let {
          mapOf(
            "reason" to it.reason.id,
            // Doubles, because JavaScript has no 64-bit integers.
            "nextChangeAtMs" to it.nextScheduleAtMs?.toDouble(),
            "closedApps" to it.closedApps,
          )
        },
        "dns" to store.dns?.let {
          val status = BlockerService.status?.dns
          mapOf(
            "hostname" to it.hostname,
            "inSync" to (status?.inSync ?: false),
            "privateDns" to status?.privateDns?.id,
            "vpn" to (status?.vpn ?: false),
          )
        },
        "passes" to BlockerService.status?.passes.orEmpty().map {
          mapOf("packageName" to it.packageName, "endsAtMs" to it.endsAtMs.toDouble())
        },
        "opensToday" to BlockerService.status?.opens.orEmpty().groupingBy { it.packageName }.eachCount(),
      )
    }

    // "ok", or why not: wrong_code, too_many, unreachable.
    AsyncFunction("connectDns") { server: String, code: String ->
      when (val result = DnsServer.connect(server, code)) {
        is DnsServer.Connected.Ok -> "ok".also { store.setDns(result.connection) }
        is DnsServer.Connected.Failed -> result.reason
      }
    }
    // False when the server could not lift the block. The phone then stays connected, to try again.
    AsyncFunction("disconnectDns") {
      val gone = store.dns?.let { DnsServer.disconnect(it) }
      val done = gone == null || gone == DnsServer.Outcome.IN_SYNC || gone == DnsServer.Outcome.REJECTED
      if (done) store.setDns(null)
      done
    }
    AsyncFunction("copyText") { text: String ->
      context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("ProjectNow", text))
    }

    // Synchronous, so the first frame already has the right language and screen.
    Function("getPreferences") { mapOf("language" to store.language, "setupDone" to store.setupDone) }
    AsyncFunction("setLanguage") { language: String ->
      require(language in LANGUAGES) { "Unknown language $language" }
      store.setLanguage(language)
    }
    AsyncFunction("finishSetup") { store.setSetupDone() }

    // Rules cross as JSON, so the bridge, the store and the tests share one codec.
    AsyncFunction("getRules") { PolicyJson.toJson(store.rules).toString() }
    AsyncFunction("setRules") { json: String -> store.setRules(PolicyJson.rules(JSONObject(json))) }

    AsyncFunction("listLaunchableApps") {
      val websites = Websites.get(context)
      AppCatalog.launchable(context).map {
        mapOf("packageName" to it.packageName, "label" to it.label, "category" to it.category, "hasWebsite" to (websites.service(it.packageName) != null))
      }
    }
    AsyncFunction("getAppIcon") { packageName: String -> AppCatalog.icon(context, packageName) }

    AsyncFunction("listPairedDevices") {
      BleLink.paired(context).map { (address, name) -> mapOf("address" to address, "name" to name) }
    }
    AsyncFunction("setDeviceAddress") { address: String? -> store.setDeviceAddress(address) }

    AsyncFunction("readRange") { BlockerService.withLink { it.readRange() } }
    AsyncFunction("setBlockDistance") { cm: Int ->
      require(cm in RangeReading.BLOCK_CM) { "Blocking distance must be ${RangeReading.BLOCK_CM} cm" }
      BlockerService.withLink { it.setBlockDistance(cm) }
    }

    AsyncFunction("calibrate") { command: String ->
      require(command in CalibrationStep.COMMANDS) { "Unknown calibration command $command" }
      BlockerService.withLink { it.calibrate(command) }
    }

    AsyncFunction("setPretendNear") { value: Boolean -> store.setPretendNear(value) }
    AsyncFunction("setLogging") { value: Boolean -> store.setLogging(value) }
    AsyncFunction("getDebugLog") { DebugLog.text() }
  }

  /** Stock Android turns off services like ours in this mode. */
  private fun advancedProtection() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA &&
    context.getSystemService(AdvancedProtectionManager::class.java)?.isAdvancedProtectionEnabled == true

  private fun serviceEnabled() = context.getSystemService(AccessibilityManager::class.java)
    .getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
    .any { it.resolveInfo.serviceInfo.packageName == context.packageName }
}
