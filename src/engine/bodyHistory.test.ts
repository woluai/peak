// Guard for the Body tab's history: snapshots are real recomputes of the past.
// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { test, expect } from "bun:test";
import { liftCurves, mostImproved, muscleSnapshots, strongestWeakest } from "./bodyHistory";
import type { BuildSnapshot, ExerciseEntry, PeakData, Session } from "../types";

const build: BuildSnapshot = {
  sex: "male", heightCm: 178, birthDate: "1996-01-01", ageYears: 30,
  bodyweightKg: 80, bodyFatPct: null, ffmi: null,
  capturedAt: "2026-01-01T00:00:00.000Z", source: "manual",
};

const NOW = "2026-12-20T12:00:00.000Z";
const ago = (days: number) => new Date(Date.parse(NOW) - days * 86_400_000).toISOString();

const entry = (exerciseId: string, kg: number | null, reps: number): ExerciseEntry => ({
  id: `e-${exerciseId}`, exerciseId,
  sets: [{ id: `s-${exerciseId}-${kg}-${reps}`, seq: 0, weight: kg == null ? null : { value: kg, unit: "kg" }, reps, rpe: null, restSec: null, targetHit: null }],
});
const session = (days: number, ...entries: ExerciseEntry[]): Session => ({
  id: `s${days}`, seq: 100 - days, createdAt: ago(days), localDay: ago(days).slice(0, 10),
  type: "Gym", title: "Gym", build, composition: null, entries,
});
const dataWith = (...sessions: Session[]) =>
  ({ sessions, benchmarkResults: [], leafScores: {}, muscleEstimates: {}, biometric: { build, latestComposition: null }, unitSystem: "metric" }) as unknown as PeakData;

test("nothing logged → no snapshots, no curves", () => {
  expect(muscleSnapshots(dataWith(), NOW)).toEqual([]);
  expect(liftCurves(dataWith(), NOW)).toEqual([]);
});

test("snapshots see only what was logged by their date; untested stays untested", () => {
  const data = dataWith(session(60, entry("barbell-bench-press", 60, 5)), session(1, entry("barbell-bench-press", 100, 5), entry("barbell-back-squat", 100, 5)));
  const snaps = muscleSnapshots(data, NOW);
  expect(snaps.map((s) => s.label)).toEqual(["8 wk ago", "Now"]); // 5 and 3 wk repeat 8 wk
  const { rows, newlyTested } = mostImproved(snaps[0].estimates, snaps[1].estimates);
  expect(rows.map((r) => r.muscleGroup)).toContain("chest");
  expect(rows[0].delta).toBeGreaterThan(0);
  expect(rows[0].delta).toBe(rows[0].to - rows[0].from);
  expect(newlyTested).toContain("quads");
  expect(rows.map((r) => r.muscleGroup)).not.toContain("quads");
});

test("leading empty dates are dropped and an unchanged stretch leaves only Now", () => {
  expect(muscleSnapshots(dataWith(session(28, entry("barbell-bench-press", 80, 5))), NOW).map((s) => s.label)).toEqual(["Now"]);
});

test("curves: one point per session, loaded in est. 1RM, bodyweight in reps, two sessions minimum", () => {
  const data = dataWith(
    session(200, entry("barbell-bench-press", 140, 1)), // outside the window
    session(21, entry("barbell-bench-press", 80, 5), entry("pullup", null, 6)),
    session(14, entry("barbell-bench-press", 85, 5), entry("pullup", null, 7)),
    session(7, entry("barbell-bench-press", 90, 5), entry("barbell-back-squat", 100, 5)),
  );
  const curves = liftCurves(data, NOW);
  expect(curves.map((c) => c.exerciseId)).toEqual(["barbell-bench-press", "pullup"]);
  expect(curves[0].loaded).toBe(true);
  expect(curves[0].points.map((p) => Math.round(p.value))).toEqual([93, 99, 105]);
  expect(curves[1]).toMatchObject({ loaded: false, points: [{ value: 6 }, { value: 7 }] });
});

test("strongest and weakest: weakest first, never the same muscle on both sides", () => {
  expect(strongestWeakest([9, 8, 7, 6, 5, 4, 3])).toEqual({ strongest: [9, 8, 7], weakest: [3, 4, 5] });
  expect(strongestWeakest([9, 8, 7])).toEqual({ strongest: [9], weakest: [7] });
  expect(strongestWeakest([9])).toEqual({ strongest: [], weakest: [] });
});
