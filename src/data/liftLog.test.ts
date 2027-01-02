import { expect, test } from "bun:test";
import { emptyPeakData } from "../defaults";
import type { PeakData, Session } from "../types";
import { LIFTS, exerciseFor, liftsText, readLifts } from "./liftLog";

const did = (...ids: string[]) => ids.map((exerciseId, i) => ({ id: `s${i}`, entries: [{ id: `e${i}`, exerciseId, sets: [] }] })) as unknown as Session[];
const data = (o: Partial<PeakData> = {}): PeakData => ({ ...emptyPeakData(), unitSystem: "metric", ...o });
const id = (title: string, d = data()) => exerciseFor(title, d)?.id;
const said = (...lifts: object[]) => JSON.stringify({ lifts });

test("the exercise is the one on the equipment they named", () => {
  expect(["Bench Press (Dumbbell)", "Bench Press (Barbell)", "Dumbbell Bench Press", "Biceps Curl (EZ bar)", "Chest Fly (Machine)", "Back Squat (Smith machine)", "Overhead Triceps Extension"].map((t) => id(t)))
    .toEqual(["dumbbell-bench-press", "barbell-bench-press", "dumbbell-bench-press", "ez-bar-curl", "pec-deck", "smith-squat", "overhead-triceps-extension"]);
});

test("without equipment it's the one done last, else the most common", () => {
  expect(id("Bench press")).toBe("barbell-bench-press");
  const last = data({ sessions: did("dumbbell-curl", "dumbbell-shoulder-press") });
  expect(["Bicep Curl", "Shoulder Press", "Bicep Curl (Barbell)", "Military Press"].map((t) => id(t, last))).toEqual(["dumbbell-curl", "dumbbell-shoulder-press", "barbell-curl", "barbell-overhead-press"]);
  expect(id("Bench Press", data({ sessions: did("plank", "dumbbell-bench-press", "barbell-bench-press") }))).toBe("dumbbell-bench-press");
});

test("every name the coach is given finds its exercise", () => {
  const names = LIFTS.slice(LIFTS.indexOf("The list: ") + 10, -1).split("; ");
  expect(names.length).toBeGreaterThan(140);
  for (const n of names) {
    const [, name, gear] = n.match(/^(.*?)(?: \((.*)\))?$/)!;
    for (const t of gear ? gear.split(", ").map((g) => `${name} (${g})`) : [name]) expect([t, !!id(t)]).toEqual([t, true]);
  }
});

test("one Peak doesn't have isn't taken for another", () => {
  for (const t of ["", "Romanian Deadlift (Dumbbell)", "Incline Bench Press (Smith machine)", "Curl", "Jefferson Squat"]) expect([t, id(t)]).toEqual([t, undefined]);
  const own = { ...exerciseFor("Goblet Squat", data())!, id: "own1", name: "Jefferson Squat", custom: true };
  expect(id("jefferson squat", data({ customExercises: [own] }))).toBe("own1");
  expect(id("jefferson squat", data({ customExercises: [{ ...own, archived: true }] }))).toBeUndefined();
  expect(readLifts(said({ exercise: "Jefferson Squat", sets: [{ weight: 60, reps: 8 }] }, { exercise: "Run", sets: [{ reps: 1 }] }), data())).toEqual({ rows: [], missing: ["Jefferson Squat", "Run"] });
});

test("sets are kept in kilos and metres, each kind of exercise with its own numbers", () => {
  const got = readLifts(said(
    { exercise: "Bench Press (Dumbbell)", sets: [{ weight: 70, reps: 8 }, { weight: "70", reps: "7" }, { weight: 70 }, { weight: -1e9, reps: 5 }, null] },
    { exercise: "Plank", sets: [{ sec: 60 }] }, { exercise: "Farmer Carry", sets: [{ weight: 50, distance: 40 }] }, { exercise: "Assisted Pull-up", sets: [{ weight: 40, reps: 6 }] }, { exercise: "Pull-up", sets: [{ reps: 9 }] },
    { exercise: "Dumbbell Bench Press", sets: [{ weight: 60, reps: 12 }] }, { exercise: "Deadlift", sets: [] },
  ), data({ unitSystem: "imperial" }))!;
  expect(got.missing).toEqual([]);
  expect(got.rows.map((r) => [r.exerciseId, r.sets.map((x) => [x.weightKg && Math.round(x.weightKg * 10) / 10, x.reps, x.durationSec ?? Math.round(x.distanceM ?? 0)])])).toEqual([
    ["dumbbell-bench-press", [[31.8, 8, 0], [31.8, 7, 0], [null, 5, 0], [27.2, 12, 0]]],
    ["plank", [[null, 0, 60]]], ["farmer-carry", [[22.7, 0, 37]]], ["assisted-pullup", [[-18.1, 6, 0]]], ["pullup", [[null, 9, 0]]],
  ]);
  // It goes back to the model as it was said.
  expect(JSON.parse(liftsText({ show: "lifts", rows: got.rows.slice(2, 4), day: "" }, "imperial"))).toEqual({ lifts: [{ exercise: "Farmer's Carry", sets: [{ weight: 50, distance: 40 }] }, { exercise: "Assisted Pull-up", sets: [{ weight: 40, reps: 6 }] }] });
  expect(liftsText({ show: "lifts", rows: got.rows.slice(0, 1), day: "", added: { title: "Push" } }, "imperial")).toStartWith('{"added":true,"lifts":[{"exercise":"Bench Press (Dumbbell)","sets":[{"weight":70,"reps":8}');
});

test("what isn't an answer is null", () => {
  for (const bad of ["", "{}", '{"lifts":null}', '{"lifts":[{"exercise":"Bench']) expect(readLifts(bad, data())).toBeNull();
});
