// Peak — a recorded run: raw GPS in, distance, time, splits, climb and bests out. PURE.
//
// The phone hands over rows, oldest first: a fix once a second, and a mark each time recording
// starts or stops. ios/Sources/Meter.swift follows the same distance rules to speak each kilometre
// while the screen is off, so change the two together.

import type { CardioActivity, RunStats } from "../types";

/** [ms, lat, lon, accuracy m, altitude m, altitude accuracy m, speed m/s]; −1 for an unknown accuracy or speed. */
export type Fix = [t: number, lat: number, lon: number, acc: number, alt: number, altAcc: number, speed: number];
/** [ms, 1] when recording starts or resumes, [ms, 0] when it's paused. */
export type Mark = [t: number, on: 0 | 1];
export type Row = Fix | Mark;

/** One place on the route. `d` is metres so far and `s` seconds on the move so far. `cut` starts a new line, after a pause. */
export type TrackPoint = { t: number; lat: number; lon: number; alt: number | null; d: number; s: number; cut?: boolean };
export type Track = { points: TrackPoint[]; still: boolean /* waiting for you to move */ };

// What counts as a real reading.
const MAX_ACC = 30;                     // m: worse than this is a guess
const MAX_ALT_ACC = 12;
/** m/s nobody holds, so a faster step is the GPS jumping. */
export const TOP_SPEED: Partial<Record<CardioActivity, number>> = { run: 9, walk: 5, ride: 28 };
const JUMPS = 5;                        // this many rejected in a row and it was the old place that was wrong
const STILL = 0.5, MOVING = 0.8;        // m/s, apart so it doesn't flicker between the two
const LOOK_BACK = 8000;                 // ms, to tell standing from moving when the phone gives no speed
const STEP = 6;                         // m between the places distance is measured from
const DRIFT = 5;                        // m/s the smoothing lets you change by

const RAD = Math.PI / 180, EARTH = 6371008.8;
/** Metres between two places. Flat maths, good to a millimetre over the steps of a run. */
export function metres(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const x = (b.lon - a.lon) * RAD * Math.cos(((a.lat + b.lat) / 2) * RAD), y = (b.lat - a.lat) * RAD;
  return Math.hypot(x, y) * EARTH;
}

export function trackOf(rows: Row[], top: number): Track {
  const points: TrackPoint[] = [];
  let on = false, still = false, jumps = 0, slow = 0;
  let at: { t: number; lat: number; lon: number; v: number } | null = null; // the smoothed place, and how unsure it is (m²)
  let from = { lat: 0, lon: 0, d: 0 };                                      // where distance was last measured from
  let recent: { t: number; lat: number; lon: number }[] = [];
  for (const row of rows) {
    if (row.length === 2) { on = row[1] === 1; at = null; still = false; continue; }
    const [t, lat, lon, acc, alt, altAcc, speed] = row;
    if (!on || !(acc >= 0 && acc <= MAX_ACC) || (at && t <= at.t)) continue;
    const last = points[points.length - 1];
    const height = altAcc >= 0 && altAcc <= MAX_ALT_ACC ? alt : null;
    const restart = () => {
      at = { t, lat, lon, v: acc * acc };
      recent = [{ t, lat, lon }];
      jumps = slow = 0;
      from = { lat, lon, d: last?.d ?? 0 };
      points.push({ t, lat, lon, alt: height, d: last?.d ?? 0, s: last?.s ?? 0, cut: true });
    };
    if (!at) { restart(); continue; }
    const dt = (t - at.t) / 1000;
    if (metres(at, { lat, lon }) > top * dt + acc) { if (++jumps >= JUMPS) restart(); continue; }
    jumps = 0;
    const v: number = at.v + dt * DRIFT * DRIFT, k: number = v / (v + acc * acc);
    at = { t, lat: at.lat + k * (lat - at.lat), lon: at.lon + k * (lon - at.lon), v: v * (1 - k) };

    recent.push(at);
    while (recent.length > 2 && t - recent[1].t >= LOOK_BACK) recent.shift();
    const v0 = speed >= 0 ? speed : metres(recent[0], at) / Math.max(1, (t - recent[0].t) / 1000);
    slow = v0 < (still ? MOVING : STILL) ? slow + 1 : 0;
    still = still ? slow > 0 : slow >= 3;
    if (still) { points.push({ ...last, t, cut: undefined }); continue; } // standing: the place is held, so it can't wander off

    const step = metres(from, at);
    const d = Math.max(last.d, from.d + step);
    points.push({ t, lat: at.lat, lon: at.lon, alt: height ?? last.alt, d, s: last.s + dt });
    if (step >= STEP) from = { lat: at.lat, lon: at.lon, d };
  }
  return { points, still };
}

/** Seconds the recorder has been running: everything between starting and pausing. */
export function clockOf(rows: Row[], now: number): number {
  let ms = 0, since: number | null = null;
  for (const r of rows) {
    if (r.length !== 2) continue;
    if (r[1] && since == null) since = r[0];
    if (!r[1] && since != null) { ms += r[0] - since; since = null; }
  }
  return (ms + (since == null ? 0 : Math.max(0, now - since))) / 1000;
}
export const isPaused = (rows: Row[]): boolean => { for (let i = rows.length - 1; i >= 0; i--) if (rows[i].length === 2) return rows[i][1] === 0; return false; };

type By = "d" | "s" | "t";
/** The value of `want` where `by` reaches `x`, between the two points around it. `points` rise in both. */
export function valueAt(points: TrackPoint[], by: By, x: number, want: By | "alt" | "lat" | "lon"): number {
  let lo = 0, hi = points.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (points[mid][by] < x) lo = mid + 1; else hi = mid; }
  const b = points[lo], a = points[Math.max(0, lo - 1)];
  const w = b[by] > a[by] ? Math.max(0, Math.min(1, (x - a[by]) / (b[by] - a[by]))) : 1;
  const [p, q] = [a[want] ?? b[want] ?? 0, b[want] ?? a[want] ?? 0];
  return p + (q - p) * w;
}

/** Seconds per km over the last `span` seconds on the move. Null until there's enough to say. */
export function paceNow(points: TrackPoint[], span = 25): number | null {
  const last = points[points.length - 1];
  if (!last || last.s < 10) return null;
  const s0 = Math.max(0, last.s - span), km = (last.d - valueAt(points, "s", s0, "d")) / 1000;
  return km > 0.01 ? (last.s - s0) / km : null;
}

/** Seconds per km around `d`, over `half` metres each way: wide enough that the GPS doesn't wobble it. */
export function paceAround(points: TrackPoint[], d: number, half = 100): number {
  const a = Math.max(0, d - half), b = Math.min(points[points.length - 1].d, d + half);
  return ((valueAt(points, "d", b, "s") - valueAt(points, "d", a, "s")) / (b - a)) * 1000;
}

export type Split = { m: number /* its length */; sec: number; climb: number | null };
/** Each kilometre or mile, and what was left over at the end. */
export function splitsOf(points: TrackPoint[], unit: number): Split[] {
  const last = points[points.length - 1];
  if (!last) return [];
  const out: Split[] = [], high = heights(points);
  const alt = (d: number) => valueAt(high as TrackPoint[], "d", d, "alt");
  for (let d = 0; d < last.d - 1; d += unit) {
    const end = Math.min(d + unit, last.d);
    const [a, b] = [d, end].map((x) => valueAt(points, "d", x, "s"));
    out.push({ m: end - d, sec: (end === last.d ? last.s : b) - (d ? a : 0), climb: high.length > 1 ? alt(end) - alt(d) : null });
  }
  return out;
}

const SMOOTH = 60, RISE = 3; // m of route each height is averaged over, and the least rise that counts
/** Heights along the route, averaged so a hill shows and the noise doesn't. */
export function heights(points: TrackPoint[]): { d: number; alt: number }[] {
  const known = points.filter((p): p is TrackPoint & { alt: number } => p.alt != null);
  let lo = 0, hi = 0, sum = 0;
  return known.map((p) => {
    while (hi < known.length && known[hi].d <= p.d + SMOOTH / 2) sum += known[hi++].alt;
    while (known[lo].d < p.d - SMOOTH / 2) sum -= known[lo++].alt;
    return { d: p.d, alt: sum / (hi - lo) };
  });
}
export function climbOf(points: TrackPoint[]): { up: number; down: number } | null {
  const h = heights(points);
  if (h.length < 2) return null;
  // From each low to the next high and back, once the turn is more than noise.
  let up = 0, down = 0, low = h[0].alt, high = low, way = 0;
  const top = () => { up += high - low; low = high; }, bottom = () => { down += high - low; high = low; };
  for (const { alt } of h) {
    if (way >= 0 && alt > high) high = alt;
    if (way <= 0 && alt < low) low = alt;
    if (way >= 0 && high - alt > RISE) { if (way) top(); way = -1; low = alt; }
    else if (way <= 0 && alt - low > RISE) { if (way) bottom(); way = 1; high = alt; }
  }
  if (way > 0) top(); else if (way < 0) bottom();
  return { up, down };
}

/** The distances a best time is kept for, in metres. */
export const DISTANCES: { m: number; name: string }[] = [
  { m: 400, name: "400\u00a0m" }, { m: 1000, name: "1\u00a0km" }, { m: 1609.344, name: "1\u00a0mile" }, { m: 5000, name: "5\u00a0km" },
  { m: 10000, name: "10\u00a0km" }, { m: 21097.5, name: "Half marathon" }, { m: 42195, name: "Marathon" },
];
/** The quickest stretch of each distance, by the clock on the wall: stopping doesn't stop it. */
export function bestsOf(points: TrackPoint[]): RunStats["bests"] {
  const total = points[points.length - 1]?.d ?? 0;
  return DISTANCES.filter((x) => x.m <= total).map(({ m }) => {
    let best = Infinity, j = 0;
    for (const p of points) {                      // ending at each point, from where `m` earlier was
      if (p.d < m) continue;
      while (j + 1 < points.length && points[j + 1].d <= p.d - m) j++;
      const a = points[j], b = points[j + 1] ?? a, w = b.d > a.d ? (p.d - m - a.d) / (b.d - a.d) : 0;
      best = Math.min(best, (p.t - a.t - (b.t - a.t) * w) / 1000);
    }
    return { m, sec: Math.round(best * 10) / 10 };
  });
}

/** What a plan asks for: "8 km easy" is a distance, "40 min" a time. Repeats aren't one goal. */
export function goalIn(text: string): { m?: number; sec?: number } {
  if (/\d\s*[×x]\s*\d/i.test(text)) return {};
  const far = /(\d+(?:[.,]\d+)?)\s*(km|k|mi|miles?)\b/i.exec(text), long = /(\d+)\s*min/i.exec(text);
  if (far) return { m: Number(far[1].replace(",", ".")) * (/^k/i.test(far[2]) ? 1000 : 1609.344) };
  return long ? { sec: Number(long[1]) * 60 } : {};
}

/** What's kept on the workout itself. `sec` is the time shown for it. */
export function statsOf(points: TrackPoint[], sec: number): RunStats {
  const [first, last] = [points[0], points[points.length - 1]];
  const climb = climbOf(points);
  return {
    elapsedSec: Math.max(Math.round(sec), Math.round((last.t - first.t) / 1000)),
    ...(climb ? { upM: Math.round(climb.up), downM: Math.round(climb.down) } : {}),
    bests: bestsOf(points),
  };
}

// ── Keeping it ───────────────────────────────────────────────────────────────
// Steps between points, five bits to a character as Google's polylines do: about 30 KB for an hour.
function put(n: number): string {
  let v = n < 0 ? ~(n << 1) : n << 1, out = "";
  while (v >= 32) { out += String.fromCharCode((32 | (v & 31)) + 63); v >>>= 5; }
  return out + String.fromCharCode(v + 63);
}
const DEEP = -10000; // stands in for a height that isn't known
export function encodeTrack(points: TrackPoint[]): string {
  let was = [0, 0, 0, 0, 0, 0];
  const t0 = points[0]?.t ?? 0;
  return [String(t0), ...points.map((p) => {
    const now = [(p.t - t0) / 100, p.lat * 1e6, p.lon * 1e6, (p.alt ?? DEEP) * 10, p.d * 10, p.s * 10].map(Math.round);
    const row = now.map((n, i) => put(n - was[i])).join("") + (p.cut ? "!" : "");
    was = now;
    return row;
  })].join(" ");
}
export function decodeTrack(text: string): TrackPoint[] {
  const [head, ...rows] = text.split(" ");
  const t0 = Number(head), was = [0, 0, 0, 0, 0, 0];
  return rows.map((row) => {
    let v = 0, shift = 0, i = 0;
    for (const c of row) {
      if (c === "!") break;
      const b = c.charCodeAt(0) - 63;
      v |= (b & 31) << shift; shift += 5;
      if (b < 32) { was[i++] += v & 1 ? ~(v >>> 1) : v >>> 1; v = shift = 0; }
    }
    const [t, lat, lon, alt, d, s] = was;
    return { t: t0 + t * 100, lat: lat / 1e6, lon: lon / 1e6, alt: alt === DEEP * 10 ? null : alt / 10, d: d / 10, s: s / 10, ...(row.endsWith("!") ? { cut: true } : {}) };
  });
}

/** The route with the points that change nothing dropped: within `tol` metres of the full one. */
export function thin<P extends { lat: number; lon: number; cut?: boolean }>(points: P[], tol: number): P[] {
  const keep = new Uint8Array(points.length);
  const lines = linesOf(points.map((p, i) => ({ ...p, i })));
  for (const line of lines) {
    const k = Math.cos(line[0].lat * RAD), stack: [number, number][] = [[0, line.length - 1]];
    keep[line[0].i] = keep[line[line.length - 1].i] = 1;
    while (stack.length) {
      const [a, b] = stack.pop()!;
      const [p, q] = [line[a], line[b]], dx = (q.lon - p.lon) * k, dy = q.lat - p.lat, len = dx * dx + dy * dy;
      let far = tol / (RAD * EARTH), at = -1;
      for (let i = a + 1; i < b; i++) {
        const x = (line[i].lon - p.lon) * k, y = line[i].lat - p.lat;
        const w = len ? Math.max(0, Math.min(1, (x * dx + y * dy) / len)) : 0;
        const off = Math.hypot(x - w * dx, y - w * dy);
        if (off > far) { far = off; at = i; }
      }
      if (at > 0) { keep[line[at].i] = 1; stack.push([a, at], [at, b]); }
    }
  }
  return points.filter((_, i) => keep[i]);
}
/** The route as separate lines, broken where recording was paused. */
export function linesOf<P extends { cut?: boolean }>(points: P[]): P[][] {
  const out: P[][] = [];
  for (const p of points) if (p.cut || !out.length) out.push([p]); else out[out.length - 1].push(p);
  return out;
}
