import Foundation

/// Turns raw "near the Focus Device" readings into the range used for blocking: entering counts at
/// once, leaving only after the delay. Mirrors RangeState.kt.
///
/// iOS can end the process at any time, so this is saved and uses the wall clock. Moving the clock
/// back cannot stretch the delay.
public struct LeaveDelay: Codable, Equatable {
  public static let seconds: TimeInterval = 30

  public private(set) var near = false
  public private(set) var leftAt: Date?

  public init() {}

  public mutating func update(near nowNear: Bool, now: Date) {
    if near && !nowNear { leftAt = now }
    if nowNear { leftAt = nil }
    if let left = leftAt, left > now { leftAt = now }
    near = nowNear
  }

  public func inRange(now: Date) -> Bool { near || remaining(now: now) != nil }

  /// Time left in the leave delay, or nil when it is not running.
  public func remaining(now: Date) -> TimeInterval? {
    guard let left = leftAt else { return nil }
    let time = min(Self.seconds, left.timeIntervalSince(now) + Self.seconds)
    return time > 0 ? time : nil
  }
}
