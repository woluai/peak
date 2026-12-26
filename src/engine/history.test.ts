import { expect, test } from "bun:test";
import { partShares, periods } from "./history";
import { muscleSets } from "./sessionDetail";
import { ALL_MUSCLES } from "../data/capabilityTree";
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

test("a set is whole for the muscle it's for and half for one that helps, and so is the weight", () => {
  const got = muscleSets([lift("2026-12-16", "barbell-bench-press", 4), lift("2026-12-14", "incline-bench-press", 2)]);
  const of = (m: string) => got.find((x) => x.group === m)!;
  expect(got[0]).toMatchObject({ group: "chest", sets: 6, volumeKg: 3000, from: [{ exerciseId: "barbell-bench-press", sets: 4 }, { exerciseId: "incline-bench-press", sets: 2 }] });
  // Front delts help the bench press and share the work of the incline.
  expect(of("front_delt")).toMatchObject({ sets: 4, volumeKg: 2000 });
  expect(of("triceps")).toMatchObject({ sets: 3, volumeKg: 1500 });
  expect(got.reduce((n, m) => n + m.share, 0)).toBeCloseTo(1);
  expect(muscleSets([])).toEqual([]);
});

test("every muscle belongs to one part of the body", () => {
  const each = ALL_MUSCLES.map((group) => ({ group, label: "", share: 1 / ALL_MUSCLES.length }));
  const parts = partShares(each);
  expect(parts).toHaveLength(9);
  expect(parts.reduce((n, p) => n + p.share, 0)).toBeCloseTo(1);
  expect(partShares([])[0]).toEqual({ name: "Chest", share: 0 });
});
