// Peak — what the exercise page knows beyond the log itself: the muscles an exercise works, and where
// its numbers are heading. PURE.

import type { ExerciseDef, MuscleGroup, MuscleRegion } from "../types";
import { groupHasSubRegions, regionLabel, regionSharesForExercise } from "../data/muscleRegions";
import { muscleLabel } from "../data/exerciseCatalog";

/** What the page opens on: an exercise, or runs like one of yours. */
export type ExerciseDetailSpec =
  | { kind: "strength"; exerciseId: string }
  | { kind: "cardio"; sessionId: string; cardioId: string };

// ── Muscles ──────────────────────────────────────────────────────────────────
// Granular "muscles worked" breakdown — each group the exercise trains, with its share
// of the lift and the within-group split across anatomical sub-regions (lower vs upper
// chest, long vs lateral triceps head…). Derived from the same attribution coefficients
// the scoring engine uses, so it never claims more work than the lift actually does.
export type RegionShare = { id: MuscleRegion; label: string; share: number };
export type MuscleWorked = {
  group: MuscleGroup;
  label: string;
  share: number;            // group's share of the whole lift (0..1)
  primary: boolean;         // a primary mover for this exercise
  regions: RegionShare[];   // within-group split (sums to 1); [] for non-subdividing groups
};

/** Ordered (heaviest first) muscle-by-region breakdown for an exercise. */
export function buildMusclesWorked(ex: ExerciseDef): MuscleWorked[] {
  const primary = new Set(ex.primaryMuscles);
  const groups = (Object.keys(ex.muscleWeights) as MuscleGroup[])
    .filter((g) => (ex.muscleWeights[g] ?? 0) > 0)
    .sort((a, b) => (ex.muscleWeights[b] ?? 0) - (ex.muscleWeights[a] ?? 0));
  return groups.map((g) => {
    let regions: RegionShare[] = [];
    if (groupHasSubRegions(g)) {
      const split = regionSharesForExercise(ex, g);
      regions = (Object.keys(split) as MuscleRegion[])
        .map((id) => ({ id, label: regionLabel(id), share: split[id] ?? 0 }))
        .filter((r) => r.share > 0)
        .sort((a, b) => b.share - a.share);
    }
    return {
      group: g,
      label: muscleLabel(g),
      share: ex.muscleWeights[g] ?? 0,
      primary: primary.has(g),
      regions,
    };
  });
}

// ── Where it's heading ───────────────────────────────────────────────────────
const DAY = 86_400_000, RECENT = 92, MOST = 0.12, LEAST = 0.5;
/** The value a month after the last point if it keeps climbing as it has lately (a straight line through
 *  its last three months, oldest first), never more than 12% on. Null when it isn't climbing. */
export function monthAhead(every: { at: string; value: number }[]): number | null {
  const points = every.filter((p) => Date.parse(every[every.length - 1].at) - Date.parse(p.at) <= RECENT * DAY);
  if (points.length < 2) return null;
  const t = points.map((p) => (Date.parse(p.at) - Date.parse(points[0].at)) / DAY);
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const mt = mean(t), my = mean(points.map((p) => p.value));
  const spread = t.reduce((n, x) => n + (x - mt) ** 2, 0);
  const slope = spread > 0 ? points.reduce((n, p, i) => n + (t[i] - mt) * (p.value - my), 0) / spread : 0;
  const now = points[points.length - 1].value;
  const then = Math.min(my + slope * (t[t.length - 1] + 30 - mt), now * (1 + MOST));
  return slope > 0 && then - now > LEAST ? then : null;
}
