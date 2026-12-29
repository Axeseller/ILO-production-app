import ExpoModulesCore
import FamilyControls
import ManagedSettings
import SwiftUI

/// An app's name or icon, which only Apple's own view can draw.
final class TokenView: ExpoView {
  private let host = UIHostingController(rootView: AnyView(EmptyView()))
  private var item = ""
  private var iconOnly = false
  var wantsIcon = false { didSet { if wantsIcon != oldValue, !item.isEmpty { show(item: item, iconOnly: wantsIcon) } } }

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    host.view.backgroundColor = .clear
    host.overrideUserInterfaceStyle = .dark
    addSubview(host.view)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    host.view.frame = bounds
  }

  func show(item: String, iconOnly: Bool) {
    self.item = item
    self.iconOnly = iconOnly
    let found = Enforcer.items.first { $0.id == item }
    host.rootView = AnyView(TokenLabel(item: found, iconOnly: iconOnly))
  }
}

private struct TokenLabel: View {
  let item: BlockItem?
  let iconOnly: Bool

  var body: some View {
    Group {
      if let token = item?.decoded(ApplicationToken.self), item?.kind == .app {
        styled(Label(token))
      } else if let token = item?.decoded(ActivityCategoryToken.self), item?.kind == .category {
        styled(Label(token))
      } else if let token = item?.decoded(WebDomainToken.self), item?.kind == .web {
        styled(Label(token))
      } else if iconOnly {
        Image(systemName: "globe").font(.title2)
      } else {
        Text(item?.domain ?? "")
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: iconOnly ? .center : .leading)
    .foregroundColor(Color(red: 0.96, green: 0.94, blue: 0.92))
  }

  @ViewBuilder private func styled<L: View>(_ label: L) -> some View {
    if iconOnly {
      label.labelStyle(.iconOnly).scaleEffect(1.4)
    } else {
      label.labelStyle(.titleOnly).lineLimit(1)
    }
  }
}
