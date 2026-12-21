// Peak — the one signal holding progress back (Coach's limiter panel). PURE /
// DETERMINISTIC given (data, now). Priority: none → adherence → coverage → weakest.

import type { LeafScore, PeakData } from "../types";
import { MIN_HEADLINE_LEAVES } from "../constants";
import { LEAF_BY_ID, isLeafEnabled } from "../data/capabilityTree";
import { localDayKey } from "../utils/date";
import { computeWeekStatus, mondayIndex } from "./weeklyPlan";
import { computeHeadline } from "./rollup";
import { peakScoreFromPercentile } from "./score";

/** Below this last-4-week completion rate, showing up is the limiter. */
export const ADHERENCE_FLOOR = 0.75;

export type PlanWeek = { weekStart: string; planned: number; done: number };
export type PlanDay = { date: string; planned: boolean; done: boolean };
export type ScoreDot = { at: string; score: number }; // score 0..100

export type Limiter =
  | { kind: "none" }
  | { kind: "adherence"; rate: number; weeks: PlanWeek[]; days: PlanDay[] }
  | { kind: "coverage"; tested: number; needed: number }
  | { kind: "weakest"; leafId: string; label: string; score: number; history: ScoreDot[] };

/** Tested, enabled leaves, weakest first. Coach's Top opportunities uses the same order. */
export function testedLeaves(data: PeakData): LeafScore[] {
  return Object.values(data.leafScores)
    // Body composition is shown on Stats but never graded, so the coach doesn't chase it.
    .filter((l) => l.percentileRaw != null && isLeafEnabled(l.leafId) && LEAF_BY_ID[l.leafId]?.dimension !== "body_composition")
    .sort((a, b) => a.percentileRaw! - b.percentileRaw!);
}

/**
 * Plan vs done: the full weeks (of the last 4) that started on or after the plan's
 * creation day, then the current week to date (always last; an unfinished today only
 * counts once done). `days` is the last 28 days. Null without a plan.
 */
export function planHistory(data: PeakData, now: Date): { weeks: PlanWeek[]; days: PlanDay[] } | null {
  const plan = data.weeklyPlan;
  if (!plan) return null;
  const created = localDayKey(new Date(plan.createdAt));
  const today = localDayKey(now);
  const back = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  const from = localDayKey(back(27));
  const weeks: PlanWeek[] = [];
  const days: PlanDay[] = [];
  // ponytail: past weeks are judged against today's plan shape; keep plan revisions if edits skew it.
  for (let w = 4; w >= 0; w--) {
    const asOf = w === 0 ? now : back(mondayIndex(now) + 7 * w - 6); // that week's Sunday
    const week = computeWeekStatus(plan, data.sessions, asOf).days;
    for (const d of week) {
      if (d.dateKey < from || d.dateKey > today) continue;
      const planned = !d.isRest && d.dateKey >= created;
      days.push({ date: d.dateKey, planned, done: planned && d.done });
    }
    const weekStart = week[0].dateKey;
    if (w > 0 && weekStart < created) continue;
    const counted = week.filter((d) => !d.isRest && d.dateKey >= created && (d.dateKey < today || d.done));
    weeks.push({ weekStart, planned: counted.length, done: counted.filter((d) => d.done).length });
  }
  return { weeks, days };
}

/** One dot per change in score (recompute appends a point on every data write). */
function scoreDots(leaf: LeafScore): ScoreDot[] {
  const byDay = new Map<string, ScoreDot>();
  for (const p of leaf.history) {
    const s = peakScoreFromPercentile(p.percentileRaw);
    if (s == null) continue;
    byDay.set(localDayKey(new Date(p.at)), { at: p.at, score: Math.round(s * 100) });
  }
  return [...byDay.values()].filter((d, i, all) => i === 0 || d.score !== all[i - 1].score);
}

export function leafDots(data: PeakData, leafId: string): ScoreDot[] {
  const leaf = data.leafScores[leafId];
  return leaf ? scoreDots(leaf) : [];
}

export function findLimiter(data: PeakData, now: Date): Limiter {
  const tested = testedLeaves(data);
  const ticked = data.weeklyPlan?.completions.length ?? 0;
  if (!tested.length && !data.sessions.length && !ticked) return { kind: "none" };

  const history = planHistory(data, now);
  const full = history?.weeks.slice(0, -1) ?? [];
  const planned = full.reduce((a, w) => a + w.planned, 0);
  if (history && planned > 0) {
    const rate = full.reduce((a, w) => a + w.done, 0) / planned;
    if (rate < ADHERENCE_FLOOR) return { kind: "adherence", rate, ...history };
  }

  const count = computeHeadline(data.leafScores, data.eligibility).headline.testedLeaves;
  const weakest = tested[0];
  if (count < MIN_HEADLINE_LEAVES || !weakest) return { kind: "coverage", tested: count, needed: MIN_HEADLINE_LEAVES };

  return {
    kind: "weakest",
    leafId: weakest.leafId,
    label: LEAF_BY_ID[weakest.leafId]?.label ?? weakest.leafId,
    score: Math.round((weakest.peakScore ?? 0) * 100),
    history: scoreDots(weakest),
  };
}
