// The running norms, held to times anyone can judge. Lifts have their own checks (engine/ranks.test.ts).

import { test, expect } from "bun:test";
import { lookupCohortDist } from "./index";
import { percentileInGaussian } from "../../engine/score";
import { buildCohort } from "../../engine/cohort";
import type { BuildSnapshot } from "../../types";

const male: BuildSnapshot = {
  sex: "male", heightCm: 178, birthDate: "1996-01-01", ageYears: 30,
  bodyweightKg: 80, bodyFatPct: null, ffmi: null, capturedAt: "2026-06-15T00:00:00Z", source: "manual",
};
const pct = (raw: number, leaf: string): number => percentileInGaussian(raw, lookupCohortDist(leaf, buildCohort(male))!);

test("a 30-minute 5K is mid-pack for a 30yo male, not ~1st percentile", () => {
  const p = pct(1800, "aerobic.5k"); // 30:00
  expect(p).toBeGreaterThan(0.12);
  expect(p).toBeLessThan(0.42);
  expect(pct(1200, "aerobic.5k")).toBeGreaterThan(0.82); // 20:00 is strong
});

test("marathon median matches real-world finish times (~4:20), not the old 3:40", () => {
  expect(pct(14400, "aerobic.marathon")).toBeGreaterThan(0.55); // a 4:00 marathon is above average
  expect(pct(18000, "aerobic.marathon")).toBeLessThan(0.4); // a 5:00 marathon is below average
});
