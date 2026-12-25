// Peak — playing a run back: how fast, which way it's facing, and how much of the line is drawn. PURE.

import { linesOf, metres, thin, valueAt, type TrackPoint } from "./run";

/** Seconds a replay takes: a short run isn't over at once and a marathon doesn't drag. */
export const lengthOf = (m: number): number => Math.max(14, Math.min(60, 12 + m / 800));

/** Where the runner is `s` moving seconds in. */
export const placeAt = (points: TrackPoint[], s: number) => ({ lat: valueAt(points, "s", s, "lat"), lon: valueAt(points, "s", s, "lon") });

/** Degrees from north between the place `back` metres behind and `ahead` in front, so a wobble doesn't swing the view.
 *  Null where they're the same place. */
export function headingAt(points: TrackPoint[], d: number, back: number, ahead: number): number | null {
  const at = (x: number) => ({ lat: valueAt(points, "d", x, "lat"), lon: valueAt(points, "d", x, "lon") });
  const a = at(Math.max(0, d - back)), b = at(Math.min(points[points.length - 1].d, d + ahead));
  if (metres(a, b) < 5) return null;
  return (Math.atan2((b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180), b.lat - a.lat) * 180) / Math.PI;
}
/** `share` of the way from one heading to another, the short way round. */
export const turn = (from: number, to: number, share: number): number => from + ((((to - from + 180) % 360) + 360) % 360 - 180) * share;

/** The line as far as `s`, ending exactly on the runner. Thinned once, as it's drawn every frame. */
export function drawer(points: TrackPoint[]): (s: number) => { lat: number; lon: number }[][] {
  const few = thin(points, 1);
  return (s) => {
    let lo = 0, hi = few.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (few[mid].s <= s) lo = mid + 1; else hi = mid; }
    const done: { lat: number; lon: number; cut?: boolean }[] = few.slice(0, lo);
    done.push(placeAt(points, s));
    return linesOf(done).filter((l) => l.length > 1);
  };
}
