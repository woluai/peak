import { expect, test } from "bun:test";
import { muscleSets, periods } from "./history";
import type { Session } from "../types";

const lift = (day: string, exerciseId: string, sets: number, min = 60): Session => ({
  id: day, seq: 1, createdAt: `${day}T18:00:00.000Z`, localDay: day, type: "Gym", title: "", build: { bodyweightKg: 80 }, composition: null, durationMin: min,
  entries: [{ id: "e", exerciseId, sets: Array.from({ length: sets }, (_, seq) => ({ id: `${seq}`, seq, weight: { value: 50, unit: "kg" }, reps: 10, rpe: null, restSec: null, targetHit: null })) }],
}) as unknown as Session;

test("weeks and months run from the first workout to now, empty ones too", () => {
  const log = [lift("2026-12-16", "barbell-bench-press", 3), lift("2026-12-14", "barbell-bench-press", 2), lift("2026-11-30", "barbell-bench-press", 1)];
  const weeks = periods(log, "week", new Date(2026, 11, 18));
  expect(weeks.map((w) => [w.start, w.sessions, w.sets, w.volumeKg, w.minutes])).toEqual([["2026-11-30", 1, 1, 500, 60], ["2026-12-07", 0, 0, 0, 0], ["2026-12-14", 2, 5, 2500, 120]]);
  expect(periods(log, "month", new Date(2026, 11, 18)).map((m) => [m.start, m.sessions])).toEqual([["2026-11-01", 1], ["2026-12-01", 2]]);
  expect(periods([], "week", new Date(2026, 11, 18))).toHaveLength(1);
});

test("a set is whole for the muscle it's for and half for one that helps", () => {
  const got = muscleSets([lift("2026-12-16", "barbell-bench-press", 4), lift("2026-12-01", "barbell-bench-press", 9)], "2026-12-10");
  expect(got[0]).toMatchObject({ group: "chest", sets: 4 });
  expect(got.find((m) => m.group === "triceps")?.sets).toBe(2);
  expect(got.reduce((n, m) => n + m.share, 0)).toBeCloseTo(1);
});
