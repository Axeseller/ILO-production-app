import Foundation

/// One range message from the Focus Device. Format: PROTOCOL.md in ILO-Hardware, "Bluetooth service".
/// Mirrors RangeReading.kt.
public struct RangeReading: Equatable {
  public let inRange: Bool
  /// Nil when the device has no fresh signal.
  public let distanceCm: Int?
  /// The blocking distance the device is using.
  public let blockCm: Int

  private static let version: UInt8 = 1
  private static let length = 7
  private static let unknown = 0xFFFF

  /// Settings message that asks for this blocking distance. Nil outside what the device accepts.
  public static func encodeBlock(_ cm: Int) -> Data? {
    guard (50...1000).contains(cm) else { return nil }
    return Data([version, UInt8(cm & 0xFF), UInt8(cm >> 8)])
  }

  /// Nil for a message this version does not understand.
  public init?(_ data: Data) {
    let bytes = [UInt8](data)
    guard bytes.count >= Self.length, bytes[0] == Self.version else { return nil }
    let distance = Int(bytes[3]) | Int(bytes[4]) << 8
    inRange = bytes[1] & 1 != 0
    distanceCm = bytes[1] & 2 != 0 && distance != Self.unknown ? distance : nil
    blockCm = Int(bytes[5]) | Int(bytes[6]) << 8
  }
}
