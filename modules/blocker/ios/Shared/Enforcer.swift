import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

/// One thing that can be blocked. iOS does not say which app a token stands for, so each gets an id of
/// our own, which is what the rules call `packageName`.
struct BlockItem: Codable {
  enum Kind: String, Codable { case app, category, web, site }
  var id: String
  var kind: Kind
  /// Apple's token, encoded. Nil for a typed website.
  var token: Data?
  var domain: String?

  func decoded<T: Decodable>(_ type: T.Type) -> T? {
    token.flatMap { try? JSONDecoder().decode(type, from: $0) }
  }
}

/// Puts the rules into effect. The app and the extensions all go through here, so they cannot disagree.
/// iOS keeps a shield until something lifts it, also after the app is gone and after a restart.
enum Enforcer {
  private static let store = ManagedSettingsStore(named: .init(Shared.shieldStore))

  static var rules: Rules {
    get { Shared.read(Rules.self, "rules") ?? Rules() }
    set { Shared.write(newValue, "rules") }
  }
  static var items: [BlockItem] {
    get { Shared.read([BlockItem].self, "items") ?? [] }
    set { Shared.write(newValue, "items") }
  }
  static var passes: [Pass] { Shared.read([Pass].self, "passes") ?? [] }
  static var opens: [Open] { Shared.read([Open].self, "opens") ?? [] }

  static func policy(at date: Date = Date()) -> Policy {
    Policy(
      nowMs: Int64(date.timeIntervalSince1970 * 1000), timeZone: .current,
      inRange: Shared.defaults.bool(forKey: Shared.inRangeKey), passes: passes, rules: rules, opens: opens)
  }

  /// A typed website has no button to open it, so it is only ever open or closed.
  static func closes(_ item: BlockItem, _ decision: Decision) -> Bool {
    item.kind == .site ? decision.verdict == .locked : decision.verdict != .open
  }

  static var isOn: Bool {
    store.shield.applications != nil || store.shield.applicationCategories != nil || store.shield.webDomains != nil
      || store.webContent.blockedByFilter != nil
  }

  /// Safe to repeat: what is on screen always follows the last call.
  static func apply(at date: Date = Date()) {
    let policy = policy(at: date)
    var apps = Set<ApplicationToken>()
    var openApps = Set<ApplicationToken>()
    var categories = Set<ActivityCategoryToken>()
    var webs = Set<WebDomainToken>()
    var openWebs = Set<WebDomainToken>()
    var sites = Set<WebDomain>()
    for item in items {
      let closed = closes(item, policy.decide(item.id))
      switch item.kind {
      case .app:
        if let token = item.decoded(ApplicationToken.self) { if closed { apps.insert(token) } else { openApps.insert(token) } }
      case .category:
        if closed, let token = item.decoded(ActivityCategoryToken.self) { categories.insert(token) }
      case .web:
        if let token = item.decoded(WebDomainToken.self) { if closed { webs.insert(token) } else { openWebs.insert(token) } }
      case .site:
        if closed, let domain = item.domain { sites.insert(WebDomain(domain: domain)) }
      }
    }
    let wasOn = isOn
    store.shield.applications = apps.isEmpty ? nil : apps
    // An app with its own open rule stays open inside a closed category.
    store.shield.applicationCategories = categories.isEmpty ? nil : .specific(categories, except: openApps)
    store.shield.webDomainCategories = categories.isEmpty ? nil : .specific(categories, except: openWebs)
    store.shield.webDomains = webs.isEmpty ? nil : webs
    store.webContent.blockedByFilter = sites.isEmpty ? nil : .specific(sites)
    if wasOn != isOn { DebugLog.add(isOn ? "Shield ON" : "Shield OFF") }

    let survivors = policy.survivingPasses()
    if survivors != policy.passes { Shared.write(survivors, "passes") }
    let today = policy.opensToday()
    if today != policy.opens { Shared.write(today, "opens") }
  }

  /// Starts one open of an app that asks first. False when it is locked.
  static func openPass(_ id: String) -> Bool {
    guard let pass = policy().startPass(id) else { return false }
    Shared.write(passes + [pass], "passes")
    Shared.write(opens + [Open(packageName: id, atMs: pass.startedAtMs)], "opens")
    DebugLog.add("Pass started: \(id)")
    // Wakes the monitor extension when it ends.
    wake("pass.\(id)", at: Date(timeIntervalSince1970: Double(pass.endsAtMs) / 1000))
    apply()
    return true
  }

  // MARK: Waking the monitor extension

  private static let center = DeviceActivityCenter()

  /// iOS calls the extension when a schedule starts, so each moment that matters is the start of one.
  /// The 30 minutes after it are only there because Screen Time wants at least 15.
  static func wake(_ name: String, at date: Date) {
    let parts: Set<Calendar.Component> = [.year, .month, .day, .hour, .minute, .second]
    let start = Calendar.current.dateComponents(parts, from: date)
    let end = Calendar.current.dateComponents(parts, from: date.addingTimeInterval(30 * 60))
    do {
      try center.startMonitoring(
        DeviceActivityName(name), during: DeviceActivitySchedule(intervalStart: start, intervalEnd: end, repeats: false))
    } catch {
      DebugLog.add("Could not set the wake-up \(name): \(error)")
    }
  }

  static func cancelWake(_ name: String) { center.stopMonitoring([DeviceActivityName(name)]) }

  /// One daily wake-up for every minute at which a schedule starts or ends, and midnight for new opens.
  static func scheduleWakes() {
    let minutes = Set(rules.schedules.filter(\.enabled).flatMap { [$0.startMin, $0.endMin] }).union([0])
    let wanted = items.isEmpty ? Set<String>() : Set(minutes.map { "at.\($0)" })
    let current = Set(center.activities.map(\.rawValue).filter { $0.hasPrefix("at.") })
    let stale = current.subtracting(wanted)
    if !stale.isEmpty { center.stopMonitoring(stale.map { DeviceActivityName($0) }) }
    for name in wanted.subtracting(current).sorted() {
      let minute = Int(name.dropFirst(3))!
      let end = (minute + 30) % (24 * 60)
      do {
        try center.startMonitoring(
          DeviceActivityName(name),
          during: DeviceActivitySchedule(
            intervalStart: DateComponents(hour: minute / 60, minute: minute % 60),
            intervalEnd: DateComponents(hour: end / 60, minute: end % 60), repeats: true))
      } catch {
        DebugLog.add("Could not set the daily wake-up \(name): \(error)")
      }
    }
  }
}

/// So apps cannot stay blocked forever by the Focus Device. While near, a wake-up is kept a little
/// ahead. If the app stops running (ended by iOS, force-quit, Bluetooth off), the monitor extension
/// runs at that time and counts the phone as away. While the app runs, it keeps moving it.
enum SafetyNet {
  private static let name = "safety"

  private static var deadline: Date? {
    get { Shared.defaults.object(forKey: Shared.safetyDeadlineKey) as? Date }
    set { Shared.defaults.set(newValue, forKey: Shared.safetyDeadlineKey) }
  }

  /// Fires `seconds` from now, unless the armed time is already between `atLeast` and `seconds` away.
  static func arm(seconds: TimeInterval, atLeast: TimeInterval) {
    let now = Date()
    if let current = deadline {
      let left = current.timeIntervalSince(now)
      if left >= atLeast && left <= seconds + 1 { return }
    }
    let end = now.addingTimeInterval(seconds)
    // Saved first: the extension checks this.
    deadline = end
    Enforcer.wake(name, at: end)
    DebugLog.add("Safety net armed, lifts in \(Int(seconds)) s if the app is gone")
  }

  static func disarm() {
    guard deadline != nil else { return }
    deadline = nil
    Enforcer.cancelWake(name)
  }
}
