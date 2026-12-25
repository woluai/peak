// swift-tools-version:5.9
import PackageDescription

let package = Package(
  name: "tauri-plugin-run-recorder",
  platforms: [.iOS(.v15)],
  products: [.library(name: "tauri-plugin-run-recorder", type: .static, targets: ["tauri-plugin-run-recorder"])],
  dependencies: [.package(name: "Tauri", path: "../.tauri/tauri-api")],
  targets: [.target(name: "tauri-plugin-run-recorder", dependencies: [.byName(name: "Tauri")], path: "Sources")]
)
