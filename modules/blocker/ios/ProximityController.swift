import FamilyControls
import UIKit

/// Decides whether the shield is on. Runs from app launch, also when iOS relaunches the app in the
/// background, and does not need JavaScript. Main thread only.
final class ProximityController {
  static let shared = ProximityController()

  private static let enabledKey = "linkEnabled"
  private static let delayKey = "leaveDelay"
  private static let pretendKey = "pretendNear"
  /// The device repeats itself every 10 s, so this is three missed messages.
  private static let readingValid: TimeInterval = 35

  let link = FocusLink()
  private(set) var reading: RangeReading?
  var onChange: () -> Void = {}

  private var readingAt: Date?
  private var delay = Shared.read(LeaveDelay.self, delayKey) ?? LeaveDelay()
  private var timer: Timer?
  private var task = UIBackgroundTaskIdentifier.invalid
  private var launched = false

  var pretendNear: Bool {
    get { Shared.defaults.bool(forKey: Self.pretendKey) }
    set {
      Shared.defaults.set(newValue, forKey: Self.pretendKey)
      DebugLog.add("Pretend near: \(newValue)")
      evaluate()
    }
  }

  /// True from `connect` until `stop`, also across restarts.
  var enabled: Bool { Shared.defaults.bool(forKey: Self.enabledKey) }

  var inRange: Bool { delay.inRange(now: Date()) }

  func launch() {
    guard !launched else { return }
    launched = true
    link.onReading = { [weak self] in self?.received($0) }
    link.onChange = { [weak self] in self?.onChange() }
    NotificationCenter.default.addObserver(
      forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
    ) { [weak self] _ in
      DebugLog.add("App opened")
      self?.evaluate()
    }
    NotificationCenter.default.addObserver(
      forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main
    ) { _ in DebugLog.add("App in background") }
    if Shared.defaults.bool(forKey: Self.enabledKey) { link.start() }
    evaluate()
  }

  func connect() {
    Shared.defaults.set(true, forKey: Self.enabledKey)
    link.start()
    evaluate()
  }

  /// Lifts what the device holds and stops following the device until `connect` again.
  func stop() {
    DebugLog.add("Stopped by the person: no longer following the device")
    Shared.defaults.set(false, forKey: Self.enabledKey)
    Shared.defaults.set(false, forKey: Self.pretendKey)
    link.stop()
    reading = nil
    delay = LeaveDelay()
    evaluate()
  }

  private func received(_ next: RangeReading?) {
    if let next, next.inRange != reading?.inRange {
      DebugLog.add("\(next.inRange ? "In range" : "Out of range"), \(next.distanceCm.map { "\($0) cm" } ?? "distance unknown")")
    }
    reading = next
    readingAt = next == nil ? nil : Date()
    evaluate()
  }

  func evaluate() {
    let now = Date()
    if let at = readingAt, now.timeIntervalSince(at) >= Self.readingValid {
      DebugLog.add("No range message for \(Int(now.timeIntervalSince(at))) s, counting as away")
      reading = nil
      readingAt = nil
    }
    let near = pretendNear || reading?.inRange == true
    let before = delay
    delay.update(near: near, now: now)
    if delay != before {
      Shared.write(delay, Self.delayKey)
      if let remaining = delay.remaining(now: now), before.near { DebugLog.add("Leaving: unblocks in \(Int(remaining)) s") }
    }

    let on = delay.inRange(now: now)
    Shared.defaults.set(on, forKey: Shared.inRangeKey)
    Enforcer.apply()

    timer?.invalidate()
    let remaining = delay.remaining(now: now)
    if !on || Enforcer.items.isEmpty {
      SafetyNet.disarm()
    } else if let remaining {
      // iOS may suspend the app before the delay ends.
      SafetyNet.arm(seconds: remaining + 60, atLeast: remaining + 30)
    } else {
      SafetyNet.arm(seconds: 16 * 60, atLeast: 11 * 60)
    }

    // The next moment the clock alone changes something, while the app is awake.
    let policy = Enforcer.policy()
    var next = policy.rules.apps.compactMap { policy.decide($0.packageName).nextChangeAtMs }.min()
      .map { Double($0) / 1000 - now.timeIntervalSince1970 }
    if let remaining {
      beginBackgroundTask()
      next = min(next ?? remaining, remaining)
    } else {
      // Next moment a silent device counts as away. Does not fire while suspended.
      if let at = readingAt {
        let silent = at.addingTimeInterval(Self.readingValid).timeIntervalSince(now)
        next = min(next ?? silent, silent)
      }
      endBackgroundTask()
    }
    if let next { schedule(after: next + 0.1) }
    onChange()
  }

  private func schedule(after seconds: TimeInterval) {
    timer = Timer.scheduledTimer(withTimeInterval: max(0.1, seconds), repeats: false) { [weak self] _ in
      self?.evaluate()
    }
  }

  private func beginBackgroundTask() {
    guard task == .invalid else { return }
    task = UIApplication.shared.beginBackgroundTask(withName: "leave-delay") { [weak self] in
      // Better a few seconds early than blocked until the safety net.
      DebugLog.add("iOS is about to suspend the app during the leave delay: unblocking now")
      self?.delay = LeaveDelay()
      Shared.defaults.removeObject(forKey: Self.delayKey)
      Shared.defaults.set(false, forKey: Shared.inRangeKey)
      Enforcer.apply()
      SafetyNet.disarm()
      self?.endBackgroundTask()
    }
    let left = UIApplication.shared.backgroundTimeRemaining
    if left < 1000 { DebugLog.add("Background time left: \(Int(left)) s") }
  }

  private func endBackgroundTask() {
    guard task != .invalid else { return }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}
