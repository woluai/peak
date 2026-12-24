// Guard for the numbers behind a weight or body fat goal: what's healthy, what's too low and how long it takes.
// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { test, expect } from "bun:test";
import { applyFloorGuard, healthyFat, healthyKg, leastKg, muscleAhead, usualKg, weeksTo } from "./composition";
import { LEAF_BY_ID } from "../data/capabilityTree";
import type { BuildSnapshot } from "../types";

const build: BuildSnapshot = {
  sex: "male", heightCm: 178, birthDate: "1995-06-01", ageYears: 31, bodyweightKg: 78, bodyFatPct: 17, ffmi: null,
  capturedAt: "2026-12-20T12:00:00.000Z", source: "manual",
};
const kilos = (r: [number, number] | null) => r?.map(Math.round);

test("a healthy weight follows your muscle, and there's none without a sex", () => {
  expect(kilos(healthyKg(build, 78, 17))).toEqual([70, 81]);
  expect(kilos(healthyKg(build, 78, 10))).toEqual([76, 88]); // the same weight with more muscle in it
  expect(kilos(healthyKg({ ...build, sex: "female", ageYears: 45 }, 65, 30))).toEqual([59, 69]);
  expect(healthyFat("unspecified", 31)).toBeNull();
  expect(kilos(usualKg("male", 178))).toEqual([75, 94]);
  expect(leastKg(178)).toBeCloseTo(58.6, 1); // the bottom of WHO's normal range
});

test("muscle for a height lands where the body scans put it", () => {
  // Lean kg per m² at the 5th, 25th, 50th, 75th and 95th of Americans who do strength work (NHANES 1999–2006).
  const scans = { male: [16.6, 18.6, 20, 21.8, 24.9], female: [13.5, 14.8, 16, 17.4, 20.7] };
  for (const sex of ["male", "female"] as const) scans[sex].forEach((perM2, i) => expect(muscleAhead(sex, perM2 * 1.7 ** 2, 170)).toBeCloseTo([0.05, 0.25, 0.5, 0.75, 0.95][i], 1));
});

test("losing goes twice as fast as gaining", () => {
  expect(weeksTo(78, 74)).toEqual([5, 11]); // 1% and 0.5% a week
  expect(weeksTo(78, 82)).toEqual([10, 20]); // 0.5% and 0.25%
});

test("a result earned by starving is scored as if you hadn't", () => {
  const run = LEAF_BY_ID["aerobic.5k"];
  expect(applyFloorGuard(1200, build, run)).toBe(1200);
  expect(applyFloorGuard(1200, { ...build, bodyweightKg: 60, bodyFatPct: 3 }, run)).toBeGreaterThan(1205);
});
