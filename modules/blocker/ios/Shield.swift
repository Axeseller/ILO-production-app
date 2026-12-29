import FamilyControls
import Foundation
import ManagedSettings

/// The chosen apps and the Screen Time shield over them. iOS keeps a shield until something lifts it,
/// also after the app is gone and after a restart.
enum Shield {
  private static let selectionKey = "selection"
  private static let store = ManagedSettingsStore(named: .init(Shared.shieldStore))

  static var selection: FamilyActivitySelection {
    get {
      guard let data = Shared.defaults.data(forKey: selectionKey),
        let value = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
      else { return FamilyActivitySelection() }
      return value
    }
    set {
      Shared.defaults.set(try? JSONEncoder().encode(newValue), forKey: selectionKey)
      DebugLog.add("Chosen: \(newValue.applicationTokens.count) apps, \(newValue.categoryTokens.count) categories, \(newValue.webDomainTokens.count) websites")
    }
  }

  static var chosenCount: Int {
    let value = selection
    return value.applicationTokens.count + value.categoryTokens.count + value.webDomainTokens.count
  }

  static var isOn: Bool {
    store.shield.applications != nil || store.shield.applicationCategories != nil || store.shield.webDomains != nil
  }

  /// Safe to repeat: what is on screen always follows the last call.
  static func set(_ on: Bool) {
    let value = selection
    let wasOn = isOn
    if on {
      store.shield.applications = value.applicationTokens.isEmpty ? nil : value.applicationTokens
      store.shield.applicationCategories = value.categoryTokens.isEmpty ? nil : .specific(value.categoryTokens)
      store.shield.webDomains = value.webDomainTokens.isEmpty ? nil : value.webDomainTokens
    } else {
      store.clearAllSettings()
    }
    if wasOn != isOn { DebugLog.add(isOn ? "Shield ON" : "Shield OFF") }
  }
}
