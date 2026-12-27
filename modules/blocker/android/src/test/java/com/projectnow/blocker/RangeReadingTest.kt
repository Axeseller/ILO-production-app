package com.projectnow.blocker

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

/** The byte vectors are the ones in PROTOCOL.md and the firmware's test_proximity.cpp. */
class RangeReadingTest {
  private fun bytes(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }

  @Test
  fun readsInRange() {
    val reading = RangeReading.parse(bytes(0x01, 0x03, 0x01, 0x7D, 0x00, 0x2C, 0x01))
    assertEquals(RangeReading(inRange = true, distanceCm = 125, blockCm = 300), reading)
  }

  @Test
  fun readsUnknownDistance() {
    val reading = RangeReading.parse(bytes(0x01, 0x00, 0x03, 0xFF, 0xFF, 0x32, 0x00))
    assertEquals(RangeReading(inRange = false, distanceCm = null, blockCm = 50), reading)
  }

  @Test
  fun refusesOtherVersionsAndShortMessages() {
    assertNull(RangeReading.parse(bytes(0x02, 0x03, 0x01, 0x7D, 0x00, 0x2C, 0x01)))
    assertNull(RangeReading.parse(bytes(0x01, 0x03, 0x01)))
    assertNull(RangeReading.parse(ByteArray(0)))
  }

  @Test
  fun writesTheBlockingDistance() {
    assertArrayEquals(bytes(0x01, 0xFA, 0x00), RangeReading.encodeBlock(250))
    assertThrows(IllegalArgumentException::class.java) { RangeReading.encodeBlock(1001) }
  }
}
