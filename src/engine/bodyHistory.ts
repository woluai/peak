// How the body changed: muscle-score snapshots at past dates, what moved between two
// of them, and per-lift strength series. PURE given (data, now).
//
// A snapshot is a real recompute over only what had been logged by that date; nothing
// is interpolated, and an untested muscle stays untested.

import type { MuscleGroup, PeakData } from "../types";
import { recomputeAll } from "./index";
import { buildExerciseDetail } from "./exerciseDetail";
import { est1RM } from "./math";
import { EXERCISE_BY_ID } from "../data/exercises";
import { bodyweightBaseKg } from "../data/exerciseCatalog";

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

export type Mover = { muscleGroup: MuscleGroup; from: number; to: number; delta: number };

/** Muscles tested in both, biggest gain first; and those tested only in `last`. */
export function mostImproved(first: Estimates, last: Estimates): { rows: Mover[]; newlyTested: MuscleGroup[] } {
  const rows: Mover[] = [];
  const newlyTested: MuscleGroup[] = [];
  for (const g of groupsOf(last)) {
    const from = scoreOf(first, g);
    const to = scoreOf(last, g)!;
    if (from == null) newlyTested.push(g);
    else rows.push({ muscleGroup: g, from, to, delta: to - from });
  }
  return { rows: rows.sort((a, b) => b.delta - a.delta || b.to - a.to), newlyTested };
}

/** The ends of a list sorted strongest first: strongest from the top, weakest from the
 *  bottom. Never more than half each, so no muscle is both. */
export function strongestWeakest<T>(sorted: T[], max = 3): { strongest: T[]; weakest: T[] } {
  const n = Math.min(max, Math.floor(sorted.length / 2));
  return { strongest: sorted.slice(0, n), weakest: sorted.slice(sorted.length - n).reverse() };
}

export type LiftPoint = { date: string; value: number };
export type LiftCurve = {
  exerciseId: string;
  name: string;
  loaded: boolean; // true: value is est. 1RM in kg; false: reps
  points: LiftPoint[]; // one per session, oldest → newest
  projection: LiftPoint | null;
};

/** The most-logged lifts of the last `weeks` weeks that have at least two sessions. */
export function liftCurves(data: PeakData, now: string, weeks = 12, max = 3): LiftCurve[] {
  const since = new Date(Date.parse(now) - weeks * 7 * MS_PER_DAY).toISOString();
  const past = data.sessions.filter((s) => s.createdAt <= now).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const inWindow = past.filter((s) => s.createdAt >= since);
  const ids = new Set(inWindow.flatMap((s) => s.entries.map((e) => e.exerciseId)));

  const curves: (LiftCurve & { sets: number })[] = [];
  for (const exerciseId of ids) {
    const ex = EXERCISE_BY_ID[exerciseId];
    if (!ex) continue;
    let total = 0;
    // Each session's top set, picked as exerciseDetail picks it: best est. 1RM on the
    // effective load (bodyweight × leverage for calisthenics), else most reps.
    const tops = inWindow.flatMap((s) => {
      const base = ex.isBodyweight ? bodyweightBaseKg(ex, s.build.bodyweightKg ?? data.biometric?.build.bodyweightKg) : 0;
      const sets = s.entries
        .filter((e) => e.exerciseId === exerciseId)
        .flatMap((e) => e.sets)
        .filter((st) => st.reps > 0)
        .map((st) => {
          const load = base + Math.max(0, st.weight?.value ?? 0);
          const derived = st.derived?.find((d) => !d.superseded)?.est1RM.value;
          return { load, reps: st.reps, orm: derived ?? (load > 0 ? est1RM(load, st.reps) : 0) };
        });
      if (!sets.length) return [];
      total += sets.length;
      const top = sets.reduce((a, b) => (b.orm > a.orm || (b.orm === a.orm && b.reps > a.reps) ? b : a));
      return [{ date: s.createdAt, ...top }];
    });
    // Bodyweight moves chart reps, as on the exercise page.
    const loaded = !ex.isBodyweight && tops.some((t) => t.load > 0);
    const points = tops.filter((t) => !loaded || t.load > 0).map((t) => ({ date: t.date, value: loaded ? t.orm : t.reps }));
    if (points.length < 2) continue;

    // The exercise page's own projection, so both screens say the same number.
    const hero = buildExerciseDetail({ ...data, sessions: past }, { kind: "strength", exerciseId })?.hero;
    const target = hero?.projecting ? hero.chart?.[hero.chart.length - 1].value : undefined;
    const projection =
      target != null
        ? { date: new Date(Date.parse(points[points.length - 1].date) + 30 * MS_PER_DAY).toISOString(), value: target }
        : null;
    curves.push({ exerciseId, name: ex.name, loaded, points, projection, sets: total });
  }
  return curves
    .sort((a, b) => b.points.length - a.points.length || b.sets - a.sets || a.name.localeCompare(b.name))
    .slice(0, max)
    .map(({ sets: _sets, ...curve }) => curve);
}
