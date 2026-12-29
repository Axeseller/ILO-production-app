import Foundation

/// The words on the block screen, as in the Android strings.xml.
enum ShieldText {
  private static var spanish: Bool {
    (Shared.defaults.string(forKey: "language") ?? Locale.preferredLanguages.first ?? "en").hasPrefix("es")
  }
  private static func pick(_ en: String, _ es: String) -> String { spanish ? es : en }

  static var thisApp: String { pick("This app", "Esta app") }
  static func title(_ name: String, gated: Bool) -> String {
    gated ? pick("Open \(name)?", "¿Abrir \(name)?") : pick("\(name) can wait.", "\(name) puede esperar.")
  }

  static func body(_ decision: Decision) -> String {
    switch (decision.verdict, decision.reason) {
    case (.gated, _):
      let left = decision.opensLeft ?? 0
      let minutes = decision.openMinutes ?? 15
      return pick(
        "Take a breath. Then decide.\n\(left) \(left == 1 ? "open" : "opens") left today. It closes again after \(minutes) minutes.",
        "Respira. Luego decide.\nTe \(left == 1 ? "queda \(left) apertura" : "quedan \(left) aperturas") hoy. Se cierra de nuevo en \(minutes) minutos.")
    case (_, .focus_device):
      return pick("You are near your Focus Device.\nStep away to use it again.", "Estás cerca de tu Focus Device.\nAléjate para volver a usarla.")
    case (_, .limit):
      return pick("You have used your opens for today.\nYou get new ones tomorrow.", "Ya usaste tus aperturas de hoy.\nMañana tienes más.")
    default:
      guard let ms = decision.nextChangeAtMs else {
        return pick("Your schedule is on.\nUntil you change the schedule.", "Tu horario está activo.\nHasta que cambies el horario.")
      }
      let date = Date(timeIntervalSince1970: Double(ms) / 1000)
      let formatter = DateFormatter()
      formatter.locale = Locale(identifier: spanish ? "es" : "en")
      formatter.setLocalizedDateFormatFromTemplate(Calendar.current.isDateInToday(date) ? "jm" : "EEEEjm")
      let time = formatter.string(from: date)
      return pick("Your schedule is on.\nUntil \(time).", "Tu horario está activo.\nHasta: \(time).")
    }
  }

  static func open(_ minutes: Int) -> String { pick("Open for \(minutes) minutes", "Abrir por \(minutes) minutos") }
  static var close: String { pick("Close", "Cerrar") }
}
