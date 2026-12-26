// Peak — what the exercise page knows beyond the log itself: the muscles an exercise works, and where
// its numbers are heading. PURE.

import type { ExerciseDef, MuscleGroup } from "../types";
import { muscleLabel } from "../data/exerciseCatalog";

/** What the page opens on: an exercise, or runs like one of yours. */
export type ExerciseDetailSpec =
  | { kind: "strength"; exerciseId: string }
  | { kind: "cardio"; sessionId: string; cardioId: string };

/** The muscles an exercise works and each one's share of it, the most worked first. */
export const buildMusclesWorked = (ex: ExerciseDef) =>
  (Object.entries(ex.muscleWeights) as [MuscleGroup, number][]).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1])
    .map(([group, share]) => ({ group, label: muscleLabel(group), share }));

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
