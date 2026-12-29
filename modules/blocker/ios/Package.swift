// swift-tools-version:5.9
// Only for unit tests of the pure Swift code: `npm run test:ios`. The app builds it through Blocker.podspec.
import PackageDescription

let package = Package(
  name: "BlockerCore",
  platforms: [.macOS(.v13)],
  targets: [
    .target(name: "BlockerCore", path: "Core"),
    .testTarget(name: "BlockerCoreTests", dependencies: ["BlockerCore"], path: "Tests"),
  ]
)
