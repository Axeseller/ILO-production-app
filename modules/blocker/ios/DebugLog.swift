import Foundation
import os

/// A timestamped log kept in a file, so it survives restarts. The monitor extension appends to it too.
enum DebugLog {
  private static let maxBytes = 400_000
  private static let logger = Logger(subsystem: "com.projectnow.app", category: "blocker")

  private static var file: URL {
    let manager = FileManager.default
    let folder = manager.containerURL(forSecurityApplicationGroupIdentifier: Shared.group)
      ?? manager.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    try? manager.createDirectory(at: folder, withIntermediateDirectories: true)
    return folder.appendingPathComponent("blocker.log")
  }

  static func add(_ message: String) {
    logger.log("\(message, privacy: .public)")
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.dateFormat = "MM-dd HH:mm:ss.SSS"
    let line = Data("\(formatter.string(from: Date())) \(message)\n".utf8)
    let url = file
    if let handle = try? FileHandle(forWritingTo: url) {
      defer { try? handle.close() }
      let size = (try? handle.seekToEnd()) ?? 0
      try? handle.write(contentsOf: line)
      if size > maxBytes { trim(url) }
    } else {
      // Readable and writable with the screen locked, after the first unlock.
      try? line.write(to: url, options: .completeFileProtectionUntilFirstUserAuthentication)
    }
  }

  static func read() -> String { (try? String(contentsOf: file, encoding: .utf8)) ?? "" }

  static func clear() { try? FileManager.default.removeItem(at: file) }

  private static func trim(_ url: URL) {
    guard let data = try? Data(contentsOf: url) else { return }
    try? data.suffix(maxBytes / 2).write(to: url, options: .completeFileProtectionUntilFirstUserAuthentication)
  }
}
