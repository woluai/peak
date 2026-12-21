// Peak — a goal as a ladder toward your ceiling: the score values you've reached,
// where you are, the tiers still ahead and the target, plus the capabilities behind
// it. Scores are the app's 0–100 rating. PURE given (goal, data, now); a date only
// ever comes from a real projection.

import type { CapabilityLeaf, GoalV3, PeakData, ScorePoint, TierId } from "../types";
import { PROJ, TIER_BANDS } from "../constants";
import { DIM_META, LEAF_BY_ID, isDimensionEnabled, leavesForDimension, leavesForSubcategory } from "../data/capabilityTree";
import { lookupCohortDist } from "../data/distributions";
import { buildCohort } from "./cohort";
import { testStanding } from "./game";
import { peakScoreFromPercentile, rawAtPercentile } from "./score";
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
};

const WEEK_MS = 7 * 86_400_000;
const MAX_ETA_WEEKS = 260; // beyond five years the slope is noise, not a date

const scoreOf = (percentile: number | null): number | null => {
  const s = peakScoreFromPercentile(percentile);
  return s == null ? null : Math.round(s * 100);
};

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

export function goalLadder(goal: GoalV3, data: PeakData, now: Date): GoalLadder {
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

  const targetPercentile = goal.target?.targetPercentileRaw;
  const target = scoreOf(targetPercentile ?? null);
  const reached = target != null && current != null && current >= target;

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
    const points = dailyPoints(data.leafScores[leaf.id]?.history ?? []);
    const proj = projectToTarget(points, targetPercentile!);
    if (proj.state === "no_trend") status = "no_trend";
    else if (proj.state === "insufficient_data" || points.length < PROJ.minPoints) status = "few_points";
    else {
      // Weeks count from the newest score the projection was fitted on.
      const from = new Date(points[points.length - 1].at).getTime();
      const low = from + proj.etaWeeks.low * WEEK_MS;
      const high = from + proj.etaWeeks.high * WEEK_MS;
      if (proj.etaWeeks.high > MAX_ETA_WEEKS) status = "too_far";
      else if (high <= now.getTime()) status = "few_points"; // stale: the window already passed
      else {
        status = "ok";
        window = { low: new Date(Math.max(low, now.getTime())), high: new Date(high) };
      }
    }
  }

  return { leaf, current, target, rungs, leaves, window, status };
}

export type GoalCourse = {
  leafId: string;
  points: { at: Date; value: number }[]; // real results in the test's own unit, oldest first
  current: number;
  target: number;
  progress: number; // 0..1 from nothing to the target
};
/** A one-test goal in real numbers ("25:40, going for 24:00"); null when it hasn't been measured. */
export function goalCourse(goal: GoalV3, data: PeakData, now: Date): GoalCourse | null {
  const leafId = goal.target?.nodeId;
  const pct = goal.target?.targetPercentileRaw;
  const build = data.biometric?.build;
  const at = leafId && LEAF_BY_ID[leafId] ? testStanding(leafId, data, now.toISOString()) : null;
  const dist = leafId && build ? lookupCohortDist(leafId, buildCohort(build)) : null;
  if (!leafId || pct == null || !at || !dist) return null;
  const history = dailyPoints(data.leafScores[leafId]?.history ?? []);
  const points = history
    .map((p) => ({ at: new Date(p.at), value: rawAtPercentile(p.percentileRaw!, dist) }))
    .filter((p, i, all) => i === 0 || i === all.length - 1 || Math.round(p.value) !== Math.round(all[i - 1].value));
  const target = rawAtPercentile(pct, dist);
  if (points.length) points[points.length - 1].value = at.value;
  return { leafId, points, current: at.value, target, progress: Math.max(0, Math.min(1, at.score / Math.max(1, scoreOf(pct)!))) };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 14"; adds the year once a month name alone would be ambiguous. */
export function shortDate(d: Date, now: Date): string {
  const far = Math.abs(d.getTime() - now.getTime()) > 330 * 86_400_000;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}${far ? `, ${d.getFullYear()}` : ""}`;
}

/** "Reached", "Expected Feb 3 – Mar 10" or "Needs more data". */
export function etaText(l: GoalLadder, now: Date): string {
  if (l.status === "reached") return "Reached";
  if (!l.window) return "Needs more data";
  const low = shortDate(l.window.low, now);
  const high = shortDate(l.window.high, now);
  return low === high ? `Expected around ${low}` : `Expected ${low} – ${high}`;
}

/** "late January": when a window is centred, said the way a person would. */
export function aboutWhen(w: { low: Date; high: Date }): string {
  const mid = new Date((w.low.getTime() + w.high.getTime()) / 2);
  const part = mid.getDate() <= 10 ? "early" : mid.getDate() <= 20 ? "mid" : "late";
  return `${part}${part === "mid" ? "-" : " "}${mid.toLocaleDateString("en-US", { month: "long" })}`;
}
