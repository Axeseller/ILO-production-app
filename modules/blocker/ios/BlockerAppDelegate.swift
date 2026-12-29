import ExpoModulesCore
import UIKit

/// Starts the Bluetooth client at every launch, so iOS can restore its state.
public class BlockerAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let background = application.applicationState == .background
    DebugLog.add("App launched\(background ? " in the background" : "")")
    ProximityController.shared.launch()
    return true
  }

  public func applicationWillTerminate(_ application: UIApplication) {
    DebugLog.add("App is being terminated")
  }
}
