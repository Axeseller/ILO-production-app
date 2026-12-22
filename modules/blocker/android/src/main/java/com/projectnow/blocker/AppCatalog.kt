package com.projectnow.blocker

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import java.text.Collator

data class InstalledApp(val packageName: String, val label: String)

object AppCatalog {
  /** Apps with a launcher icon, minus the ones that can never be blocked. */
  fun launchable(context: Context): List<InstalledApp> {
    val packages = context.packageManager
    val never = NeverBlock(context)
    val collator = Collator.getInstance()
    return packages.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
      .map { InstalledApp(it.activityInfo.packageName, it.loadLabel(packages).toString()) }
      .distinctBy { it.packageName }
      .filter { it.packageName !in never }
      .sortedWith { a, b -> collator.compare(a.label, b.label) }
  }

  fun label(context: Context, packageName: String): String = try {
    val packages = context.packageManager
    packages.getApplicationLabel(packages.getApplicationInfo(packageName, 0)).toString()
  } catch (_: PackageManager.NameNotFoundException) {
    packageName
  }
}
