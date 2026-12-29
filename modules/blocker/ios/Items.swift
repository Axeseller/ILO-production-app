import FamilyControls
import Foundation
import ManagedSettings

/// Keeps the list of blockable things, their rules and Apple's picker in step. App only.
enum Items {
  private static func newId() -> String {
    let next = Shared.defaults.integer(forKey: "nextItem") + 1
    Shared.defaults.set(next, forKey: "nextItem")
    return "item\(next)"
  }

  private static func encode<T: Encodable>(_ token: T) -> Data? { try? JSONEncoder().encode(token) }

  /// What the picker shows as ticked.
  static var selection: FamilyActivitySelection {
    var value = FamilyActivitySelection()
    for item in Enforcer.items {
      if item.kind == .app, let token = item.decoded(ApplicationToken.self) { value.applicationTokens.insert(token) }
      if item.kind == .category, let token = item.decoded(ActivityCategoryToken.self) {
        value.categoryTokens.insert(token)
      }
      if item.kind == .web, let token = item.decoded(WebDomainToken.self) { value.webDomainTokens.insert(token) }
    }
    return value
  }

  /// New ticks become items with a "near" rule; removed ticks take their rules with them.
  static func use(_ picked: FamilyActivitySelection) {
    var apps = picked.applicationTokens
    var categories = picked.categoryTokens
    var webs = picked.webDomainTokens
    var kept: [BlockItem] = []
    var removed = Set<String>()
    for item in Enforcer.items {
      let stays: Bool
      switch item.kind {
      case .app: stays = item.decoded(ApplicationToken.self).flatMap { apps.remove($0) } != nil
      case .category: stays = item.decoded(ActivityCategoryToken.self).flatMap { categories.remove($0) } != nil
      case .web: stays = item.decoded(WebDomainToken.self).flatMap { webs.remove($0) } != nil
      case .site: stays = true
      }
      if stays { kept.append(item) } else { removed.insert(item.id) }
    }
    let added =
      apps.map { BlockItem(id: newId(), kind: .app, token: encode($0)) }
      + categories.map { BlockItem(id: newId(), kind: .category, token: encode($0)) }
      + webs.map { BlockItem(id: newId(), kind: .web, token: encode($0)) }
    var rules = Enforcer.rules
    rules.remove(removed)
    rules.apps += added.map { AppRule(packageName: $0.id) }
    Enforcer.items = kept + added
    Enforcer.rules = rules
    DebugLog.add("Chosen: \(added.count) added, \(removed.count) removed, \(Enforcer.items.count) in all")
  }

  /// False when it is not a web address.
  static func addSite(_ input: String) -> Bool {
    let text = input.trimmingCharacters(in: .whitespaces).lowercased()
    guard var host = URL(string: text.contains("://") ? text : "https://\(text)")?.host else { return false }
    if host.hasPrefix("www.") { host.removeFirst(4) }
    guard host.range(of: #"^([a-z0-9-]+\.)+[a-z]{2,}$"#, options: .regularExpression) != nil else { return false }
    let id = "site:\(host)"
    if !Enforcer.items.contains(where: { $0.id == id }) {
      Enforcer.items += [BlockItem(id: id, kind: .site, domain: host)]
      var rules = Enforcer.rules
      rules.apps.append(AppRule(packageName: id))
      Enforcer.rules = rules
    }
    return true
  }

  /// The screens save all rules at once. An item without a rule is no longer blocked.
  static func save(_ rules: Rules) {
    let chosen = Set(rules.apps.map(\.packageName))
    Enforcer.items = Enforcer.items.filter { chosen.contains($0.id) }
    Enforcer.rules = rules
  }

  /// The first prototype only kept Apple's selection.
  static func migrate() {
    guard let data = Shared.defaults.data(forKey: "selection") else { return }
    Shared.defaults.removeObject(forKey: "selection")
    if let old = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) { use(old) }
  }
}
