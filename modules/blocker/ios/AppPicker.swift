import FamilyControls
import SwiftUI

/// Apple's app picker with Cancel and Done.
struct AppPicker: View {
  @State var selection: FamilyActivitySelection
  let done: (FamilyActivitySelection?) -> Void

  var body: some View {
    NavigationView {
      FamilyActivityPicker(selection: $selection)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) {
            Button(action: { done(nil) }) { Image(systemName: "xmark") }
          }
          ToolbarItem(placement: .confirmationAction) {
            Button(action: { done(selection) }) { Image(systemName: "checkmark") }
          }
        }
    }
    .preferredColorScheme(.dark)
  }
}
