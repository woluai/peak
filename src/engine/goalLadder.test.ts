// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { test, expect } from "bun:test";
import { goalCourse, goalLadder } from "./goalLadder";
import { recomputeAll } from "./index";
import { emptyPeakData } from "../defaults";
import type { BuildSnapshot, GoalV3, LeafScore, PeakData, Session } from "../types";
import { buildCohort } from "./cohort";
import { peakScoreFromPercentile, percentileInGaussian } from "./score";
import { lookupCohortDist } from "../data/distributions";

const now = new Date("2026-12-20T12:00:00Z");
const LEAF = "strength.bench_1rm";

const goal = (target?: GoalV3["target"]): GoalV3 => ({
  id: "g", name: "Bench", dimension: "strength", createdAt: now.toISOString(), target,
  provenance: { source: "user-stated", confidence: null, asOf: now.toISOString(), authoredBy: "user" },
});

const build: BuildSnapshot = { sex: "male", heightCm: 178, birthDate: "1995-06-01", ageYears: 31, bodyweightKg: 78, bodyFatPct: null, ffmi: null, capturedAt: now.toISOString(), source: "manual" };
const biometric = { build, latestComposition: null, healthSources: { healthKit: false, googleFit: false }, cohort: { sex: "male" as const, heightBand: "", ageBand: "", schemaVersion: "" }, cohortKey: "" };

/** Weekly points ending today; a repeated percentile mimics a recompute that changed nothing. */
function dataWith(percentiles: number[]): PeakData {
  const history = percentiles.map((p, i) => ({
    at: new Date(now.getTime() - (percentiles.length - 1 - i) * 7 * 86_400_000).toISOString(),
    percentileRaw: p,
    cappedPercentile: p,
  }));
  const last = percentiles[percentiles.length - 1];
  const score = { leafId: LEAF, percentileRaw: last, peakScore: peakScoreFromPercentile(last), history, computedAt: now.toISOString(), confidence: 1 };
  return { ...emptyPeakData(), biometric, leafScores: { [LEAF]: score as LeafScore } };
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

test("a date follows the kilos, not the percentile, and past a year there isn't one", () => {
  const dist = lookupCohortDist(LEAF, buildCohort(build))!;
  const d = dataWith([80, 82, 84, 86, 88, 90].map((kg) => percentileInGaussian(kg, dist))); // 2 kg a week
  const to = (kg: number) => goalLadder(goal({ nodeId: LEAF, targetQuantity: { value: kg, unit: "kg" } }), d, now);
  const weeks = (kg: number) => (to(kg).window!.high.getTime() - now.getTime()) / (7 * 86_400_000);
  expect(weeks(100)).toBeCloseTo(5, 0);
  expect(weeks(150)).toBeCloseTo(30, 0);
  expect(to(300).status).toBe("too_far");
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

test("a lift goal is a weight: neither it nor the way there moves with your own weight", () => {
  const build = (bodyweightKg: number): BuildSnapshot => ({ sex: "male", heightCm: 178, birthDate: "1995-06-01", ageYears: 31, bodyweightKg, bodyFatPct: null, ffmi: null, capturedAt: now.toISOString(), source: "manual" });
  const session = (day: string, kg: number) => ({ id: day, seq: 1, createdAt: `${day}T10:00:00.000Z`, localDay: day, type: "Gym", title: "Push", build: build(78), entries: [{ id: day, exerciseId: "barbell-bench-press", sets: [{ id: day, seq: 0, weight: { value: kg, unit: "kg" }, reps: 5 }] }] }) as unknown as Session;
  const at = (kg: number, d: PeakData): PeakData => ({ ...d, biometric: { build: build(kg), latestComposition: null, healthSources: { healthKit: false, googleFit: false }, cohort: { sex: "male", heightBand: "", ageBand: "", schemaVersion: "" }, cohortKey: "" } });
  let d = at(78, emptyPeakData());
  for (const [day, kg] of [["2026-12-01", 75], ["2026-12-10", 80]] as const) d = recomputeAll({ ...d, sessions: [session(day, kg), ...d.sessions] }, `${day}T11:00:00.000Z`);
  d = recomputeAll(at(92, d), now.toISOString());
  const c = goalCourse(goal({ nodeId: LEAF, targetQuantity: { value: 100, unit: "kg" } }), d)!;
  expect(c.target).toBeCloseTo(100, 1);
  expect(c.points.map((p) => Math.round(p.value * 10) / 10)).toEqual([87.5, 93.3]); // weighing more is no new result
});

test("a body goal runs from the last weigh-in before it, down or up, and one good week isn't a date", () => {
  const DAY = 86_400_000, day = (n: number) => new Date(now.getTime() - n * DAY).toISOString();
  const weighed = (...w: [daysAgo: number, kg: number, fat?: number][]): PeakData => ({ ...emptyPeakData(), measurements: w.map(([n, weight, fat]) => ({ id: `m${n}`, at: day(n), values: { weight, ...(fat ? { fat } : {}) } })).sort((a, b) => b.at.localeCompare(a.at)) });
  const aim = (nodeId: "weight" | "fat", value: number, set: number): GoalV3 => ({ ...goal({ nodeId, targetQuantity: { value, unit: nodeId === "weight" ? "kg" : "percent" } }), dimension: "body_composition", createdAt: day(set) });

  const cut = weighed([60, 76], [29, 78], [21, 77.6], [14, 77], [7, 76.4], [0, 76, 20]);
  const c = goalCourse(aim("weight", 74, 28), cut)!, l = goalLadder(aim("weight", 74, 28), cut, now);
  expect(c.points.map((p) => p.value)).toEqual([78, 77.6, 77, 76.4, 76]); // not from the 76 of two months ago
  expect(c.progress).toBeCloseTo(0.5);
  expect(l.status).toBe("ok");
  expect(l.perWeek).toBeCloseTo(-0.5, 1);
  expect(l.healthy).toEqual([3, 5]); // 2 kg of 76 at 1% and at 0.5% a week
  expect((l.window!.low.getTime() - now.getTime()) / DAY).toBeGreaterThan(21); // 2 kg at about 0.5 a week
  expect(goalLadder(aim("weight", 76, 28), cut, now).status).toBe("reached");
  expect(goalCourse(aim("weight", 77, 28), weighed([29, 78], [9, 76.9], [0, 77.4]))!.progress).toBe(1); // a day over doesn't undo it
  expect(goalCourse(aim("weight", 82, 29), weighed([29, 78], [0, 79]))!.progress).toBeCloseTo(0.25); // and up

  // Four days of falling say nothing, and neither does a month of it from before the goal.
  expect(goalLadder(aim("weight", 74, 3), weighed([3, 78], [2, 77.6], [1, 77], [0, 76.5]), now).status).toBe("few_points");
  expect(goalLadder(aim("weight", 74, 0), cut, now).status).toBe("few_points");
  // Body fat counts in points, and its time comes from the weight it means: 60.8 kg lean is 71.5 kg at 15%.
  expect(goalLadder(aim("fat", 15, 0), cut, now).healthy).toEqual([6, 12]);
  expect(goalCourse(aim("fat", 15, 0), weighed([5, 78]))).toBeNull();
});

test("a test's goal is typed in its own unit, and isn't reached just because both score nothing", () => {
  const d = recomputeAll({ ...emptyPeakData(), biometric, benchmarkResults: [{ id: "r", leafId: "aerobic.5k", performedAt: now.toISOString(), raw: { kind: "time_for_distance", distance: { value: 5, unit: "km" }, duration: { value: 2700, unit: "sec" } } } as PeakData["benchmarkResults"][number]] }, now.toISOString());
  const aim = (sec: number): GoalV3 => ({ ...goal({ nodeId: "aerobic.5k", targetQuantity: { value: sec, unit: "sec" } }), dimension: "aerobic" });
  expect(goalCourse(aim(2400), d)).toMatchObject({ current: 2700, target: 2400 });
  expect(goalCourse(aim(2400), d)!.progress).toBeLessThan(1);
  expect(goalLadder(aim(2400), d, now).status).not.toBe("reached");
  expect(goalLadder(aim(2760), d, now).status).toBe("reached");
});
