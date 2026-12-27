package com.projectnow.blocker

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import android.telecom.TelecomManager
import android.view.inputmethod.InputMethodManager

/** Packages that are never covered, resolved on the device because they differ between phones. */
class NeverBlock(private val context: Context) {
  /**
   * Windows that appear on top of an app without replacing it. They must not change which app counts
   * as current, or opening the notification shade would lift the block.
   */
  var passing: Set<String> = emptySet()
    private set

  private var packages: Set<String> = emptySet()

  init {
    refresh()
  }

  operator fun contains(packageName: String) = packageName in packages

  fun refresh() {
    val keyboards = context.getSystemService(InputMethodManager::class.java)
      .enabledInputMethodList.map { it.packageName }
    passing = SYSTEM_WINDOWS + keyboards
    packages = passing + PHONE + context.packageName + setOfNotNull(
      resolve(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)),
      resolve(Intent(Settings.ACTION_SETTINGS)),
      resolve(Intent(Intent.ACTION_DIAL)),
      context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage,
    )
  }

  private fun resolve(intent: Intent): String? =
    context.packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)?.activityInfo?.packageName

  private companion object {
    const val PHONE = "com.android.phone"
    val SYSTEM_WINDOWS = setOf(
      "android",
      "com.android.systemui",
      "com.android.permissioncontroller",
      "com.google.android.permissioncontroller",
    )
  }
}
