import DeviceActivity
import Foundation

/// iOS runs this when a schedule starts or ends, a pass runs out, a new day begins, or the safety net
/// fires because the app is no longer running. See Enforcer.swift.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    if activity.rawValue == "safety" {
      let deadline = Shared.defaults.object(forKey: Shared.safetyDeadlineKey) as? Date
      // Moving the wake-up can also call this. Only the real time counts.
      guard let deadline, Date() >= deadline.addingTimeInterval(-20) else { return }
      Shared.defaults.set(false, forKey: Shared.inRangeKey)
      Shared.defaults.removeObject(forKey: "leaveDelay")
      DebugLog.add("Safety net: the app was not running, counting as away")
    }
    refresh()
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    refresh()
  }

  /// A little ahead, so a wake-up that comes early still finds the moment passed.
  private func refresh() { Enforcer.apply(at: Date().addingTimeInterval(20)) }
}
