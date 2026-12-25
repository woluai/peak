import Foundation

/// How far a run has gone, kept up natively so each kilometre can be spoken while the screen is off
/// and the app's own page is asleep. The same rules as trackOf in src/engine/run.ts: change both.
struct Meter {
  let top: Double
  private(set) var d = 0.0, s = 0.0
  private var on = false, still = false, jumps = 0, slow = 0
  private var at: (t: Double, lat: Double, lon: Double, v: Double)?
  private var from = (lat: 0.0, lon: 0.0, d: 0.0)
  private var recent: [(t: Double, lat: Double, lon: Double)] = []

  init(top: Double) { self.top = top }

  static func metres(_ a: (Double, Double), _ b: (Double, Double)) -> Double {
    let rad = Double.pi / 180
    let x = (b.1 - a.1) * rad * cos((a.0 + b.0) / 2 * rad), y = (b.0 - a.0) * rad
    return (x * x + y * y).squareRoot() * 6371008.8
  }

  /// A row as the file holds it: a fix, or a mark that recording started or paused.
  mutating func add(_ row: [Double]) {
    if row.count == 2 { on = row[1] == 1; at = nil; still = false; return }
    guard row.count == 7, on, row[3] >= 0, row[3] <= 30 else { return }
    let (t, lat, lon, acc, speed) = (row[0], row[1], row[2], row[3], row[6])
    guard let was = at else { restart(t, lat, lon, acc); return }
    if t <= was.t { return }
    let dt = (t - was.t) / 1000
    if Meter.metres((was.lat, was.lon), (lat, lon)) > top * dt + acc {
      jumps += 1
      if jumps >= 5 { restart(t, lat, lon, acc) }
      return
    }
    jumps = 0
    let v = was.v + dt * 25, k = v / (v + acc * acc)
    let now = (t: t, lat: was.lat + k * (lat - was.lat), lon: was.lon + k * (lon - was.lon), v: v * (1 - k))
    at = now
    recent.append((t, now.lat, now.lon))
    while recent.count > 2, t - recent[1].t >= 8000 { recent.removeFirst() }
    let pace = speed >= 0 ? speed : Meter.metres((recent[0].lat, recent[0].lon), (now.lat, now.lon)) / max(1, (t - recent[0].t) / 1000)
    slow = pace < (still ? 0.8 : 0.5) ? slow + 1 : 0
    still = still ? slow > 0 : slow >= 3
    if still { return }
    let step = Meter.metres((from.lat, from.lon), (now.lat, now.lon))
    d = max(d, from.d + step)
    s += dt
    if step >= 6 { from = (now.lat, now.lon, d) }
  }

  private mutating func restart(_ t: Double, _ lat: Double, _ lon: Double, _ acc: Double) {
    at = (t, lat, lon, acc * acc)
    recent = [(t, lat, lon)]
    jumps = 0; slow = 0
    from = (lat, lon, d)
  }
}
