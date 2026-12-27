package com.projectnow.blocker

import java.util.UUID

/** Where a guided calibration stands. Format: PROTOCOL.md in ILO-Hardware, "Bluetooth service". */
data class CalibrationStep(
  val state: String,
  /** 1 near spot, 2 far spot, 3 and up the phone's orientations at the far spot. */
  val step: Int,
  val steps: Int,
  /** Where the phone should lie. */
  val distanceCm: Int,
  /** Why the step is asked for again, or why it failed. */
  val why: String,
) {
  companion object {
    val CHARACTERISTIC: UUID = UUID.fromString("9b1c0004-6a2e-4f71-8c3d-5e7f0a1b2c3d")

    /** Commands, by the name the UI uses. */
    val COMMANDS = mapOf("start" to 1, "next" to 2, "stop" to 3)

    private const val VERSION: Byte = 1
    private const val LENGTH = 8
    private val STATES = listOf("idle", "ready", "settling", "measuring", "done", "failed")
    private val REASONS = listOf("none", "moved", "unsettled", "too_close", "no_signal", "not_weaker")

    /** Null for a message this version does not understand. */
    fun parse(bytes: ByteArray): CalibrationStep? {
      if (bytes.size < LENGTH || bytes[0] != VERSION) return null
      return CalibrationStep(
        state = STATES.getOrNull(bytes[1].toInt()) ?: return null,
        step = bytes[2].toInt(),
        steps = bytes[3].toInt(),
        distanceCm = bytes.uint16(4),
        why = REASONS.getOrNull(bytes[6].toInt()) ?: "none",
      )
    }

    fun encode(command: String): ByteArray =
      byteArrayOf(VERSION, requireNotNull(COMMANDS[command]) { "Unknown calibration command $command" }.toByte())
  }
}
