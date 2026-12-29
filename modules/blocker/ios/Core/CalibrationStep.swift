import Foundation

/// Where a guided calibration stands. Format: PROTOCOL.md in ILO-Hardware, "Bluetooth service".
/// Mirrors CalibrationStep.kt.
public struct CalibrationStep: Equatable {
  public let state: String
  /// 1 near spot, 2 far spot, 3 and up the phone's orientations at the far spot.
  public let step: Int
  public let steps: Int
  /// Where the phone should lie.
  public let distanceCm: Int
  /// Why the step is asked for again, or why it failed.
  public let why: String

  private static let version: UInt8 = 1
  private static let length = 8
  private static let states = ["idle", "ready", "settling", "measuring", "done", "failed"]
  private static let reasons = ["none", "moved", "unsettled", "too_close", "no_signal", "not_weaker"]
  private static let commands: [String: UInt8] = ["start": 1, "next": 2, "stop": 3]

  /// Nil for a message this version does not understand.
  public init?(_ data: Data) {
    let bytes = [UInt8](data)
    guard bytes.count >= Self.length, bytes[0] == Self.version, Int(bytes[1]) < Self.states.count else { return nil }
    state = Self.states[Int(bytes[1])]
    step = Int(bytes[2])
    steps = Int(bytes[3])
    distanceCm = Int(bytes[4]) | Int(bytes[5]) << 8
    why = Int(bytes[6]) < Self.reasons.count ? Self.reasons[Int(bytes[6])] : "none"
  }

  /// Nil for a command the device does not have.
  public static func encode(_ command: String) -> Data? {
    commands[command].map { Data([version, $0]) }
  }
}
