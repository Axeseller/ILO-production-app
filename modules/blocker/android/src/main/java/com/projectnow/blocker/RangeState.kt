package com.projectnow.blocker

/**
 * Turns raw "near the Focus Device" readings into the range used for blocking: entering counts at
 * once, leaving only after [leaveDelayMs]. Times are elapsedRealtime, so clock edits cannot shorten it.
 */
class RangeState(private val leaveDelayMs: Long = 30_000) {
  private var near = false
  private var leftAtMs: Long? = null

  fun update(nowNear: Boolean, nowMs: Long) {
    if (near && !nowNear) leftAtMs = nowMs
    if (nowNear) leftAtMs = null
    near = nowNear
  }

  fun inRange(nowMs: Long) = near || remainingMs(nowMs) != null

  /** Time left in the leave delay, or null when it is not running. */
  fun remainingMs(nowMs: Long): Long? = leftAtMs?.let { it + leaveDelayMs - nowMs }?.takeIf { it > 0 }
}
