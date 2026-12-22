package com.projectnow.blocker

import java.util.TimeZone

/**
 * Pure policy: no Android imports, no clock, no state. Mirrors cloud/src/policy.ts; both run
 * shared/policy-cases.json. Change them together.
 */
object PolicyEngine {
  const val PASS_LENGTH_MS = 15 * 60_000L

  private const val MINUTE_MS = 60_000L
  private const val DAY_MS = 24 * 60 * MINUTE_MS

  fun decide(input: EngineInput, packageName: String): Decision {
    val app = input.rules.apps.find { it.packageName == packageName }
      ?: return Decision(AppVerdict.OPEN, LockReason.NONE)
    if (input.inRange) return Decision(AppVerdict.LOCKED, LockReason.FOCUS_DEVICE)

    val zone = TimeZone.getTimeZone(input.timeZone)
    val schedules = input.rules.schedules
    val scheduleChange = nextScheduleChange(schedules, input.nowMs, zone)
    if (scheduleLocked(schedules, input.nowMs, zone)) {
      return Decision(AppVerdict.LOCKED, LockReason.SCHEDULE, scheduleChange)
    }
    if (app.mode == BlockMode.NEAR) return Decision(AppVerdict.OPEN, LockReason.NONE, scheduleChange)

    val passEnds = survivingPasses(input).filter { it.packageName == packageName }.maxOfOrNull { it.endsAtMs }
      ?: return Decision(AppVerdict.GATED, LockReason.NONE, scheduleChange)
    return Decision(AppVerdict.OPEN, LockReason.NONE, minOf(passEnds, scheduleChange ?: passEnds), passEnds)
  }

  /** Passes still valid. Any lock that is on now, or that a schedule started during the pass, ends it. */
  fun survivingPasses(input: EngineInput): List<Pass> {
    val zone = TimeZone.getTimeZone(input.timeZone)
    val schedules = input.rules.schedules
    if (input.inRange || scheduleLocked(schedules, input.nowMs, zone)) return emptyList()
    return input.passes.filter { pass ->
      input.nowMs >= pass.startedAtMs && input.nowMs < pass.endsAtMs &&
        (nextScheduleChange(schedules, pass.startedAtMs, zone)?.let { it > input.nowMs } ?: true)
    }
  }

  /** A new pass, or null when the app is locked or needs none. */
  fun startPass(input: EngineInput, packageName: String): Pass? =
    if (decide(input, packageName).verdict == AppVerdict.GATED) {
      Pass(packageName, input.nowMs, input.nowMs + PASS_LENGTH_MS)
    } else {
      null
    }

  private fun covers(schedule: Schedule, weekday: Int, minute: Int): Boolean {
    val (startMin, endMin) = schedule.startMin to schedule.endMin
    if (startMin < endMin) return weekday in schedule.days && minute in startMin until endMin
    val previousDay = if (weekday == 1) 7 else weekday - 1
    return (weekday in schedule.days && minute >= startMin) || (previousDay in schedule.days && minute < endMin)
  }

  private fun scheduleLocked(schedules: List<Schedule>, epochMs: Long, zone: TimeZone): Boolean {
    val local = epochMs + zone.getOffset(epochMs)
    // 1970-01-01 was a Thursday (4).
    val weekday = Math.floorMod(Math.floorDiv(local, DAY_MS) + 3, 7L).toInt() + 1
    val minute = (Math.floorMod(local, DAY_MS) / MINUTE_MS).toInt()
    return schedules.any { it.enabled && covers(it, weekday, minute) }
  }

  /** First moment after [fromMs] when the combined schedule lock turns on or off. */
  private fun nextScheduleChange(schedules: List<Schedule>, fromMs: Long, zone: TimeZone): Long? {
    val today = Math.floorDiv(fromMs + zone.getOffset(fromMs), DAY_MS)
    val candidates = sortedSetOf<Long>()
    for (schedule in schedules) {
      if (!schedule.enabled) continue
      for (day in today..today + 8) {
        for (minute in intArrayOf(schedule.startMin, schedule.endMin)) {
          val local = day * DAY_MS + minute * MINUTE_MS
          // Two guesses, so a boundary next to a clock change is not missed.
          val first = local - zone.getOffset(local)
          candidates += first
          candidates += local - zone.getOffset(first)
        }
      }
    }
    val lockedNow = scheduleLocked(schedules, fromMs, zone)
    return candidates.firstOrNull { it > fromMs && scheduleLocked(schedules, it, zone) != lockedNow }
  }
}
