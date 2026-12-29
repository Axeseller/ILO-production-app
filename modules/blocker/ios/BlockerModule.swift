import ExpoModulesCore
import FamilyControls
import SwiftUI

/// Answers the calls the shared screens make. An app's `packageName` here is a BlockItem id.
public class BlockerModule: Module {
  private var controller: ProximityController { .shared }
  private var screenTime: Bool { AuthorizationCenter.shared.authorizationStatus == .approved }

  public func definition() -> ModuleDefinition {
    Name("Blocker")
    Events("onStateChange")

    View(TokenView.self) {
      Prop("item") { (view: TokenView, item: String) in view.show(item: item, iconOnly: view.wantsIcon) }
      Prop("icon") { (view: TokenView, icon: Bool) in view.wantsIcon = icon }
    }

    OnCreate {
      DispatchQueue.main.async { Items.migrate() }
    }

    OnStartObserving { [weak self] in
      DispatchQueue.main.async { [weak self] in
        self?.controller.onChange = { [weak self] in self?.sendEvent("onStateChange") }
      }
    }
    OnStopObserving {
      DispatchQueue.main.async { self.controller.onChange = {} }
    }

    Function("getPreferences") { () -> [String: Any?] in
      [
        "language": Shared.defaults.string(forKey: "language"),
        "setupDone": Shared.defaults.bool(forKey: "setupDone"),
      ]
    }

    AsyncFunction("setLanguage") { (language: String) in
      Shared.defaults.set(language, forKey: "language")
    }

    AsyncFunction("finishSetup") {
      Shared.defaults.set(true, forKey: "setupDone")
    }

    // The shape of BlockerState in types.ts. Screen Time permission stands in for Android's service.
    AsyncFunction("getState") { () -> [String: Any?] in
      let reading = self.controller.reading
      let calibration = self.controller.link.calibration
      let policy = Enforcer.policy()
      let decisions = policy.rules.apps.map { policy.decide($0.packageName) }
      let reasons = Set(decisions.map(\.reason))
      let lock: [String: Any?]? =
        !self.screenTime || decisions.isEmpty
        ? nil
        : [
          "reason": (reasons.count == 1 ? reasons.first! : LockReason.none).rawValue,
          "closedApps": decisions.filter { $0.verdict == .locked }.count,
          "nextChangeAtMs": policy.inRange ? nil : policy.nextScheduleChange().map(Double.init),
        ]
      return [
        "serviceEnabled": self.screenTime,
        "serviceRunning": self.screenTime,
        "advancedProtection": false,
        "inRange": self.controller.inRange,
        "link": self.controller.link.state,
        "distanceCm": reading?.distanceCm,
        "blockCm": reading?.blockCm,
        "calibration": calibration.map {
          ["state": $0.state, "step": $0.step, "steps": $0.steps, "distanceCm": $0.distanceCm, "why": $0.why]
            as [String: Any]
        },
        "deviceAddress": self.controller.enabled ? "focus-device" : nil,
        "pretendNear": self.controller.pretendNear,
        "logging": true,
        "lock": lock,
        "dns": nil,
        "passes": policy.survivingPasses().map {
          ["packageName": $0.packageName, "endsAtMs": Double($0.endsAtMs)] as [String: Any]
        },
        "opensToday": Dictionary(policy.opensToday().map { ($0.packageName, 1) }, uniquingKeysWith: +),
      ]
    }.runOnQueue(.main)

    AsyncFunction("getRules") { () -> String in
      String(data: (try? JSONEncoder().encode(Enforcer.rules)) ?? Data(), encoding: .utf8) ?? ""
    }.runOnQueue(.main)

    AsyncFunction("setRules") { (json: String) in
      Items.save(try JSONDecoder().decode(Rules.self, from: Data(json.utf8)))
      self.rulesChanged()
    }.runOnQueue(.main)

    // Names of apps stay empty: iOS only draws them, in TokenView.
    AsyncFunction("listLaunchableApps") { () -> [[String: Any]] in
      Enforcer.items.map {
        ["packageName": $0.id, "label": $0.domain ?? "", "category": "other", "hasWebsite": true]
      }
    }.runOnQueue(.main)

    AsyncFunction("addWebsite") { (address: String) -> Bool in
      let added = Items.addSite(address)
      if added { self.rulesChanged() }
      return added
    }.runOnQueue(.main)

    AsyncFunction("requestScreenTime") { (promise: Promise) in
      Task { @MainActor in
        do {
          try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
          DebugLog.add("Screen Time permission granted")
          self.controller.evaluate()
          promise.resolve()
        } catch {
          DebugLog.add("Screen Time permission failed: \(error)")
          promise.reject("ERR_SCREEN_TIME", "\(error)")
        }
      }
    }

    AsyncFunction("pickApps") { (promise: Promise) in
      guard let parent = self.appContext?.utilities?.currentViewController() else {
        return promise.reject("ERR_NO_SCREEN", "No screen to show the picker on")
      }
      var sheet: UIViewController?
      let picker = AppPicker(selection: Items.selection) { selection in
        if let selection {
          Items.use(selection)
          self.rulesChanged()
        }
        sheet?.dismiss(animated: true)
        promise.resolve()
      }
      let host = UIHostingController(rootView: picker)
      host.isModalInPresentation = true
      sheet = host
      parent.present(host, animated: true)
    }.runOnQueue(.main)

    AsyncFunction("connectDevice") {
      self.controller.connect()
    }.runOnQueue(.main)

    AsyncFunction("setPretendNear") { (value: Bool) in
      self.controller.pretendNear = value
    }.runOnQueue(.main)

    AsyncFunction("stopAll") {
      self.controller.stop()
    }.runOnQueue(.main)

    AsyncFunction("readRange") {
      self.controller.link.readRange()
    }.runOnQueue(.main)

    AsyncFunction("setBlockDistance") { (cm: Int) in
      self.controller.link.setBlockDistance(cm: cm)
    }.runOnQueue(.main)

    AsyncFunction("calibrate") { (command: String) in
      self.controller.link.calibrate(command)
    }.runOnQueue(.main)

    AsyncFunction("getDebugLog") { () -> String in
      DebugLog.read()
    }

    AsyncFunction("clearLog") {
      DebugLog.clear()
    }
  }

  private func rulesChanged() {
    Enforcer.scheduleWakes()
    controller.evaluate()
  }
}
