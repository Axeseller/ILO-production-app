package com.projectnow.blocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RangeStateTest {
  private val range = RangeState()

  @Test
  fun startsOutOfRange() {
    range.update(false, 1_000)
    assertFalse(range.inRange(1_000))
  }

  @Test
  fun entersAtOnce() {
    range.update(true, 1_000)
    assertTrue(range.inRange(1_000))
    assertNull(range.remainingMs(1_000))
  }

  @Test
  fun leavesAfterThirtySeconds() {
    range.update(true, 0)
    range.update(false, 1_000)
    assertEquals(30_000L, range.remainingMs(1_000))
    assertTrue(range.inRange(30_999))
    assertFalse(range.inRange(31_000))
  }

  @Test
  fun repeatedAwayReadingsDoNotRestartTheDelay() {
    range.update(true, 0)
    range.update(false, 1_000)
    range.update(false, 20_000)
    assertFalse(range.inRange(31_000))
  }

  @Test
  fun comingBackCancelsTheDelay() {
    range.update(true, 0)
    range.update(false, 1_000)
    range.update(true, 5_000)
    assertTrue(range.inRange(60_000))
    range.update(false, 60_000)
    assertTrue(range.inRange(89_999))
  }
}
