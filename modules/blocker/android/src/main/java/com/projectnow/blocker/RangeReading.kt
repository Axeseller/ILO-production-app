package com.projectnow.blocker

import java.util.UUID

/** One range message from the Focus Device. Format: PROTOCOL.md in ILO-Hardware, "Bluetooth service". */
data class RangeReading(
  val inRange: Boolean,
  /** Null when the device has no fresh signal. */
  val distanceCm: Int?,
  /** The blocking distance the device is using. */
  val blockCm: Int,
) {
  companion object {
    val SERVICE: UUID = UUID.fromString("9b1c0001-6a2e-4f71-8c3d-5e7f0a1b2c3d")
    val RANGE: UUID = UUID.fromString("9b1c0002-6a2e-4f71-8c3d-5e7f0a1b2c3d")
    val SETTINGS: UUID = UUID.fromString("9b1c0003-6a2e-4f71-8c3d-5e7f0a1b2c3d")
    val BLOCK_CM = 50..1000

    private const val VERSION: Byte = 1
    private const val LENGTH = 7
    private const val UNKNOWN = 0xFFFF

    /** Null for a message this version does not understand. */
    fun parse(bytes: ByteArray): RangeReading? {
      if (bytes.size < LENGTH || bytes[0] != VERSION) return null
      val flags = bytes[1].toInt()
      val distance = bytes.uint16(3)
      return RangeReading(
        inRange = flags and 1 != 0,
        distanceCm = distance.takeIf { flags and 2 != 0 && it != UNKNOWN },
        blockCm = bytes.uint16(5),
      )
    }

    /** Settings message that asks for this blocking distance. */
    fun encodeBlock(cm: Int): ByteArray {
      require(cm in BLOCK_CM) { "Blocking distance must be $BLOCK_CM cm" }
      return byteArrayOf(VERSION, cm.toByte(), (cm shr 8).toByte())
    }
  }
}

internal fun ByteArray.uint16(at: Int) = (this[at].toInt() and 0xFF) or ((this[at + 1].toInt() and 0xFF) shl 8)
