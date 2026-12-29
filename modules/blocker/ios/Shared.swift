import Foundation

/// Names and storage the app shares with the monitor extension. The extension is a separate program
/// and repeats these in targets/monitor: change both together.
enum Shared {
  static let group = "group.com.projectnow.app"
  static let shieldStore = "projectnow"
  static let safetyDeadlineKey = "safetyDeadline"

  static var defaults: UserDefaults { UserDefaults(suiteName: group) ?? .standard }
}
