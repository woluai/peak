import { describe, expect, test } from "bun:test";
import type { PeakData, Session } from "../types";
import { emptyPeakData, DATA_VERSION } from "../defaults";
import { effortsOf } from "../engine/lifts";
import { liftRanks } from "../engine/ranks";
import { lastTime } from "../engine/workoutDraft";
import { EXERCISES, EXERCISE_BY_ID } from "./exercises";
import { fullName, gearFor, logKindOf, matchesQuery, rowsOf, usual } from "./exerciseCatalog";
import { readBackup } from "./migration";
import { MOVEMENTS, gearOf, movementOf } from "./movements";

const BAR = "barbell-bench-press", DB = "dumbbell-bench-press";

describe("grouping", () => {
  test("each exercise is real and in one movement, and each movement is a choice", () => {
    const ids = MOVEMENTS.flatMap((m) => m.gear.map(([id]) => id));
    expect(ids.filter((id) => !EXERCISE_BY_ID[id])).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of MOVEMENTS) expect([m.id, m.gear.length > 1, new Set(m.gear.map(([, label]) => label)).size]).toEqual([m.id, true, m.gear.length]);
    // A row is found by either, so they can't be mixed up.
    for (const m of MOVEMENTS) expect(EXERCISE_BY_ID[m.id]).toBeUndefined();
  });
  test("only the equipment differs: the same main muscle, the same pattern, weight and reps", () => {
    for (const m of MOVEMENTS) {
      const all = gearFor(m.gear[0][0]);
      expect([m.id, new Set(all.map((e) => e.primaryMuscles[0])).size, new Set(all.map((e) => e.movementPattern)).size]).toEqual([m.id, 1, 1]);
      for (const e of all) expect([e.id, logKindOf(e), !!e.isBodyweight]).toEqual([e.id, "reps", false]);
    }
  });
  test("184 exercises are 159 rows, and none is lost", () => {
    const rows = rowsOf(EXERCISES);
    expect([EXERCISES.length, rows.length]).toEqual([184, 159]);
    expect(rows.flatMap((r) => r.of.map((e) => e.id)).sort()).toEqual(EXERCISES.map((e) => e.id).sort());
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
    expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
  });
  test("another grip, angle, stance or one arm is another movement", () => {
    for (const id of ["close-grip-bench", "sumo-deadlift", "barbell-row", "dumbbell-row", "incline-dumbbell-curl", "goblet-squat", "barbell-front-squat", "romanian-deadlift", "low-to-high-cable-fly"])
      expect([id, !!EXERCISE_BY_ID[id], movementOf(id)]).toEqual([id, true, undefined]);
    expect(fullName(EXERCISE_BY_ID["barbell-row"])).toBe(EXERCISE_BY_ID["barbell-row"].name);
  });
});

test("the equipment offered is the last one used, else the first", () => {
  const all = gearFor(BAR);
  expect(usual(all, []).id).toBe(BAR);
  expect(usual(all, ["plank", DB, BAR]).id).toBe(DB);
  // A search or a filter leaves only some of them to choose from.
  expect(usual(all.filter((e) => e.equipment === "machine"), [DB]).id).toBe("machine-chest-press");
});

describe("search", () => {
  const found = (q: string) => rowsOf(EXERCISES.filter((e) => matchesQuery(e, q)));
  const hit = (q: string, movement: string) => found(q).find((r) => r.name === movement)?.of.map((e) => gearOf(e.id));
  test("naming the equipment leaves only that one to choose", () => {
    for (const q of ["dumbbell bench", "db bench", "bench dumbbell"]) expect([q, hit(q, "Bench Press")]).toEqual([q, ["Dumbbell"]]);
    expect(hit("smith squat", "Back Squat")).toEqual(["Smith machine"]);
    expect(hit("ez bar curl", "Biceps Curl")).toEqual(["EZ bar"]);
    expect(hit("pec deck", "Chest Fly")).toEqual(["Pec deck"]);
  });
  test("the movement alone finds all of them", () => {
    expect(hit("bench press", "Bench Press")).toEqual(["Barbell", "Dumbbell", "Machine", "Smith machine"]);
    expect(hit("overhead press", "Overhead Press")).toEqual(["Barbell", "Dumbbell", "Machine"]);
    for (const q of ["ohp", "military press"]) expect([q, hit(q, "Overhead Press")]).toEqual([q, ["Barbell"]]);
  });
  test("every exercise is still found by the name it has always had", () => {
    for (const e of EXERCISES) expect([e.name, matchesQuery(e, e.name)]).toEqual([e.name, true]);
  });
});

test("a log from before movements opens unchanged, each exercise with its own history, records and rank", () => {
  const at = (day: number) => new Date(Date.now() - day * 86400000).toISOString();
  const build = { sex: "male", heightCm: 178, birthDate: "1998-04-12", ageYears: 28, bodyweightKg: 80, bodyFatPct: null, ffmi: null, capturedAt: at(0), source: "manual" };
  const session = (id: string, day: number, exerciseId: string, kg: number) => ({
    id, seq: 1, createdAt: at(day), localDay: at(day).slice(0, 10), type: "Gym", title: "Push", build, composition: null,
    entries: [{ id: `e${id}`, exerciseId, sets: [{ id: `x${id}`, seq: 0, weight: { value: kg, unit: "kg" }, reps: 5, rpe: null, restSec: null, targetHit: null }] }],
  }) as unknown as Session;
  const routines = [{ id: "r", name: "Push", exercises: [{ exerciseId: BAR, sets: 3 }, { exerciseId: DB, sets: 3 }] }];
  const old = {
    ...emptyPeakData(), version: 3, biometric: { build, latestComposition: null }, routines,
    sessions: [session("s3", 1, DB, 34), session("s2", 2, BAR, 100), session("s1", 9, DB, 36)], restPreferences: { [BAR]: 180, [DB]: 90 }, barKg: { [BAR]: 15 },
  } as unknown as PeakData;
  const d = readBackup(JSON.stringify(old))!;
  expect(DATA_VERSION).toBe(3); // a higher one resets every log
  expect(d.sessions).toEqual(old.sessions);
  expect([d.routines as unknown, d.restPreferences, d.barKg]).toEqual([routines, old.restPreferences, old.barKg]);

  expect([BAR, DB, "machine-chest-press"].map((id) => lastTime(id, d.sessions)?.sets[0].weight?.value)).toEqual([100, 34, undefined]);
  expect(effortsOf(BAR, d.sessions).map((e) => e.id)).toEqual(["s2"]);
  expect(effortsOf(DB, d.sessions).map((e) => e.id)).toEqual(["s3", "s1"]);
  const ranks = liftRanks(d, at(0));
  expect(Object.keys(ranks).filter((id) => movementOf(id)?.id === "bench-press").sort()).toEqual([BAR, DB]);
  const alone = liftRanks({ ...d, sessions: d.sessions.filter((s) => s.id === "s2") }, at(0));
  expect(ranks[BAR]).toEqual(alone[BAR]);
});
