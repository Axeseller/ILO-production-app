package com.projectnow.blocker

/** NEAR: blocked only near the Focus Device. ALWAYS: also asks for a pass away from it. */
enum class BlockMode(val id: String) { NEAR("near"), ALWAYS("always") }

enum class AppVerdict(val id: String) { OPEN("open"), GATED("gated"), LOCKED("locked") }

enum class LockReason(val id: String) { FOCUS_DEVICE("focus_device"), SCHEDULE("schedule"), NONE("none") }

data class AppRule(val packageName: String, val mode: BlockMode)

data class Schedule(
  val id: String,
  val name: String,
  /** ISO weekdays, 1 = Monday … 7 = Sunday. An overnight window belongs to its start day. */
  val days: Set<Int>,
  /** Minutes from local midnight. */
  val startMin: Int,
  /** Exclusive. endMin <= startMin runs into the next day. */
  val endMin: Int,
  val enabled: Boolean,
)

data class Pass(val packageName: String, val startedAtMs: Long, val endsAtMs: Long)

data class Rules(val apps: List<AppRule> = emptyList(), val schedules: List<Schedule> = emptyList())

data class EngineInput(
  val nowMs: Long,
  /** IANA id. */
  val timeZone: String,
  /** After the app-side 30 s leave delay. */
  val inRange: Boolean,
  val passes: List<Pass>,
  val rules: Rules,
)

data class Decision(
  val verdict: AppVerdict,
  val reason: LockReason,
  /** Next time the clock alone changes this decision. Null while the Focus Device holds the lock. */
  val nextChangeAtMs: Long? = null,
  val passEndsAtMs: Long? = null,
)
