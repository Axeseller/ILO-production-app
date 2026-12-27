package com.projectnow.blocker

/** NEAR: blocked only near the Focus Device. ALWAYS: also asks for a pass away from it. */
enum class BlockMode(val id: String) { NEAR("near"), ALWAYS("always") }

enum class AppVerdict(val id: String) { OPEN("open"), GATED("gated"), LOCKED("locked") }

enum class LockReason(val id: String) { FOCUS_DEVICE("focus_device"), SCHEDULE("schedule"), LIMIT("limit"), NONE("none") }

/** How an ALWAYS app opens away from the Focus Device. */
data class Limit(
  val opensPerDay: Int = 4,
  /** Length of one open. */
  val minutes: Int = 15,
)

data class AppRule(val packageName: String, val mode: BlockMode, val limit: Limit = Limit())

/** While groups are on, its rules replace those of the apps in it. An app is in one group at most. */
data class AppGroup(
  val id: String,
  val name: String,
  /** Each of these also has an [AppRule], for when groups are off. */
  val packages: Set<String>,
  val mode: BlockMode,
  val limit: Limit,
  /** True: the apps use up one daily number together. False: each app has its own. */
  val sharedOpens: Boolean,
)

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
  /** Closes only this group. */
  val groupId: String? = null,
  /** Closes only this app. With neither, every chosen app. */
  val packageName: String? = null,
)

data class Pass(val packageName: String, val startedAtMs: Long, val endsAtMs: Long)

/** A pass that was started. Kept for the day, also after a lock ended the pass itself. */
data class Open(val packageName: String, val atMs: Long)

data class Rules(
  val apps: List<AppRule> = emptyList(),
  val schedules: List<Schedule> = emptyList(),
  val groups: List<AppGroup> = emptyList(),
  val groupsEnabled: Boolean = true,
)

data class EngineInput(
  val nowMs: Long,
  /** IANA id. */
  val timeZone: String,
  /** After the app-side 30 s leave delay. */
  val inRange: Boolean,
  val passes: List<Pass>,
  val rules: Rules,
  val opens: List<Open> = emptyList(),
)

data class Decision(
  val verdict: AppVerdict,
  val reason: LockReason,
  /** Next time the clock alone changes this decision. Null while the Focus Device holds the lock. */
  val nextChangeAtMs: Long? = null,
  val passEndsAtMs: Long? = null,
  /** Opens left today. Only when gated, or closed by the limit. */
  val opensLeft: Int? = null,
  /** How long an open would last. Only when gated. */
  val openMinutes: Int? = null,
)
