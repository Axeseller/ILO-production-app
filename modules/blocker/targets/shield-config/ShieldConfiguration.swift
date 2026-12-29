import ManagedSettings
import ManagedSettingsUI
import UIKit

/// What the block screen says.
class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ShieldConfiguration {
    make(name: application.localizedDisplayName, ids: ids(app: application.token))
  }

  override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration {
    make(name: application.localizedDisplayName, ids: ids(app: application.token) + ids(category: category.token))
  }

  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
    make(name: webDomain.domain, ids: ids(web: webDomain.token))
  }

  override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration {
    make(name: webDomain.domain, ids: ids(web: webDomain.token) + ids(category: category.token))
  }

  private func ids(app: ApplicationToken?) -> [String] {
    Enforcer.items.filter { $0.kind == .app && $0.decoded(ApplicationToken.self) == app }.map(\.id)
  }
  private func ids(category: ActivityCategoryToken?) -> [String] {
    Enforcer.items.filter { $0.kind == .category && $0.decoded(ActivityCategoryToken.self) == category }.map(\.id)
  }
  private func ids(web: WebDomainToken?) -> [String] {
    Enforcer.items.filter { $0.kind == .web && $0.decoded(WebDomainToken.self) == web }.map(\.id)
  }

  private func make(name: String?, ids: [String]) -> ShieldConfiguration {
    let policy = Enforcer.policy()
    // The first that is closed is the one holding this shield up.
    let decision = ids.map(policy.decide).first { $0.verdict != .open }
      ?? Decision(verdict: .locked, reason: .schedule)
    let gated = decision.verdict == .gated
    let text = UIColor(red: 0.96, green: 0.94, blue: 0.92, alpha: 1)
    let dark = UIColor(red: 0.043, green: 0.043, blue: 0.047, alpha: 1)
    return ShieldConfiguration(
      backgroundBlurStyle: .systemUltraThinMaterialDark,
      backgroundColor: dark,
      title: .init(text: ShieldText.title(name ?? ShieldText.thisApp, gated: gated), color: text),
      subtitle: .init(text: ShieldText.body(decision), color: text.withAlphaComponent(0.7)),
      primaryButtonLabel: .init(text: gated ? ShieldText.open(decision.openMinutes ?? 15) : ShieldText.close, color: dark),
      primaryButtonBackgroundColor: text,
      secondaryButtonLabel: gated ? .init(text: ShieldText.close, color: text) : nil)
  }
}
