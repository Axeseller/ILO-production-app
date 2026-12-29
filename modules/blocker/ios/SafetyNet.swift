import DeviceActivity
import Foundation

/// So apps cannot stay blocked forever. While the shield is on, a Screen Time schedule is kept ending
/// a little ahead. If this app stops running (ended by iOS, force-quit, Bluetooth off), iOS runs the
/// monitor extension at that time and it lifts the shield. While the app runs, it keeps moving the end.
///
/// Screen Time wants at least 15 minutes between start and end, so for a nearer end the start is put
/// in the past. Whether iOS honours that is one of the things to find out on the iPhone.
enum SafetyNet {
  private static let name = DeviceActivityName("safety")
  private static let center = DeviceActivityCenter()

  private static var deadline: Date? {
    get { Shared.defaults.object(forKey: Shared.safetyDeadlineKey) as? Date }
    set { Shared.defaults.set(newValue, forKey: Shared.safetyDeadlineKey) }
  }

  /// Ends `seconds` from now, unless the armed end is already between `atLeast` and `seconds` away.
  static func arm(seconds: TimeInterval, atLeast: TimeInterval) {
    let now = Date()
    if let current = deadline {
      let left = current.timeIntervalSince(now)
      if left >= atLeast && left <= seconds + 1 { return }
    }
    let end = now.addingTimeInterval(seconds)
    let start = end.addingTimeInterval(-16 * 60)
    let parts: Set<Calendar.Component> = [.hour, .minute, .second]
    // Saved first: restarting a schedule can call the extension right away, and it checks this.
    deadline = end
    do {
      try center.startMonitoring(
        name,
        during: DeviceActivitySchedule(
          intervalStart: Calendar.current.dateComponents(parts, from: start),
          intervalEnd: Calendar.current.dateComponents(parts, from: end),
          repeats: false))
      DebugLog.add("Safety net armed, lifts in \(Int(seconds)) s if the app is gone")
    } catch {
      deadline = nil
      DebugLog.add("Safety net FAILED (\(Int(seconds)) s): \(error)")
    }
  }

  static func disarm() {
    guard deadline != nil else { return }
    deadline = nil
    center.stopMonitoring([name])
  }
}
