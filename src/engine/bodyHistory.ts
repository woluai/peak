// How the body changed: muscle-score snapshots at past dates. PURE given (data, now).
//
// A snapshot is a real recompute over only what had been logged by that date; nothing
// is interpolated, and an untested muscle stays untested.

import type { MuscleGroup, PeakData } from "../types";
import { recomputeAll } from "./index";

const MS_PER_DAY = 86_400_000;

type Estimates = PeakData["muscleEstimates"];
export type MuscleSnapshot = { date: string; weeksAgo: number; label: string; estimates: Estimates };

/** 0–100, or null when the muscle had not been tested. */
const scoreOf = (e: Estimates, g: MuscleGroup): number | null => {
  const est = e[g];
  return est && est.percentileRaw != null ? Math.round((est.peakScore ?? 0) * 100) : null;
};
const groupsOf = (e: Estimates) => (Object.keys(e) as MuscleGroup[]).filter((g) => scoreOf(e, g) != null);
const signature = (e: Estimates) => groupsOf(e).sort().map((g) => `${g}:${scoreOf(e, g)}`).join();

/**
 * Snapshots oldest → newest. Leading dates with nothing tested are dropped, and so is
 * a date where nothing changed since the one kept before it (the newest date always
 * survives, so the last snapshot is "Now").
 */
export function muscleSnapshots(data: PeakData, now: string, weeksAgo = [8, 5, 3, 0]): MuscleSnapshot[] {
  if (!data.biometric) return []; // no build → no percentiles
  const out: MuscleSnapshot[] = [];
  for (const w of weeksAgo) {
    const date = new Date(Date.parse(now) - w * 7 * MS_PER_DAY).toISOString();
    const estimates = recomputeAll(
      {
        ...data,
        sessions: data.sessions.filter((s) => s.createdAt <= date),
        benchmarkResults: data.benchmarkResults.filter((r) => r.performedAt <= date),
      },
      date,
    ).muscleEstimates;
    if (!groupsOf(estimates).length) continue;
    const prev = out[out.length - 1];
    if (prev && signature(prev.estimates) === signature(estimates)) {
      if (w !== 0) continue;
      out.pop();
    }
    out.push({ date, weeksAgo: w, label: w === 0 ? "Now" : `${w} wk ago`, estimates });
  }
  return out;
}

/** The ends of a list sorted strongest first: strongest from the top, weakest from the
 *  bottom. Never more than half each, so no muscle is both. */
export function strongestWeakest<T>(sorted: T[], max = 3): { strongest: T[]; weakest: T[] } {
  const n = Math.min(max, Math.floor(sorted.length / 2));
  return { strongest: sorted.slice(0, n), weakest: sorted.slice(sorted.length - n).reverse() };
}
