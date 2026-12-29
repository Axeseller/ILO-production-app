import ManagedSettings

/// What the block screen's buttons do.
class ShieldActionExtension: ShieldActionDelegate {
  override func handle(
    action: ShieldAction, for application: ApplicationToken, completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    completionHandler(respond(action) { $0.kind == .app && $0.decoded(ApplicationToken.self) == application })
  }

  override func handle(
    action: ShieldAction, for webDomain: WebDomainToken, completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    completionHandler(respond(action) { $0.kind == .web && $0.decoded(WebDomainToken.self) == webDomain })
  }

  override func handle(
    action: ShieldAction, for category: ActivityCategoryToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    completionHandler(respond(action) { $0.kind == .category && $0.decoded(ActivityCategoryToken.self) == category })
  }

  private func respond(_ action: ShieldAction, _ matches: (BlockItem) -> Bool) -> ShieldActionResponse {
    guard action == .primaryButtonPressed, let item = Enforcer.items.first(where: matches), Enforcer.openPass(item.id)
    else { return .close }
    // Draws the shield again; with the pass there is none, and the app shows.
    return .defer
  }
}
