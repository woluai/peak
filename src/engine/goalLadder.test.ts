// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { test, expect } from "bun:test";
import { goalLadder } from "./goalLadder";
import { emptyPeakData } from "../defaults";
import type { GoalV3, LeafScore, PeakData } from "../types";
import { peakScoreFromPercentile } from "./score";

const now = new Date("2026-12-20T12:00:00Z");
const LEAF = "strength.bench_1rm";

const goal = (target?: GoalV3["target"]): GoalV3 => ({
  id: "g", name: "Bench", dimension: "strength", createdAt: now.toISOString(), target,
  provenance: { source: "user-stated", confidence: null, asOf: now.toISOString(), authoredBy: "user" },
});

/** Weekly points ending today; a repeated percentile mimics a recompute that changed nothing. */
function dataWith(percentiles: number[]): PeakData {
  const history = percentiles.map((p, i) => ({
    at: new Date(now.getTime() - (percentiles.length - 1 - i) * 7 * 86_400_000).toISOString(),
    percentileRaw: p,
    cappedPercentile: p,
  }));
  const last = percentiles[percentiles.length - 1];
  const score = { leafId: LEAF, percentileRaw: last, peakScore: peakScoreFromPercentile(last), history, computedAt: now.toISOString(), confidence: 1 };
  return { ...emptyPeakData(), leafScores: { [LEAF]: score as LeafScore } };
}

test("a trending capability gets bottom-up rungs and a future window", () => {
  const l = goalLadder(goal({ nodeId: LEAF, targetPercentileRaw: 0.99 }), dataWith([0.8, 0.84, 0.84, 0.87, 0.9]), now);
  expect(l.rungs.map((r) => r.value)).toEqual([...l.rungs.map((r) => r.value)].sort((a, b) => a - b));
  expect(l.rungs.filter((r) => r.kind === "past")).toHaveLength(3); // the unchanged week is not a rung
  expect(l.rungs.filter((r) => r.kind === "current")).toHaveLength(1);
  expect(l.rungs[l.rungs.length - 1].kind).toBe("target");
  expect(l.status).toBe("ok");
  expect(l.window!.low.getTime()).toBeGreaterThanOrEqual(now.getTime());
  expect(l.window!.high.getTime()).toBeGreaterThanOrEqual(l.window!.low.getTime());
});

test("too little history gives no date", () => {
  const l = goalLadder(goal({ nodeId: LEAF, targetPercentileRaw: 0.99 }), dataWith([0.8, 0.9]), now);
  expect(l.window).toBeNull();
  expect(l.status).toBe("few_points");
});

test("same-day recomputes do not count as separate evidence", () => {
  const data = dataWith([0.9]);
  const h = data.leafScores[LEAF].history;
  h.push(...[1, 2, 3, 4].map((m) => ({ ...h[0], at: new Date(now.getTime() + m * 1000).toISOString() })));
  expect(goalLadder(goal({ nodeId: LEAF, targetPercentileRaw: 0.99 }), data, now).status).toBe("few_points");
});

test("a target already passed reads as reached", () => {
  expect(goalLadder(goal({ nodeId: LEAF, targetPercentileRaw: 0.5 }), dataWith([0.9]), now).status).toBe("reached");
});

test("a dimension goal lists its capabilities, tested first", () => {
  const l = goalLadder(goal(), dataWith([0.9]), now);
  expect(l.leaf).toBeNull();
  expect(l.leaves.length).toBeGreaterThan(1);
  expect(l.leaves[0].leaf.id).toBe(LEAF);
  expect(l.leaves[1].current).toBeNull();
  expect(l.status).toBe("no_target");
});
