import AVFoundation
import CoreLocation
import SwiftRs
import Tauri
import UIKit
import WebKit

struct StartArgs: Decodable {
  let top: Double        // m/s that can't be real for this activity
  let unit: Double       // metres in a kilometre or a mile
  let word: String       // "kilometre"
  let voice: Bool
  let autoPause: Bool    // the spoken time leaves out standing still
}
struct PollArgs: Decodable { let from: Int }
struct SayArgs: Decodable { let text: String }
struct ShareArgs: Decodable { let name: String; let text: String }

/// Records where the phone goes, in a file it adds to as it goes: the page sleeps when the screen is off,
/// and nothing is lost if the app is closed. The page asks for the rows it hasn't seen (`poll`).
/// Everything here runs on the main queue.
class RunRecorder: Plugin, CLLocationManagerDelegate, AVSpeechSynthesizerDelegate {
  private lazy var gps: CLLocationManager = {
    let m = CLLocationManager()
    m.delegate = self
    m.desiredAccuracy = kCLLocationAccuracyBest
    m.distanceFilter = kCLDistanceFilterNone
    m.activityType = .fitness
    m.pausesLocationUpdatesAutomatically = false
    return m
  }()
  private var session: AnyObject?        // a CLBackgroundActivitySession; Tauri builds plugins for an older iOS than Peak needs
  private var rows: [[Double]] = []
  private var args: StartArgs?
  private var recording = false          // between start or resume, and pause
  private var watching = false           // the run screen is open, before the start
  private var latest: CLLocation?
  private var meter = Meter(top: 9)
  private var spoken = 0                 // whole kilometres said so far
  private var spokenAt = 0.0             // and the time it was
  private var file: FileHandle?
  private lazy var voice: AVSpeechSynthesizer = { let v = AVSpeechSynthesizer(); v.delegate = self; return v }()

  private static let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
  private let log = folder.appendingPathComponent("run.jsonl")
  private let setup = folder.appendingPathComponent("run-setup.json")

  /// Closed in the middle of a run: carry on from the file.
  @objc public override func load(webview: WKWebView) {
    // Not about runs, but this is Peak's only native iOS code: iOS 26+ draws a line under the status bar.
    if #available(iOS 26.0, *) { webview.scrollView.topEdgeEffect.isHidden = true }
    followKeyboard(webview)
    DispatchQueue.main.async { self.restore() }
  }

  /// iOS makes room for the keyboard by pushing the whole page up, title and all. Instead the page is told how
  /// much is covered as the keyboard starts to move, and gets that much shorter (main.tsx).
  private func followKeyboard(_ webview: WKWebView) {
    let center = NotificationCenter.default
    for name in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillHideNotification, UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification] {
      center.removeObserver(webview, name: name, object: nil)
    }
    let tell = { [weak webview] (covered: CGFloat) in
      webview?.evaluateJavaScript("window.dispatchEvent(new CustomEvent('keyboard', { detail: \(Double(covered)) }))", completionHandler: nil)
    }
    center.addObserver(forName: UIResponder.keyboardWillShowNotification, object: nil, queue: .main) { [weak webview] note in
      guard let webview, let end = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
      tell(max(0, webview.bounds.maxY - webview.convert(end, from: nil).minY))
    }
    center.addObserver(forName: UIResponder.keyboardWillHideNotification, object: nil, queue: .main) { _ in tell(0) }
  }

  private func restore() {
    guard rows.isEmpty, let text = try? String(contentsOf: log, encoding: .utf8) else { return }
    let decoder = JSONDecoder()
    rows = text.split(separator: "\n").compactMap { try? decoder.decode([Double].self, from: Data($0.utf8)) }
    if let data = try? Data(contentsOf: setup), let raw = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
      args = StartArgs(top: raw["top"] as? Double ?? 9, unit: raw["unit"] as? Double ?? 1000, word: raw["word"] as? String ?? "kilometre", voice: raw["voice"] as? Bool ?? false, autoPause: raw["autoPause"] as? Bool ?? true)
    }
    meter = Meter(top: args?.top ?? 9)
    for row in rows { meter.add(row) }
    spoken = Int(meter.d / (args?.unit ?? 1000))
    if rows.last(where: { $0.count == 2 })?[1] == 1 { recording = true; run() }
  }

  // MARK: The GPS

  private func run() {
    guard gps.authorizationStatus == .authorizedWhenInUse || gps.authorizationStatus == .authorizedAlways else { return }
    // Only a run being recorded goes on with the screen off. The session has to begin while the app is open.
    gps.allowsBackgroundLocationUpdates = recording
    gps.showsBackgroundLocationIndicator = recording
    if recording, session == nil, #available(iOS 17.0, *) { session = CLBackgroundActivitySession() }
    gps.startUpdatingLocation()
  }

  private func halt() {
    gps.stopUpdatingLocation()
    gps.allowsBackgroundLocationUpdates = false
    if #available(iOS 17.0, *) { (session as? CLBackgroundActivitySession)?.invalidate() } // else iOS keeps showing the arrow
    session = nil
    latest = nil
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard let last = locations.last else { return }
    latest = last
    guard recording, let since = rows.last(where: { $0.count == 2 })?[0] else { return }
    let new = locations.map { x in
      [(x.timestamp.timeIntervalSince1970 * 1000).rounded(), x.coordinate.latitude, x.coordinate.longitude, x.horizontalAccuracy, (x.altitude * 10).rounded() / 10, x.verticalAccuracy, x.speedAccuracy >= 0 && x.speed >= 0 ? x.speed : -1]
    }.filter { $0[0] >= since }          // the first can be from before the start
    add(new)
    speak()
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    // A tunnel, or no sky yet: it keeps trying. Being refused arrives below.
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    if watching || recording { run() }
  }

  private func add(_ new: [[Double]]) {
    if new.isEmpty { return }
    rows += new
    for row in new { meter.add(row) }
    let lines = new.compactMap { row in (try? JSONEncoder().encode(row)).flatMap { String(data: $0, encoding: .utf8) } }
    if file == nil {
      try? FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
      if !FileManager.default.fileExists(atPath: log.path) {
        // Readable while the phone is locked, which is when most of it is written.
        FileManager.default.createFile(atPath: log.path, contents: nil, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
      }
      file = try? FileHandle(forWritingTo: log)
      _ = try? file?.seekToEnd()
    }
    try? file?.write(contentsOf: Data((lines.joined(separator: "\n") + "\n").utf8))
  }

  private func mark(_ on: Bool) { add([[(Date().timeIntervalSince1970 * 1000).rounded(), on ? 1 : 0]]) }

  // MARK: The voice

  /// "3 kilometres. 16 minutes 20 seconds. Last kilometre, 5 minutes 21 seconds."
  private func speak() {
    guard let args, args.voice else { return }
    let n = Int(meter.d / args.unit)
    guard n > spoken else { return }
    let now = args.autoPause ? meter.s : clock()
    var text = "\(n) \(args.word)\(n == 1 ? "" : "s"). \(Self.words(now))."
    if n > 1, n == spoken + 1, spokenAt > 0 { text += " Last \(args.word), \(Self.words(now - spokenAt))." }
    spoken = n
    spokenAt = now
    say(text)
  }

  private func clock() -> Double {
    var ms = 0.0, since: Double?
    for row in rows where row.count == 2 {
      if row[1] == 1 { since = since ?? row[0] } else if let from = since { ms += row[0] - from; since = nil }
    }
    return (ms + (since.map { Date().timeIntervalSince1970 * 1000 - $0 } ?? 0)) / 1000
  }

  private static func words(_ sec: Double) -> String {
    let n = Int(sec.rounded()), parts = [(n / 3600, "hour"), (n / 60 % 60, "minute"), (n % 60, "second")]
    return parts.filter { $0.0 > 0 }.map { "\($0.0) \($0.1)\($0.0 == 1 ? "" : "s")" }.joined(separator: " ")
  }

  private func say(_ text: String) {
    let audio = AVAudioSession.sharedInstance()
    try? audio.setCategory(.playback, mode: .voicePrompt, options: [.duckOthers, .interruptSpokenAudioAndMixWithOthers])
    try? audio.setActive(true)
    let line = AVSpeechUtterance(string: text)
    line.voice = AVSpeechSynthesisVoice(language: AVSpeechSynthesisVoice.currentLanguageCode().hasPrefix("en") ? AVSpeechSynthesisVoice.currentLanguageCode() : "en-US")
    voice.speak(line)
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
    // Music comes back up.
    if !synthesizer.isSpeaking { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
  }

  // MARK: What the page asks for

  @objc public func watch(_ invoke: Invoke) {
    DispatchQueue.main.async {
      self.watching = true
      if self.gps.authorizationStatus == .notDetermined { self.gps.requestWhenInUseAuthorization() } else { self.run() }
      invoke.resolve()
    }
  }

  @objc public func unwatch(_ invoke: Invoke) {
    DispatchQueue.main.async {
      self.watching = false
      if !self.recording { self.halt() }
      invoke.resolve()
    }
  }

  @objc public func start(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(StartArgs.self), raw = Data(invoke.getRawArgs().utf8)
    DispatchQueue.main.async {
      self.wipe()
      try? FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
      try? raw.write(to: self.setup)
      self.args = args
      self.meter = Meter(top: args.top)
      self.recording = true
      self.mark(true)
      self.run()
      invoke.resolve()
    }
  }

  @objc public func pause(_ invoke: Invoke) {
    DispatchQueue.main.async {
      if self.recording { self.mark(false) }
      self.recording = false
      self.halt()
      invoke.resolve()
    }
  }

  @objc public func resume(_ invoke: Invoke) {
    DispatchQueue.main.async {
      if !self.recording, !self.rows.isEmpty { self.recording = true; self.mark(true); self.run() }
      invoke.resolve()
    }
  }

  /// Once the run is kept, or thrown away.
  @objc public func clear(_ invoke: Invoke) {
    DispatchQueue.main.async {
      self.recording = false
      self.halt()
      self.wipe()
      invoke.resolve()
    }
  }

  private func wipe() {
    try? file?.close()
    file = nil
    try? FileManager.default.removeItem(at: log)
    try? FileManager.default.removeItem(at: setup)
    rows = []
    spoken = 0
    spokenAt = 0
  }

  @objc public func poll(_ invoke: Invoke) throws {
    let from = try invoke.parseArgs(PollArgs.self).from
    DispatchQueue.main.async {
      self.restore()
      let ask: String
      switch self.gps.authorizationStatus {
      case .notDetermined: ask = "ask"
      case .denied, .restricted: ask = "denied"
      default: ask = self.gps.accuracyAuthorization == .reducedAccuracy ? "rough" : "ok"
      }
      let new = from <= self.rows.count ? Array(self.rows[max(0, from)...]) : self.rows
      var out: JsonObject = ["access": ask, "total": self.rows.count, "rows": new]
      if let x = self.latest { out["here"] = [x.coordinate.latitude, x.coordinate.longitude, x.horizontalAccuracy, -x.timestamp.timeIntervalSinceNow] }
      invoke.resolve(out)
    }
  }

  @objc public func say(_ invoke: Invoke) throws {
    let text = try invoke.parseArgs(SayArgs.self).text
    DispatchQueue.main.async { self.say(text); invoke.resolve() }
  }

  /// The share sheet, with one file in it. The page can't open it or download from here.
  @objc public func share(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(ShareArgs.self)
    let url = FileManager.default.temporaryDirectory.appendingPathComponent(URL(fileURLWithPath: args.name).lastPathComponent)
    try args.text.write(to: url, atomically: true, encoding: .utf8)
    DispatchQueue.main.async {
      guard let top = self.manager.viewController else { return invoke.reject("No window to show it in") }
      let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
      sheet.popoverPresentationController?.sourceView = top.view
      sheet.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 40, width: 0, height: 0)
      sheet.completionWithItemsHandler = { _, done, _, _ in
        try? FileManager.default.removeItem(at: url)
        invoke.resolve(["done": done])
      }
      top.present(sheet, animated: true)
    }
  }

  /// Peak's page in the phone's settings, to allow location there.
  @objc public func settings(_ invoke: Invoke) {
    DispatchQueue.main.async {
      if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
      invoke.resolve()
    }
  }
}

@_cdecl("init_plugin_run_recorder")
func initPlugin() -> Plugin { RunRecorder() }
