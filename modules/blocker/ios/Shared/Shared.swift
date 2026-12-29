import Foundation

/// Names and storage the app shares with its extensions. Everything in this folder and Core/Policy.swift
/// is compiled into the extensions too, through the links in targets/_shared.
enum Shared {
  static let group = "group.com.projectnow.app"
  static let shieldStore = "projectnow"
  static let safetyDeadlineKey = "safetyDeadline"
  /// Near the Focus Device after the leave delay, as the app last saw it.
  static let inRangeKey = "inRange"

  static var defaults: UserDefaults { UserDefaults(suiteName: group) ?? .standard }

  static func read<T: Decodable>(_ type: T.Type, _ key: String) -> T? {
    defaults.data(forKey: key).flatMap { try? JSONDecoder().decode(type, from: $0) }
  }

  static func write<T: Encodable>(_ value: T, _ key: String) {
    defaults.set(try? JSONEncoder().encode(value), forKey: key)
  }
}
