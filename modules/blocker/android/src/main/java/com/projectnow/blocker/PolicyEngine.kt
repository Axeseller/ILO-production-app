package com.projectnow.blocker

import java.util.TimeZone

/**
 * Pure policy: no Android imports, no clock, no state. Mirrors cloud/src/policy.ts; both run
 * shared/policy-cases.json. Change them together.
 */
object PolicyEngine {
  private const val MINUTE_MS = 60_000L
  private const val DAY_MS = 24 * 60 * MINUTE_MS

  fun decide(input: EngineInput, packageName: String): Decision {
    val rules = input.rules
    val app = rules.apps.find { it.packageName == packageName }
      ?: return Decision(AppVerdict.OPEN, LockReason.NONE)
    if (input.inRange) return Decision(AppVerdict.LOCKED, LockReason.FOCUS_DEVICE)

    val zone = TimeZone.getTimeZone(input.timeZone)
    val schedules = schedulesFor(rules, packageName)
    val scheduleChange = nextScheduleChange(schedules, input.nowMs, zone)
    if (scheduleLocked(schedules, input.nowMs, zone)) {
      return Decision(AppVerdict.LOCKED, LockReason.SCHEDULE, scheduleChange)
    }
    val group = groupOf(rules, packageName)
    if ((group?.mode ?: app.mode) == BlockMode.NEAR) return Decision(AppVerdict.OPEN, LockReason.NONE, scheduleChange)

    val passEnds = survivingPasses(input).filter { it.packageName == packageName }.maxOfOrNull { it.endsAtMs }
    if (passEnds != null) {
      return Decision(AppVerdict.OPEN, LockReason.NONE, minOf(passEnds, scheduleChange ?: passEnds), passEnds)
    }

    val limit = group?.limit ?: app.limit
    val counted = if (group?.sharedOpens == true) group.packages else setOf(packageName)
    val left = maxOf(0, limit.opensPerDay - opensToday(input).count { it.packageName in counted })
    val midnight = nextMidnight(input.nowMs, zone)
    val nextChange = minOf(midnight, scheduleChange ?: midnight)
    if (left == 0) return Decision(AppVerdict.LOCKED, LockReason.LIMIT, nextChange, opensLeft = 0)
    return Decision(AppVerdict.GATED, LockReason.NONE, nextChange, opensLeft = left, openMinutes = limit.minutes)
  }

  /** Passes still valid. Any lock that is on now, or that a schedule started during the pass, ends it. */
  fun survivingPasses(input: EngineInput): List<Pass> {
    if (input.inRange) return emptyList()
    val zone = TimeZone.getTimeZone(input.timeZone)
    return input.passes.filter { pass ->
      val schedules = schedulesFor(input.rules, pass.packageName)
      input.nowMs >= pass.startedAtMs && input.nowMs < pass.endsAtMs &&
        !scheduleLocked(schedules, input.nowMs, zone) &&
        (nextScheduleChange(schedules, pass.startedAtMs, zone)?.let { it > input.nowMs } ?: true)
    }
  }

  /** Opens that count today. Later days stay too, so moving the clock back and forth forgets nothing. */
  fun opensToday(input: EngineInput): List<Open> {
    val zone = TimeZone.getTimeZone(input.timeZone)
    val today = localDay(input.nowMs, zone)
    return input.opens.filter { localDay(it.atMs, zone) >= today }
  }

  /** A new pass, or null when the app is locked or needs none. */
  fun startPass(input: EngineInput, packageName: String): Pass? {
    val decision = decide(input, packageName)
    if (decision.verdict != AppVerdict.GATED) return null
    return Pass(packageName, input.nowMs, input.nowMs + decision.openMinutes!! * MINUTE_MS)
  }

  /** When a schedule next closes or opens any chosen app. */
  fun nextScheduleChange(input: EngineInput): Long? {
    val zone = TimeZone.getTimeZone(input.timeZone)
    return input.rules.apps.mapNotNull {
      nextScheduleChange(schedulesFor(input.rules, it.packageName), input.nowMs, zone)
    }.minOrNull()
  }

  /** The group whose rules an app follows. Null while groups are off. */
  private fun groupOf(rules: Rules, packageName: String): AppGroup? =
    if (rules.groupsEnabled) rules.groups.find { packageName in it.packages } else null

  private fun schedulesFor(rules: Rules, packageName: String): List<Schedule> {
    val group = groupOf(rules, packageName)
    return rules.schedules.filter {
      when {
        it.groupId != null -> it.groupId == group?.id
        it.packageName != null -> group == null && it.packageName == packageName
        else -> true
      }
    }
  }

  private fun localDay(epochMs: Long, zone: TimeZone) = Math.floorDiv(epochMs + zone.getOffset(epochMs), DAY_MS)

  /** Two guesses, so a moment next to a clock change is not missed. */
  private fun epochsAt(localMs: Long, zone: TimeZone): List<Long> {
    val first = localMs - zone.getOffset(localMs)
    return listOf(first, localMs - zone.getOffset(first))
  }

  private fun nextMidnight(fromMs: Long, zone: TimeZone): Long {
    val today = localDay(fromMs, zone)
    val guesses = epochsAt((today + 1) * DAY_MS, zone)
    return guesses.filter { localDay(it, zone) > today }.minOrNull() ?: guesses.max()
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
    val today = localDay(fromMs, zone)
    val candidates = sortedSetOf<Long>()
    for (schedule in schedules) {
      if (!schedule.enabled) continue
      for (day in today..today + 8) {
        for (minute in intArrayOf(schedule.startMin, schedule.endMin)) {
          candidates += epochsAt(day * DAY_MS + minute * MINUTE_MS, zone)
        }
      }
    }
    val lockedNow = scheduleLocked(schedules, fromMs, zone)
    return candidates.firstOrNull { it > fromMs && scheduleLocked(schedules, it, zone) != lockedNow }
  }
}
