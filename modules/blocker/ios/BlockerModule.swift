import ExpoModulesCore
import FamilyControls
import SwiftUI

/// The iOS prototype. It has the two calls the shared code makes on every platform (preferences and
/// language) and what the test screen needs; the rest of the Android interface comes later.
public class BlockerModule: Module {
  private var controller: ProximityController { .shared }

  public func definition() -> ModuleDefinition {
    Name("Blocker")
    Events("onStateChange")

    OnStartObserving { [weak self] in
      DispatchQueue.main.async { [weak self] in
        self?.controller.onChange = { [weak self] in self?.sendEvent("onStateChange") }
      }
    }
    OnStopObserving {
      DispatchQueue.main.async { self.controller.onChange = {} }
    }

    Function("getPreferences") { () -> [String: Any?] in
      ["language": Shared.defaults.string(forKey: "language"), "setupDone": false]
    }

    AsyncFunction("setLanguage") { (language: String) in
      Shared.defaults.set(language, forKey: "language")
    }

    AsyncFunction("getPrototypeState") { () -> [String: Any?] in
      let link = self.controller.link.state
      let reading = self.controller.reading
      return [
        "screenTime": AuthorizationCenter.shared.authorizationStatus == .approved,
        "chosen": Shield.chosenCount,
        "link": link,
        "distanceCm": reading?.distanceCm,
        "blockCm": reading?.blockCm,
        "inRange": self.controller.inRange,
        "shieldOn": Shield.isOn,
        "pretendNear": self.controller.pretendNear,
      ]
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
      let picker = AppPicker(selection: Shield.selection) { selection in
        if let selection {
          Shield.selection = selection
          self.controller.evaluate()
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

    AsyncFunction("getDebugLog") { () -> String in
      DebugLog.read()
    }

    AsyncFunction("clearLog") {
      DebugLog.clear()
    }
  }
}
