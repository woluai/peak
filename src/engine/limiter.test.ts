// One case per limiter kind. Runs under bun: `bun test`.

import { test, expect } from "bun:test";
import { findLimiter } from "./limiter";
import { emptyPeakData } from "../defaults";
import type { LeafScore, PeakData, Session, WeeklyPlanItem } from "../types";

const now = new Date(2026, 11, 20, 12); // Sunday Dec 20
const item: WeeklyPlanItem = { id: "i", type: "Gym", title: "Push" };
const session = (localDay: string) => ({ localDay }) as Session;
const leaf = (leafId: string, percentileRaw: number): LeafScore =>
  ({ leafId, percentileRaw, peakScore: percentileRaw, history: [] }) as unknown as LeafScore;
const data = (patch: Partial<PeakData>): PeakData => ({ ...emptyPeakData(), ...patch });
// Mon / Wed / Fri, created Monday Nov 16: four full weeks before Dec 14.
const plan = {
  days: [[item], [], [item], [], [item], [], []],
  completions: [],
  createdAt: new Date(2026, 10, 16, 9).toISOString(),
  updatedAt: "",
};

test("none: nothing logged or tested", () => {
  expect(findLimiter(data({ weeklyPlan: plan }), now)).toEqual({ kind: "none" });
});

test("adherence: half the planned days missed over the last 4 full weeks", () => {
  const days = ["2026-11-16", "2026-11-18", "2026-11-23", "2026-11-30", "2026-12-07", "2026-12-09"];
  const l = findLimiter(data({ weeklyPlan: plan, sessions: days.map(session) }), now);
  if (l.kind !== "adherence") throw new Error(l.kind);
  expect(l.rate).toBe(0.5);
  expect(l.weeks.map((w) => `${w.weekStart} ${w.done}/${w.planned}`)).toEqual([
    "2026-11-16 2/3", "2026-11-23 1/3", "2026-11-30 1/3", "2026-12-07 2/3", "2026-12-14 0/3",
  ]);
  expect(l.days).toHaveLength(28);
});

test("a plan younger than one full week never reads as adherence", () => {
  const young = { ...plan, createdAt: new Date(2026, 11, 9, 9).toISOString() };
  expect(findLimiter(data({ weeklyPlan: young, sessions: [session("2026-12-09")] }), now).kind).toBe("coverage");
});

test("coverage: fewer tested than the headline needs", () => {
  const l = findLimiter(data({ leafScores: { "strength.chest": leaf("strength.chest", 0.5) } }), now);
  expect(l).toEqual({ kind: "coverage", tested: 1, needed: 3 });
});

test("weakest: enough tested, adherence fine", () => {
  // The bench test is the lowest, but a lift counts through its muscles, so it's never named itself.
  const ids: [string, number][] = [["strength.chest", 0.6], ["strength.quads", 0.3], ["strength.front_delt", 0.8], ["strength.bench_1rm", 0.1]];
  const l = findLimiter(data({ leafScores: Object.fromEntries(ids.map(([id, p]) => [id, leaf(id, p)])) }), now);
  expect(l).toMatchObject({ kind: "weakest", leafId: "strength.quads", score: 30 });
});
