import Foundation

/// The rules and what they decide. Mirrors PolicyModels.kt and PolicyEngine.kt; all of them answer
/// shared/policy-cases.json. Change them together. Pure: no clock, no state.

public struct Limit: Codable, Equatable {
  public var opensPerDay: Int
  /// Length of one open.
  public var minutes: Int

  public init(opensPerDay: Int = 4, minutes: Int = 15) {
    self.opensPerDay = opensPerDay
    self.minutes = minutes
  }
}

public struct AppRule: Codable, Equatable {
  public var packageName: String
  /// "near": blocked only near the Focus Device. "always": also asks for a pass away from it.
  public var mode: String
  public var limit: Limit

  public init(packageName: String, mode: String = "near", limit: Limit = Limit()) {
    self.packageName = packageName
    self.mode = mode
    self.limit = limit
  }

  public init(from decoder: Decoder) throws {
    let values = try decoder.container(keyedBy: CodingKeys.self)
    packageName = try values.decode(String.self, forKey: .packageName)
    mode = try values.decode(String.self, forKey: .mode)
    limit = try values.decodeIfPresent(Limit.self, forKey: .limit) ?? Limit()
  }
}

/// While groups are on, its rules replace those of the apps in it. An app is in one group at most.
public struct AppGroup: Codable, Equatable {
  public var id: String
  public var name: String
  public var packages: [String]
  public var mode: String
  public var limit: Limit
  public var sharedOpens: Bool
}

public struct Schedule: Codable, Equatable {
  public var id: String
  public var name: String
  /// ISO weekdays, 1 = Monday. An overnight window belongs to its start day.
  public var days: [Int]
  public var startMin: Int
  /// Exclusive. endMin <= startMin runs into the next day.
  public var endMin: Int
  public var enabled: Bool
  public var groupId: String?
  /// With neither this nor groupId, every chosen app.
  public var packageName: String?

  /// The screens compare these two with null, so null is written out.
  public func encode(to encoder: Encoder) throws {
    var values = encoder.container(keyedBy: CodingKeys.self)
    try values.encode(id, forKey: .id)
    try values.encode(name, forKey: .name)
    try values.encode(days, forKey: .days)
    try values.encode(startMin, forKey: .startMin)
    try values.encode(endMin, forKey: .endMin)
    try values.encode(enabled, forKey: .enabled)
    try values.encode(groupId, forKey: .groupId)
    try values.encode(packageName, forKey: .packageName)
  }
}

public struct Rules: Codable, Equatable {
  public var apps: [AppRule]
  public var schedules: [Schedule]
  public var groups: [AppGroup]
  public var groupsEnabled: Bool

  public init(apps: [AppRule] = [], schedules: [Schedule] = [], groups: [AppGroup] = [], groupsEnabled: Bool = true) {
    self.apps = apps
    self.schedules = schedules
    self.groups = groups
    self.groupsEnabled = groupsEnabled
  }

  public init(from decoder: Decoder) throws {
    let values = try decoder.container(keyedBy: CodingKeys.self)
    apps = try values.decode([AppRule].self, forKey: .apps)
    schedules = try values.decode([Schedule].self, forKey: .schedules)
    groups = try values.decodeIfPresent([AppGroup].self, forKey: .groups) ?? []
    groupsEnabled = try values.decodeIfPresent(Bool.self, forKey: .groupsEnabled) ?? true
  }

  /// Forgets these apps, their places in groups and their own schedules.
  public mutating func remove(_ names: Set<String>) {
    apps.removeAll { names.contains($0.packageName) }
    schedules.removeAll { $0.packageName.map(names.contains) ?? false }
    for index in groups.indices { groups[index].packages.removeAll { names.contains($0) } }
  }
}

public struct Pass: Codable, Equatable {
  public var packageName: String
  public var startedAtMs: Int64
  public var endsAtMs: Int64

  public init(packageName: String, startedAtMs: Int64, endsAtMs: Int64) {
    self.packageName = packageName
    self.startedAtMs = startedAtMs
    self.endsAtMs = endsAtMs
  }
}

/// A pass that was started. Kept for the day, also after a lock ended the pass itself.
public struct Open: Codable, Equatable {
  public var packageName: String
  public var atMs: Int64

  public init(packageName: String, atMs: Int64) {
    self.packageName = packageName
    self.atMs = atMs
  }
}

public enum Verdict: String { case open, gated, locked }
public enum LockReason: String { case focus_device, schedule, limit, none }

public struct Decision: Equatable {
  public var verdict: Verdict
  public var reason: LockReason
  /// Next time the clock alone changes this decision. Nil while the Focus Device holds the lock.
  public var nextChangeAtMs: Int64?
  public var passEndsAtMs: Int64?
  public var opensLeft: Int?
  public var openMinutes: Int?
}

public struct Policy {
  public var nowMs: Int64
  public var timeZone: TimeZone
  public var inRange: Bool
  public var passes: [Pass]
  public var rules: Rules
  public var opens: [Open]

  public init(nowMs: Int64, timeZone: TimeZone, inRange: Bool, passes: [Pass], rules: Rules, opens: [Open]) {
    self.nowMs = nowMs
    self.timeZone = timeZone
    self.inRange = inRange
    self.passes = passes
    self.rules = rules
    self.opens = opens
  }

  private static let minuteMs: Int64 = 60_000
  private static let dayMs: Int64 = 24 * 60 * 60_000

  public func decide(_ packageName: String) -> Decision {
    guard let app = rules.apps.first(where: { $0.packageName == packageName }) else {
      return Decision(verdict: .open, reason: .none)
    }
    if inRange { return Decision(verdict: .locked, reason: .focus_device) }

    let schedules = schedulesFor(packageName)
    let scheduleChange = nextScheduleChange(schedules, from: nowMs)
    if scheduleLocked(schedules, at: nowMs) {
      return Decision(verdict: .locked, reason: .schedule, nextChangeAtMs: scheduleChange)
    }
    let group = groupOf(packageName)
    if (group?.mode ?? app.mode) == "near" {
      return Decision(verdict: .open, reason: .none, nextChangeAtMs: scheduleChange)
    }

    if let passEnds = survivingPasses().filter({ $0.packageName == packageName }).map(\.endsAtMs).max() {
      return Decision(
        verdict: .open, reason: .none, nextChangeAtMs: min(passEnds, scheduleChange ?? passEnds),
        passEndsAtMs: passEnds)
    }

    let limit = group?.limit ?? app.limit
    let counted = group?.sharedOpens == true ? group!.packages : [packageName]
    let left = max(0, limit.opensPerDay - opensToday().filter { counted.contains($0.packageName) }.count)
    let midnight = nextMidnight(from: nowMs)
    let next = min(midnight, scheduleChange ?? midnight)
    if left == 0 { return Decision(verdict: .locked, reason: .limit, nextChangeAtMs: next, opensLeft: 0) }
    return Decision(verdict: .gated, reason: .none, nextChangeAtMs: next, opensLeft: left, openMinutes: limit.minutes)
  }

  /// Passes still valid. Any lock that is on now, or that a schedule started during the pass, ends it.
  public func survivingPasses() -> [Pass] {
    if inRange { return [] }
    return passes.filter { pass in
      let schedules = schedulesFor(pass.packageName)
      return nowMs >= pass.startedAtMs && nowMs < pass.endsAtMs && !scheduleLocked(schedules, at: nowMs)
        && (nextScheduleChange(schedules, from: pass.startedAtMs).map { $0 > nowMs } ?? true)
    }
  }

  /// Opens that count today. Later days stay too, so moving the clock back and forth forgets nothing.
  public func opensToday() -> [Open] {
    let today = localDay(nowMs)
    return opens.filter { localDay($0.atMs) >= today }
  }

  /// A new pass, or nil when the app is locked or needs none.
  public func startPass(_ packageName: String) -> Pass? {
    let decision = decide(packageName)
    guard decision.verdict == .gated, let minutes = decision.openMinutes else { return nil }
    return Pass(packageName: packageName, startedAtMs: nowMs, endsAtMs: nowMs + Int64(minutes) * Self.minuteMs)
  }

  /// When a schedule next closes or opens any chosen app.
  public func nextScheduleChange() -> Int64? {
    rules.apps.compactMap { nextScheduleChange(schedulesFor($0.packageName), from: nowMs) }.min()
  }

  private func groupOf(_ packageName: String) -> AppGroup? {
    rules.groupsEnabled ? rules.groups.first { $0.packages.contains(packageName) } : nil
  }

  private func schedulesFor(_ packageName: String) -> [Schedule] {
    let group = groupOf(packageName)
    return rules.schedules.filter {
      if let groupId = $0.groupId { return groupId == group?.id }
      if let name = $0.packageName { return group == nil && name == packageName }
      return true
    }
  }

  private func offset(_ epochMs: Int64) -> Int64 {
    Int64(timeZone.secondsFromGMT(for: Date(timeIntervalSince1970: Double(epochMs) / 1000))) * 1000
  }

  private func floorDiv(_ a: Int64, _ b: Int64) -> Int64 { a / b - (a % b < 0 ? 1 : 0) }

  private func localDay(_ epochMs: Int64) -> Int64 { floorDiv(epochMs + offset(epochMs), Self.dayMs) }

  /// Two guesses, so a moment next to a clock change is not missed.
  private func epochs(atLocal localMs: Int64) -> [Int64] {
    let first = localMs - offset(localMs)
    return [first, localMs - offset(first)]
  }

  private func nextMidnight(from: Int64) -> Int64 {
    let today = localDay(from)
    let guesses = epochs(atLocal: (today + 1) * Self.dayMs)
    return guesses.filter { localDay($0) > today }.min() ?? guesses.max()!
  }

  private func covers(_ schedule: Schedule, _ weekday: Int, _ minute: Int) -> Bool {
    if schedule.startMin < schedule.endMin {
      return schedule.days.contains(weekday) && minute >= schedule.startMin && minute < schedule.endMin
    }
    let previous = weekday == 1 ? 7 : weekday - 1
    return (schedule.days.contains(weekday) && minute >= schedule.startMin)
      || (schedule.days.contains(previous) && minute < schedule.endMin)
  }

  private func scheduleLocked(_ schedules: [Schedule], at epochMs: Int64) -> Bool {
    let local = epochMs + offset(epochMs)
    let day = floorDiv(local, Self.dayMs)
    // 1970-01-01 was a Thursday (4).
    let weekday = Int(((day + 3) % 7 + 7) % 7) + 1
    let minute = Int((local - day * Self.dayMs) / Self.minuteMs)
    return schedules.contains { $0.enabled && covers($0, weekday, minute) }
  }

  /// First moment after `from` when the combined schedule lock turns on or off.
  private func nextScheduleChange(_ schedules: [Schedule], from: Int64) -> Int64? {
    let today = localDay(from)
    var candidates = Set<Int64>()
    for schedule in schedules where schedule.enabled {
      for day in today...(today + 8) {
        for minute in [schedule.startMin, schedule.endMin] {
          candidates.formUnion(epochs(atLocal: day * Self.dayMs + Int64(minute) * Self.minuteMs))
        }
      }
    }
    let lockedNow = scheduleLocked(schedules, at: from)
    return candidates.sorted().first { $0 > from && scheduleLocked(schedules, at: $0) != lockedNow }
  }
}
