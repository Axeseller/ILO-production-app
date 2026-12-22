package com.projectnow.blocker

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Context
import android.view.accessibility.AccessibilityManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

private const val STATE_CHANGED = "onStateChange"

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
      mapOf(
        "serviceEnabled" to serviceEnabled(),
        "serviceRunning" to (BlockerService.status != null),
        "inRange" to (BlockerService.status?.inRange ?: false),
        "link" to BlockerService.status?.link?.id,
        "deviceAddress" to store.deviceAddress,
        "pretendNear" to store.pretendNear,
      )
    }

    // Rules cross as JSON, so the bridge, the store and the tests share one codec.
    AsyncFunction("getRules") { PolicyJson.toJson(store.rules).toString() }
    AsyncFunction("setRules") { json: String -> store.setRules(PolicyJson.rules(JSONObject(json))) }

    AsyncFunction("listLaunchableApps") {
      AppCatalog.launchable(context).map {
        mapOf("packageName" to it.packageName, "label" to it.label, "category" to it.category)
      }
    }
    AsyncFunction("getAppIcon") { packageName: String -> AppCatalog.icon(context, packageName) }

    AsyncFunction("listPairedDevices") {
      BleLink.paired(context).map { (address, name) -> mapOf("address" to address, "name" to name) }
    }
    AsyncFunction("setDeviceAddress") { address: String? -> store.setDeviceAddress(address) }

    AsyncFunction("setPretendNear") { value: Boolean -> store.setPretendNear(value) }
    AsyncFunction("getDebugLog") { DebugLog.text() }
  }

  private fun serviceEnabled() = context.getSystemService(AccessibilityManager::class.java)
    .getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
    .any { it.resolveInfo.serviceInfo.packageName == context.packageName }
}
