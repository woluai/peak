// swift-tools-version:5.9
import PackageDescription

let package = Package(
  name: "tauri-plugin-wolu-account",
  platforms: [.iOS(.v15)],
  products: [.library(name: "tauri-plugin-wolu-account", type: .static, targets: ["tauri-plugin-wolu-account"])],
  dependencies: [.package(name: "Tauri", path: "../.tauri/tauri-api")],
  targets: [.target(name: "tauri-plugin-wolu-account", dependencies: [.byName(name: "Tauri")], path: "Sources")]
)
