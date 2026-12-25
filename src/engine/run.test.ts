import { loggedEvidence } from "./evidence";
import type { Session } from "../types";
import { describe, expect, test } from "bun:test";
import { bestsOf, climbOf, clockOf, decodeTrack, encodeTrack, metres, paceNow, splitsOf, thin, trackOf, type Fix, type Row } from "./run";

// A seeded run on a real-sized loop, with the two kinds of error a phone makes: jitter and slow drift.
function rng(seed: number) {
  let a = seed;
  const next = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 2 ** 32; };
  return () => Math.sqrt(-2 * Math.log(next() + 1e-12)) * Math.cos(2 * Math.PI * next());
}
const LAT = 51.5, LON = -0.12, M = 1 / 111_195;
const T0 = Date.UTC(2026, 11, 20, 8);
/** Where `d` metres along the blocks is: 150 m east, north, east, south, and so on. */
const block = (d: number): [x: number, y: number] => {
  const n = Math.floor(d / 150), r = d % 150, k = n % 4, x = Math.ceil(n / 2) * 150, y = k === 2 || k === 3 ? 150 : 0;
  return k === 0 || k === 2 ? [x + r, y] : [x, k === 1 ? r : 150 - r];
};
/** `m` metres of it at `v` m/s, seen every second. */
function runner({ m, v = 3, jitter = 0, drift = 0, speed = true, seed = 7, stop }: { m: number; v?: number; jitter?: number; drift?: number; speed?: boolean; seed?: number; stop?: { at: number; sec: number } }): Row[] {
  const g = rng(seed), rows: Row[] = [[T0, 1]];
  let d = 0, ex = 0, ey = 0, waited = 0;
  for (let t = 0; d <= m; t++) {
    ex = ex * 0.98 + g() * drift * 0.2; ey = ey * 0.98 + g() * drift * 0.2;
    const standing = !!stop && d >= stop.at && waited < stop.sec, [x, y] = block(d);
    const px = x + ex + g() * jitter, py = y + ey + g() * jitter;
    rows.push([T0 + 1000 + t * 1000, LAT + py * M, LON + (px * M) / Math.cos(LAT * Math.PI / 180), Math.max(4, jitter * 1.5, drift * 1.5), 20, 4, speed ? (standing ? 0 : v) : -1]);
    if (standing) waited++; else d += v;
  }
  return rows;
}
const total = (rows: Row[], top = 9) => trackOf(rows, top).points.at(-1)!;

describe("distance", () => {
  test("within 2% with a corner every 150 m, and 4% on a jittery signal", () => {
    expect(Math.abs(total(runner({ m: 5000 })).d / 5000 - 1)).toBeLessThan(0.02);
    for (const seed of [1, 2, 3, 4, 5]) {
      expect(Math.abs(total(runner({ m: 5000, drift: 5, jitter: 0.3, seed })).d / 5000 - 1)).toBeLessThan(0.02);
      expect(Math.abs(total(runner({ m: 5000, jitter: 2, seed })).d / 5000 - 1)).toBeLessThan(0.04);
    }
  });
  test("standing still adds nothing, with or without the phone's own speed", () => {
    for (const speed of [true, false]) {
      const rows = runner({ m: 1000, jitter: 1, speed, stop: { at: 500, sec: 120 } }), end = total(rows);
      expect(Math.abs(end.d / 1000 - 1)).toBeLessThan(0.04);
      expect(Math.abs(end.s - 1000 / 3)).toBeLessThan(speed ? 8 : 25);
      expect((end.t - T0) / 1000).toBeGreaterThan(450);
    }
  });
  test("a jump, a bad reading and a repeat are left out; a wrong first place is let go", () => {
    const rows = runner({ m: 1000 }), clean = total(rows).d;
    const far = (i: number, by: number, acc = 5) => { const r = [...rows[i]] as Fix; r[1] += by * M; r[3] = acc; return r; };
    expect(Math.abs(total(rows.map((r, i) => (i === 100 ? far(i, 300) : r))).d - clean)).toBeLessThan(5);
    expect(Math.abs(total(rows.map((r, i) => (i % 50 === 10 ? far(i, 80, 65) : r))).d - clean)).toBeLessThan(8);
    expect(total(rows.flatMap((r) => (r.length === 7 ? [r, r] : [r]))).d).toBe(clean);
    expect(Math.abs(total(rows.map((r, i) => (i === 1 ? far(i, 900) : r))).d - clean)).toBeLessThan(25);
  });
  test("a tunnel is crossed in a straight line, and a pause isn't", () => {
    const rows = runner({ m: 140 * 1 }); // one straight leg
    const gap = rows.filter((_, i) => i < 10 || i > 35);
    expect(Math.abs(total(gap).d - total(rows).d)).toBeLessThan(6);
    const a = rows.slice(0, 10), b = rows.slice(36);
    const paused: Row[] = [...a, [a.at(-1)![0] + 1, 0], [b[0][0] - 1, 1], ...b];
    expect(total(paused).d).toBeLessThan(total(rows).d - 60);
    expect(trackOf(paused, 9).points.filter((p) => p.cut).length).toBe(2);
    expect(clockOf(paused, b.at(-1)![0])).toBeCloseTo((b.at(-1)![0] - T0) / 1000 - (b[0][0] - a.at(-1)![0] - 2) / 1000, 1);
  });
});

describe("what's made of it", () => {
  const { points } = trackOf(runner({ m: 5300 }), 9), end = points.at(-1)!;
  test("splits add up to the run, and each kilometre takes its time", () => {
    const s = splitsOf(points, 1000);
    expect(s.length).toBe(6);
    expect(s.reduce((n, x) => n + x.sec, 0)).toBeCloseTo(end.s, 3);
    expect(s.reduce((n, x) => n + x.m, 0)).toBeCloseTo(end.d, 3);
    for (const x of s.slice(0, 5)) expect(Math.abs(x.sec - 333.3)).toBeLessThan(7);
    expect(Math.abs(paceNow(points)! - 333.3)).toBeLessThan(10);
  });
  test("bests come from the quickest stretch, and a stop counts against one", () => {
    const quick = runner({ m: 1000, v: 4 }), slow = runner({ m: 1000, v: 2.5 });
    const shift = (rows: Row[], ms: number) => rows.filter((r) => r.length === 7).map((r) => [r[0] + ms, ...r.slice(1)] as Fix);
    // Same ground twice: 1000 m of blocks ends near where it began, so the join is short.
    const both = trackOf([...slow, ...shift(quick, slow.at(-1)![0] - T0)], 9).points;
    const best = bestsOf(both).find((b) => b.m === 400)!;
    expect(Math.abs(best.sec - 100)).toBeLessThan(5);
    const stopped = trackOf(runner({ m: 1050, stop: { at: 500, sec: 60 } }), 9).points;
    expect(bestsOf(stopped).find((b) => b.m === 1000)!.sec).toBeGreaterThan(385);
    expect(bestsOf(points).map((b) => b.m)).toEqual([400, 1000, 1609.344, 5000]);
  });
  test("a hill is climbed once, and flat noise isn't a climb", () => {
    const g = rng(3);
    const on = (alt: (d: number) => number) => points.map((p) => ({ ...p, alt: alt(p.d) + g() }));
    const hill = climbOf(on((d) => (d < 2500 ? d / 50 : (5000 - d) / 50)))!;
    expect(Math.abs(hill.up - 50)).toBeLessThan(5);
    expect(climbOf(on(() => 20))!.up).toBeLessThan(1);
    expect(climbOf(points.map((p) => ({ ...p, alt: null })))).toBeNull();
  });
  test("kept and read back the same, small, and thinned without moving", () => {
    const text = encodeTrack(points), back = decodeTrack(text);
    expect(back.length).toBe(points.length);
    expect(Math.max(...back.map((p, i) => metres(p, points[i])))).toBeLessThan(0.2);
    expect(Math.abs(back.at(-1)!.d - end.d)).toBeLessThan(0.1);
    expect(back[0].cut).toBe(true);
    expect(text.length / points.length).toBeLessThan(12);
    expect(thin(points, 5).length).toBeLessThan(points.length / 8);
    expect(decodeTrack(encodeTrack([]))).toEqual([]);
  });
});

test("climb counts every hill whole and no noise", () => {
  // Three hills of 20 m, 1 km each, with a metre of flutter.
  const pts = Array.from({ length: 3001 }, (_, d) => ({ t: d * 300, lat: 0, lon: 0, d, s: d * 0.3, alt: 30 - 10 * Math.cos((d / 1000) * 2 * Math.PI) + Math.sin(d * 1.7) }));
  const { up, down } = climbOf(pts)!;
  expect(Math.abs(up - 60)).toBeLessThan(2);
  expect(Math.abs(down - 60)).toBeLessThan(2);
  expect(climbOf(pts.map((p) => ({ ...p, alt: 30 + Math.sin(p.d * 1.7) })))).toEqual({ up: 0, down: 0 });
  const flat = splitsOf(pts, 500).map((x) => Math.round(x.climb!));
  expect(flat).toEqual([20, -20, 20, -20, 20, -20]);
});

test("a drive recorded as a run proves nothing", () => {
  const at = "2026-12-20T10:00:00.000Z";
  const ran = (min: number) => loggedEvidence([{ id: "s", createdAt: at, activity: "run", title: "Run", entries: [], cardio: [{ id: "c", seq: 0, distance: { value: 5, unit: "km" }, duration: { value: min, unit: "min" }, avgHr: null, targetHit: null }] } as unknown as Session], at);
  expect(ran(25)["aerobic.5k"].value).toBe(1500);
  expect(ran(9)["aerobic.5k"]).toBeUndefined();
});
