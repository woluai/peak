// A run as a GPX file, the format every running app and watch reads and writes.

import { encodeTrack, linesOf, statsOf, trackOf, type Row, type TrackPoint } from "../engine/run";
import { startOf } from "../engine/sessionDetail";
import { toCardio } from "../engine/workoutDraft";
import { localDayKey } from "../utils/date";
import { buildOn } from "./migration";
import type { Runs } from "./runs";
import type { CardioActivity, PeakData, Session } from "../types";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const plain = (s: string) => s.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1").replace(/&(amp|lt|gt|quot|apos);/g, (_, c: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[c]!).trim();

export function writeGpx(title: string, activity: string, points: TrackPoint[]): string {
  const segs = linesOf(points).map((l) => `<trkseg>\n${l.map((p) =>
    `<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.alt == null ? "" : `<ele>${p.alt.toFixed(1)}</ele>`}<time>${new Date(p.t).toISOString()}</time></trkpt>`).join("\n")}\n</trkseg>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Peak" xmlns="http://www.topografix.com/GPX/1/1">
<trk><name>${esc(title)}</name><type>${activity === "walk" ? "walking" : activity === "ride" ? "cycling" : "running"}</type>
${segs.join("\n")}
</trk>
</gpx>
`;
}

export type FromGpx = { title: string; activity: CardioActivity; points: TrackPoint[] };
/** Null when it isn't a GPX file, or holds a route with no times, which is a plan and not a run. */
export function readGpx(text: string): FromGpx | null {
  if (!/<gpx[\s>]/i.test(text)) return null;
  const one = (from: string, tag: string) => new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i").exec(from)?.[1];
  const head = text.slice(text.search(/<trk[\s>]/i));
  const type = one(head.slice(0, head.search(/<trkseg/i) + 1 || undefined), "type")?.toLowerCase() ?? "";
  const activity: CardioActivity = /walk|hik|^10$|^4$/.test(type) ? "walk" : /cycl|bik|ride|^1$/.test(type) ? "ride" : "run";
  const rows: Row[] = [];
  for (const seg of text.match(/<trkseg[\s>][\s\S]*?<\/trkseg>/gi) ?? []) {
    let on = false;
    for (const pt of seg.match(/<trkpt\s[\s\S]*?(?:<\/trkpt>|\/>)/gi) ?? []) {
      const num = (name: string) => Number(new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)["']`).exec(pt)?.[1] ?? NaN);
      const t = Date.parse(one(pt, "time")?.trim() ?? ""), lat = num("lat"), lon = num("lon"), alt = Number(one(pt, "ele") ?? NaN);
      if (!(t > 0) || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) continue;
      if (!on) { rows.push([t, 1]); on = true; }
      // Whatever wrote the file has already cleaned it up, so its places are taken as good ones.
      rows.push([t, lat, lon, 3, alt || 0, Number.isFinite(alt) ? 3 : -1, -1]);
    }
    if (on) rows.push([rows[rows.length - 1][0], 0]);
  }
  const { points } = trackOf(rows, activity === "ride" ? 28 : 12);
  if (points.length < 2 || points[points.length - 1].d < 10) return null;
  return { title: plain(one(head, "name") ?? ""), activity, points };
}

const SAME = 90_000; // ms: two that start this close are the same run
/** The log with these runs in it. One that's already there stays as it is. */
export function withRuns(d: PeakData, found: FromGpx[]): { data: PeakData & { runs: Runs }; added: number; had: number } {
  const runs: Runs = {}, sessions = [...d.sessions];
  let seq = sessions.reduce((n, x) => Math.max(n, x.seq), 0), had = 0;
  for (const { title, activity, points } of found) {
    const start = points[0].t, end = points[points.length - 1], at = new Date(end.t).toISOString();
    if (sessions.some((x) => x.type === "Cardio" && Math.abs(startOf(x) - start) < SAME)) { had++; continue; }
    const id = `gpx_${start}`;
    runs[id] = { track: encodeTrack(points) };
    sessions.push({
      id, seq: ++seq, createdAt: at, localDay: localDayKey(new Date(at)), type: "Cardio", title, activity,
      build: buildOn(d, at), composition: null, entries: [], cardio: toCardio([{ distanceKm: end.d / 1000, durationMin: end.s / 60 }]),
      durationMin: Math.max(1, Math.round(end.s / 60)), run: statsOf(points, end.s),
      award: { planned: null, objectives: [] }, // no plan of Peak's asked for it
    } satisfies Session);
  }
  return { data: { ...d, sessions: sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), runs }, added: Object.keys(runs).length, had };
}
