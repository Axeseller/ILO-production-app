package com.projectnow.blocker

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

/** The byte vectors are the ones in PROTOCOL.md and the firmware's test_proximity.cpp. */
class CalibrationStepTest {
  private fun bytes(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }

  @Test
  fun readsAStep() {
    val step = CalibrationStep.parse(bytes(0x01, 0x01, 0x02, 0x05, 0xC8, 0x00, 0x03, 0x06))
    assertEquals(CalibrationStep("ready", step = 2, steps = 5, distanceCm = 200, why = "too_close"), step)
  }

  @Test
  fun refusesWhatItDoesNotKnow() {
    assertNull(CalibrationStep.parse(bytes(0x02, 0x01, 0x02, 0x05, 0xC8, 0x00, 0x03, 0x06)))
    assertNull(CalibrationStep.parse(bytes(0x01, 0x09, 0x02, 0x05, 0xC8, 0x00, 0x03, 0x06)))
    assertNull(CalibrationStep.parse(bytes(0x01, 0x01)))
  }

  @Test
  fun writesCommands() {
    assertArrayEquals(bytes(0x01, 0x02), CalibrationStep.encode("next"))
    assertThrows(IllegalArgumentException::class.java) { CalibrationStep.encode("bogus") }
  }
}
