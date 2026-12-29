import DeviceActivity
import Foundation
import ManagedSettings

/// The safety net: iOS runs this when the schedule the app keeps moving ahead is allowed to end, which
/// means the app is no longer running. See SafetyNet.swift. Names repeat ios/Shared.swift.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  private let group = "group.com.projectnow.app"

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    let deadline = UserDefaults(suiteName: group)?.object(forKey: "safetyDeadline") as? Date
    // Restarting or stopping a schedule can also end it. Only the real end counts.
    guard let deadline, Date() >= deadline.addingTimeInterval(-20) else { return }
    ManagedSettingsStore(named: .init("projectnow")).clearAllSettings()
    log("Safety net: the app was not running, unblocked")
  }

  private func log(_ message: String) {
    guard let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else { return }
    let url = folder.appendingPathComponent("blocker.log")
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.dateFormat = "MM-dd HH:mm:ss.SSS"
    let line = Data("\(formatter.string(from: Date())) \(message)\n".utf8)
    if let handle = try? FileHandle(forWritingTo: url) {
      defer { try? handle.close() }
      _ = try? handle.seekToEnd()
      try? handle.write(contentsOf: line)
    } else {
      try? line.write(to: url)
    }
  }
}
