package com.projectnow.blocker

import android.app.AlarmManager
import android.content.Context
import android.os.Handler

/**
 * One wall-clock alarm for the next policy change. The listener form of setExact needs no exact-alarm
 * permission. It does not wake a sleeping phone, and need not: the service re-evaluates on screen on.
 */
class AlarmScheduler(context: Context, private val handler: Handler, private val onAlarm: () -> Unit) {
  private val alarms = context.getSystemService(AlarmManager::class.java)
  private var scheduledAtMs: Long? = null
  private val listener = AlarmManager.OnAlarmListener {
    scheduledAtMs = null
    onAlarm()
  }

  fun schedule(atMs: Long?) {
    if (atMs == scheduledAtMs) return
    alarms.cancel(listener)
    scheduledAtMs = atMs
    if (atMs != null) alarms.setExact(AlarmManager.RTC, atMs, "ProjectNowBlocker", listener, handler)
  }
}
