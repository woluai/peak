// A recorded run for the design doc: laps of Hyde Park, as the phone's GPS would have handed them over.
import type { Demo } from "../store";
import type { Seen } from "../gps";
import type { PeakData, Session } from "../types";
import { metres, trackOf, type Row, type TrackPoint } from "../engine/run";
import { withAwards } from "../engine/game";
import { seedRun } from "../data/runs";
import { withRuns } from "../data/gpx";

const LOOP = [
  [51.51245, -0.15985], [51.5098, -0.1580], [51.5066, -0.1552], [51.5040, -0.15285], [51.50335, -0.1545], [51.5032, -0.1590], [51.5028, -0.1640], [51.5024, -0.1690], [51.50235, -0.17330],
  [51.5037, -0.17330], [51.5052, -0.17175], [51.5072, -0.17150], [51.5090, -0.17270], [51.5108, -0.17330], [51.5119, -0.17150], [51.5124, -0.1670], [51.5127, -0.1625],
].map(([lat, lon]) => ({ lat, lon }));
/** Round the National Mall in Washington, where there are photos from above. */
const MALL = [[38.88990, -77.0353], [38.88990, -77.0500], [38.88800, -77.0500], [38.88800, -77.0353], [38.88800, -77.0125], [38.89180, -77.0125], [38.89180, -77.0353]].map(([lat, lon]) => ({ lat, lon }));

/** Rows once a second, ending at `end`: `km` round the loop at about `pace` seconds a kilometre. */
function rowsFor(end: number, km: number, pace: number, seed: number, loop = LOOP): Row[] {
  let rnd = seed;
  const noise = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  const rows: Row[] = [];
  let i = seed % loop.length, along = 0, d = 0, t = 0;
  while (d < km * 1000) {
    const v = (1000 / pace) * (1 + 0.07 * Math.sin(d / 700 + seed) + 0.05 * (d / (km * 1000)));
    let a = loop[i], b = loop[(i + 1) % loop.length];
    if (along > metres(a, b)) { along -= metres(a, b); i = (i + 1) % loop.length; a = b; b = loop[(i + 1) % loop.length]; }
    const w = along / metres(a, b);
    const at = (k: "lat" | "lon") => a[k] + (b[k] - a[k]) * w + noise() * 0.000008;
    rows.push([t * 1000, at("lat"), at("lon"), 5, 22 + 9 * Math.sin(d / 520) + 5 * Math.sin(d / 1900) + noise(), 4, v]);
    d += v; along += v; t++;
  }
  const t0 = end - t * 1000;
  return [[t0, 1], ...rows.map((r) => [t0 + r[0], ...r.slice(1)] as Row)];
}

const trackFor = (end: number, km: number, pace: number, seed: number, loop?: typeof LOOP): TrackPoint[] => trackOf(rowsFor(end, km, pace, seed, loop), 9).points;
const DAY = 86_400_000, now = Date.now();

/** The same log, with recorded runs in it: one just finished and three from the last weeks. */
export function recorded(d: PeakData, away = false): PeakData & { lastId: string } {
  const runs = ([["Hyde Park, two laps", 0, 8.6, 318, 3], ["Easy run", 7, 5.2, 345, 5], ["Tempo", 14, 5.1, 312, 8], ["Easy run", 23, 6.4, 350, 1]] as const)
    .map(([title, ago, km, pace, seed]) => ({ title: title as string, activity: "run" as const, points: trackFor(now - 60_000 - ago * DAY, km, pace, seed) }));
  if (away) runs.splice(0, 9, { title: "National Mall", activity: "run", points: trackFor(now - 3_600_000, 8.6, 318, 3, MALL) });
  const { data: { runs: files, ...data } } = withRuns(d, runs);
  for (const [id, f] of Object.entries(files)) seedRun(id, f);
  return { ...withAwards(data), lastId: data.sessions.find((x: Session) => x.title === runs[0].title)!.id };
}

const here = (acc = 5): Seen["here"] => ({ ...LOOP[7], acc, age: 1 });
export const WARM: Demo["run"] = { active: null, seen: { access: "ok", here: here(), rows: [] } };
export const DENIED: Demo["run"] = { active: null, seen: { access: "denied", here: null, rows: [] } };
/** A run under way, or paused. `goal` is what it aims for. */
export function going(km: number, o: { paused?: boolean; m?: number; sec?: number } = {}): Demo["run"] {
  const rows = rowsFor(now - (o.paused ? 40_000 : 1000), km, 322, 3), end = rows[rows.length - 1];
  if (o.paused) rows.push([end[0] + 1000, 0]);
  return { active: { startedAt: new Date(rows[0][0]).toISOString(), activity: "run", title: o.m ? "Long run" : undefined, m: o.m, sec: o.sec }, seen: { access: "ok", here: { lat: end[1], lon: end[2]!, acc: 5, age: 1 }, rows } };
}
