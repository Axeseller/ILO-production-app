package com.projectnow.blocker

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.util.Base64
import androidx.core.graphics.drawable.toBitmap
import java.io.ByteArrayOutputStream
import java.text.Collator

data class InstalledApp(val packageName: String, val label: String, val category: String)

object AppCatalog {
  /** Apps with a launcher icon, minus the ones that can never be blocked. */
  fun launchable(context: Context): List<InstalledApp> {
    val packages = context.packageManager
    val never = NeverBlock(context)
    val collator = Collator.getInstance()
    return packages.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
      .map { InstalledApp(it.activityInfo.packageName, it.loadLabel(packages).toString(), category(it.activityInfo.applicationInfo)) }
      .distinctBy { it.packageName }
      .filter { it.packageName !in never }
      .sortedWith { a, b -> collator.compare(a.label, b.label) }
  }

  /** Icon as a PNG data URI, or null when the app is gone. */
  fun icon(context: Context, packageName: String): String? = try {
    val bitmap = context.packageManager.getApplicationIcon(packageName).toBitmap(ICON_PX, ICON_PX)
    val bytes = ByteArrayOutputStream().also { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
    "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
  } catch (_: PackageManager.NameNotFoundException) {
    null
  }

  /** What the app declares about itself. Many declare nothing. */
  private fun category(app: ApplicationInfo): String {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return "other"
    return when (app.category) {
      ApplicationInfo.CATEGORY_SOCIAL -> "social"
      ApplicationInfo.CATEGORY_VIDEO -> "video"
      ApplicationInfo.CATEGORY_GAME -> "games"
      ApplicationInfo.CATEGORY_AUDIO -> "music"
      ApplicationInfo.CATEGORY_NEWS -> "news"
      ApplicationInfo.CATEGORY_IMAGE -> "photos"
      ApplicationInfo.CATEGORY_PRODUCTIVITY -> "productivity"
      else -> "other"
    }
  }

  private const val ICON_PX = 96

  fun label(context: Context, packageName: String): String = try {
    val packages = context.packageManager
    packages.getApplicationLabel(packages.getApplicationInfo(packageName, 0)).toString()
  } catch (_: PackageManager.NameNotFoundException) {
    packageName
  }
}
