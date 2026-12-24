package com.projectnow.blocker

import android.util.Log
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Short in-memory log for gate tests. Names only the apps the person chose. Never written to disk. */
object DebugLog {
  private const val TAG = "ProjectNowBlocker"
  private const val MAX_LINES = 200
  private val lines = ArrayDeque<String>()

  @Synchronized
  fun add(message: String, error: Throwable? = null) {
    // Android leaves out the trace of a failed name lookup, so the reason goes into the line itself.
    if (error == null) Log.i(TAG, message) else Log.e(TAG, "$message ($error)", error)
    val time = SimpleDateFormat("HH:mm:ss.SSS", Locale.ROOT).format(Date())
    if (lines.size == MAX_LINES) lines.removeFirst()
    lines.addLast("$time $message${error?.let { " ($it)" }.orEmpty()}")
  }

  @Synchronized
  fun text() = lines.reversed().joinToString("\n")
}
