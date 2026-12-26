// Peak — a goal as a ladder toward your ceiling: the score values you've reached,
// where you are, the tiers still ahead and the target, plus the capabilities behind
// it. Scores are the app's 0–100 rating. A goal for your weight or body fat has no score:
// it runs from the last time you measured before setting it to the target. PURE given
// (goal, data, now); a date only ever comes from a real projection.

import type { CapabilityLeaf, CohortDist, GoalV3, PeakData, ScorePoint, TierId } from "../types";
import { PROJ, TIER_BANDS } from "../constants";
import { DIM_META, LEAF_BY_ID, isDimensionEnabled, leavesForDimension, leavesForSubcategory } from "../data/capabilityTree";
import { lookupCohortDist } from "../data/distributions";
import { buildCohort } from "./cohort";
import { leanKg, weeksTo, weightAt, type Range } from "./composition";
import { testStanding } from "./game";
import { liftRanks } from "./ranks";
import { peakScoreFromPercentile, percentileInGaussian, rawAtPercentile } from "./score";
import { rollupDimension } from "./rollup";
import { projectToTarget } from "./projection";
import { localDayKey } from "../utils/date";

export type Reached = { value: number; at: Date };

export type Rung =
  | { kind: "past"; value: number; at: Date }
  | { kind: "current"; value: number }
  | { kind: "tier"; value: number; tier: TierId }
  | { kind: "target"; value: number };

export type LeafTrack = {
  leaf: CapabilityLeaf;
  current: Reached | null; // null = not tested; `at` = when this value was first reached
  past: Reached[];         // earlier values, oldest first
};

/** Why there is (or isn't) an expected window. */
export type EtaStatus = "ok" | "reached" | "no_target" | "not_one_capability" | "few_points" | "no_trend" | "too_far";

export type GoalLadder = {
  leaf: CapabilityLeaf | null; // set when the goal targets one capability
  current: number | null;
  target: number | null;
  rungs: Rung[];               // bottom-up
  leaves: LeafTrack[];         // tested first
  window: { low: Date; high: Date } | null;
  status: EtaStatus;
  perWeek?: number;            // weight or body fat: how much it has moved a week, once there's a window
  healthy?: Range | null;      // …and the weeks it takes at a healthy pace
};

const DAY_MS = 86_400_000, WEEK_MS = 7 * DAY_MS;
const MAX_ETA_WEEKS = 52; // a year out is a guess, not a date

const scoreOf = (percentile: number | null): number | null => {
  const s = peakScoreFromPercentile(percentile);
  return s == null ? null : Math.round(s * 100);
};

/** A goal's target as a percentile. */
function targetOf(goal: GoalV3, data: PeakData): number | undefined {
  const { nodeId, targetPercentileRaw, targetQuantity } = goal.target ?? {};
  const build = data.biometric?.build;
  const dist = nodeId && targetQuantity && build ? lookupCohortDist(nodeId, buildCohort(build)) : null;
  return dist && targetQuantity ? percentileInGaussian(targetQuantity.value, dist) : targetPercentileRaw;
}

/** A target typed in the test's own unit is met in that unit: scores are rounded, and flat at both ends. Null when it can't say. */
function met(goal: GoalV3, data: PeakData): boolean | null {
  const { nodeId, targetQuantity } = goal.target ?? {};
  const build = data.biometric?.build;
  const value = nodeId ? data.leafScores[nodeId]?.raw?.value : undefined;
  const dist = nodeId && targetQuantity && build ? lookupCohortDist(nodeId, buildCohort(build)) : null;
  if (!dist || !targetQuantity || value == null) return null;
  const short = (targetQuantity.value - value) * (dist.lowerIsBetter ? -1 : 1);
  return short < 0.05;
}

/** The target in the test's own unit, however it was set. */
export function goalTarget(goal: GoalV3, data: PeakData): number | null {
  const { nodeId, targetQuantity } = goal.target ?? {};
  if (targetQuantity) return targetQuantity.value;
  const pct = targetOf(goal, data), build = data.biometric?.build;
  const dist = nodeId && build ? lookupCohortDist(nodeId, buildCohort(build)) : null;
  return dist && pct != null ? rawAtPercentile(pct, dist) : null;
}

/** History gains a point on every recompute, so keep only where the value changed. */
function track(leaf: CapabilityLeaf, data: PeakData): LeafTrack {
  const score = data.leafScores[leaf.id];
  if (score?.peakScore == null) return { leaf, current: null, past: [] };
  const runs: Reached[] = [];
  for (const p of score.history) {
    const value = scoreOf(p.percentileRaw);
    if (value != null && value !== runs[runs.length - 1]?.value) runs.push({ value, at: new Date(p.at) });
  }
  const value = Math.round(score.peakScore * 100);
  const last = runs[runs.length - 1];
  const current = last?.value === value ? runs.pop()! : { value, at: new Date(score.computedAt) };
  return { leaf, current, past: runs };
}

/** One point per local day, so repeated same-day recomputes aren't counted as evidence. */
function dailyPoints(history: ScorePoint[]): ScorePoint[] {
  const byDay = new Map<string, ScorePoint>();
  for (const p of history) if (p.percentileRaw != null) byDay.set(localDayKey(new Date(p.at)), p);
  return [...byDay.values()];
}

/** A test's results in its own unit, one a day, oldest first: all of them, or those within some days of the newest. */
function resultsOf(leafId: string, dist: CohortDist, data: PeakData, days = Infinity): Result[] {
  // A lift is read back from the log: the same kilos are another percentile at another age.
  const lift = LEAF_BY_ID[leafId].viaMuscles && LEAF_BY_ID[leafId].contributingExerciseIds[0];
  const daily = dailyPoints(data.leafScores[leafId]?.history ?? []), since = Date.parse(daily[daily.length - 1]?.at) - days * DAY_MS;
  return daily.filter((p) => Date.parse(p.at) >= since)
    .map((p) => ({ at: new Date(p.at), value: (lift && liftRanks(data, p.at)[lift]?.kg) || rawAtPercentile(p.percentileRaw!, dist) }));
}

/** When a trend reaches its target, or why nobody can say yet. */
function arrival(points: ScorePoint[], target: number, now: Date): Pick<GoalLadder, "window" | "status" | "perWeek"> {
  const proj = projectToTarget(points, target);
  if (proj.state === "no_trend") return { window: null, status: "no_trend" };
  if (proj.state === "insufficient_data") return { window: null, status: "few_points" };
  // Weeks count from the newest result the projection was fitted on.
  const from = new Date(points[points.length - 1].at).getTime();
  const low = from + proj.etaWeeks.low * WEEK_MS, high = from + proj.etaWeeks.high * WEEK_MS;
  if (proj.etaWeeks.high > MAX_ETA_WEEKS) return { window: null, status: "too_far" };
  if (high <= now.getTime()) return { window: null, status: "few_points" }; // stale: the window already passed
  return { window: { low: new Date(Math.max(low, now.getTime())), high: new Date(high) }, status: "ok", perWeek: proj.perWeek };
}

// ── Weight and body fat ──────────────────────────────────────────────────────
export type BodyMeasure = "weight" | "fat";
type Result = { at: Date; value: number };
type BodyGoal = { id: BodyMeasure; target: number; points: Result[] };

/** The measure a goal is about, when it's about the body itself. */
export const bodyMeasureOf = (goal: GoalV3): BodyMeasure | null => {
  const id = goal.target?.nodeId;
  return goal.target?.targetQuantity && (id === "weight" || id === "fat") ? id : null;
};

/** A body goal and every result toward it, one a day, from the last before it was set (or else the first since). */
function bodyGoal(goal: GoalV3, data: PeakData): BodyGoal | null {
  const id = bodyMeasureOf(goal);
  if (!id) return null;
  const all = data.measurements.filter((m) => m.values[id] != null).reverse(); // oldest first
  const start = Math.max(0, all.filter((m) => m.at <= goal.createdAt).length - 1);
  const daily = new Map(all.slice(start).map((m) => [localDayKey(new Date(m.at)), { at: new Date(m.at), value: m.values[id]! }]));
  return { id, target: goal.target!.targetQuantity!.value, points: [...daily.values()] };
}

/** How much of the way a value is, down or up. Within 0.05 is there, because that's how it reads on screen. */
function shareOf(value: number, { target, points: [{ value: from }] }: BodyGoal): number {
  if (Math.abs(target - value) < 0.05) return 1;
  return target === from ? 0 : (value - from) / (target - from);
}

/** Getting there once is getting there: weight swings from day to day, and the next morning doesn't take it back. */
const reachedBody = (b: BodyGoal) => b.points.some((p) => shareOf(p.value, b) >= 1);

function bodyLadder(b: BodyGoal, data: PeakData, now: Date): GoalLadder {
  const ladder: GoalLadder = { leaf: null, current: null, target: null, rungs: [], leaves: [], window: null, status: "few_points" };
  const { points } = b, last = points[points.length - 1];
  if (!last) return ladder;
  if (reachedBody(b)) return { ...ladder, status: "reached" };
  const latest = (id: BodyMeasure) => data.measurements.find((m) => m.values[id] != null)?.values[id];
  const kg = latest("weight"), fat = latest("fat");
  const goalKg = b.id === "weight" ? b.target : kg && fat && weightAt(leanKg(kg, fat), b.target);
  if (kg && goalKg) ladder.healthy = weeksTo(kg, goalKg);
  // A few days of weigh-ins are no trend.
  if (last.at.getTime() - points[0].at.getTime() < 14 * DAY_MS) return ladder;
  const eta = arrival(points.map((p) => ({ at: p.at.toISOString(), percentileRaw: null, cappedPercentile: null, normalizedValue: shareOf(p.value, b) })), 1, now);
  return { ...ladder, ...eta, perWeek: eta.perWeek && eta.perWeek * (b.target - points[0].value) };
}

export function goalLadder(goal: GoalV3, data: PeakData, now: Date): GoalLadder {
  const body = bodyGoal(goal, data);
  if (body) return bodyLadder(body, data, now);
  const nodeId = goal.target?.nodeId;
  const leaf = (nodeId && LEAF_BY_ID[nodeId]) || null;

  const sub = !leaf && nodeId ? leavesForSubcategory(nodeId) : [];
  const dimension = (nodeId && nodeId in DIM_META ? nodeId : sub[0]?.dimension ?? goal.dimension) as GoalV3["dimension"];
  const involved = leaf
    ? [leaf]
    : (sub.length ? sub : leavesForDimension(dimension)).filter(
        (l) => !l.deferred && isDimensionEnabled(l.dimension) && data.eligibility[l.id] !== false,
      );
  const leaves = involved.map((l) => track(l, data)).sort((a, b) => Number(!a.current) - Number(!b.current));

  let current: number | null;
  if (leaf) {
    current = leaves[0].current?.value ?? null;
  } else {
    // The same rollup Body shows, so the number matches.
    const dim = rollupDimension(dimension, data.leafScores, data.eligibility);
    const score = sub.length ? dim.subcats.find((s) => s.subCategory === nodeId)?.peakScore : dim.peakScore;
    current = score == null ? null : Math.round(score * 100);
  }

  const targetPercentile = targetOf(goal, data);
  const target = scoreOf(targetPercentile ?? null);
  const reached = met(goal, data) ?? (target != null && current != null && current >= target);

  const rungs: Rung[] = [];
  if (leaf) for (const p of leaves[0].past) rungs.push({ kind: "past", ...p });
  if (current != null) rungs.push({ kind: "current", value: current });
  for (const band of TIER_BANDS) {
    const value = Math.round(band.lo * 100);
    if (value > (current ?? 0) && value < (target ?? 100)) rungs.push({ kind: "tier", value, tier: band.tier });
  }
  if (target != null) rungs.push({ kind: "target", value: target });
  rungs.sort((a, b) => a.value - b.value);

  let window: GoalLadder["window"] = null;
  let status: EtaStatus;
  if (reached) status = "reached";
  else if (target == null) status = "no_target";
  else if (!leaf) status = "not_one_capability";
  else {
    // In the test's own unit. Percentiles flatten at the top, where another 100 kg looks like a few weeks' work.
    const build = data.biometric?.build, to = goalTarget(goal, data);
    const dist = build ? lookupCohortDist(leaf.id, buildCohort(build)) : null;
    const left = (value: number) => (to! - value) * (dist!.lowerIsBetter ? -1 : 1);
    const points = dist && to != null ? resultsOf(leaf.id, dist, data, PROJ.windowDays) : [];
    ({ window, status } = arrival(points.map((p) => ({ at: p.at.toISOString(), percentileRaw: null, cappedPercentile: null, normalizedValue: 1 - left(p.value) })), 1, now));
  }

  return { leaf, current, target, rungs, leaves, window, status };
}

export type GoalCourse = {
  leafId: string;     // the test, or "weight" or "fat"
  points: Result[];   // real results in their own unit, oldest first
  current: number;
  target: number;
  progress: number;   // 0..1: from nothing to the target, or from where a body goal began
};
/** A goal with one number in real terms ("25:40, going for 24:00"); null when it hasn't been measured. */
export function goalCourse(goal: GoalV3, data: PeakData): GoalCourse | null {
  const body = bodyGoal(goal, data);
  if (body) {
    const last = body.points[body.points.length - 1];
    return last ? { leafId: body.id, points: body.points, current: last.value, target: body.target, progress: reachedBody(body) ? 1 : Math.max(0, shareOf(last.value, body)) } : null;
  }
  const leafId = goal.target?.nodeId;
  const pct = targetOf(goal, data);
  const build = data.biometric?.build;
  const at = leafId && LEAF_BY_ID[leafId] ? testStanding(leafId, data) : null;
  const dist = leafId && build ? lookupCohortDist(leafId, buildCohort(build)) : null;
  if (!leafId || pct == null || !at || !dist) return null;
  const points = resultsOf(leafId, dist, data)
    .filter((p, i, all) => i === 0 || i === all.length - 1 || Math.round(p.value) !== Math.round(all[i - 1].value));
  if (points.length) points[points.length - 1].value = at.value;
  const done = met(goal, data) ?? at.score >= scoreOf(pct)!;
  return { leafId, points, current: at.value, target: goalTarget(goal, data)!, progress: done ? 1 : Math.max(0, Math.min(0.99, at.score / Math.max(1, scoreOf(pct)!))) };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 14"; adds the year once a month name alone would be ambiguous. */
export function shortDate(d: Date, now: Date): string {
  const far = Math.abs(d.getTime() - now.getTime()) > 330 * 86_400_000;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}${far ? `, ${d.getFullYear()}` : ""}`;
}

/** "late January": when a window is centred, said the way a person would. */
export function aboutWhen(w: { low: Date; high: Date }): string {
  const mid = new Date((w.low.getTime() + w.high.getTime()) / 2);
  const part = mid.getDate() <= 10 ? "early" : mid.getDate() <= 20 ? "mid" : "late";
  return `${part}${part === "mid" ? "-" : " "}${mid.toLocaleDateString("en-US", { month: "long" })}`;
}
