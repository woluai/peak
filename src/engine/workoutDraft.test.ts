import { describe, expect, test } from "bun:test";
import type { ExerciseEntry, Session } from "../types";
import {
  above, addDone, addSet, afterSet, cellsToTargets, convertDraft, doneSets, fromEntries, fromRoutine, hintsFor, joinSuperset, lastTime, leaveSuperset, moveExercise, newExercise, newSet,
  platesFor, readSet, routineFrom, secOf, setMarks, swapRest, switchGear, tally, targetsToCells, tickAll, toEntries, toRoutine, typeCell, typeTime, warmupLoads, withHint, type LiveExercise,
} from "./workoutDraft";
import { EXERCISE_BY_ID } from "../data/exercises";
import { loadToDisplay } from "../units";

const BENCH = "barbell-bench-press", PLANK = "plank", CARRY = "farmer-carry", RUN = "run", HELPED = "assisted-pullup";
const set = (kg: number | null, reps: number, over: Partial<ExerciseEntry["sets"][number]> = {}) => ({ id: "x", seq: 0, weight: kg == null ? null : { value: kg, unit: "kg" as const }, reps, rpe: null, restSec: null, targetHit: null, ...over });
const names = (l: LiveExercise[]) => l.map((e) => `${e.exerciseId}${e.superset ?? ""}`).join(" ");
const list = (...ids: string[]) => ids.map((id) => ({ ...newExercise(id, 90), id }));

test("the exercises these tests lean on exist", () => {
  for (const id of [BENCH, PLANK, CARRY, RUN, HELPED]) expect(EXERCISE_BY_ID[id]).toBeDefined();
});

describe("cells", () => {
  test("a clock fills from the right", () => {
    expect(["5", "90", "130", "1:305", "12345", "", "0"].map(typeTime)).toEqual(["0:05", "0:90", "1:30", "13:05", "1:23:45", "", ""]);
    expect([secOf("1:30"), secOf("0:90"), secOf("1:00:05"), secOf("")]).toEqual([90, 90, 3605, 0]);
  });
  test("each kind of exercise reads only its own cells", () => {
    const st = newSet({ weight: "20", reps: "8", time: "1:00", dist: "40", rpe: "12" });
    expect(readSet(st, EXERCISE_BY_ID[BENCH], "metric")).toEqual({ kind: undefined, weightKg: 20, reps: 8, rpe: 10 });
    expect(readSet(st, EXERCISE_BY_ID[PLANK], "metric")).toMatchObject({ weightKg: 20, reps: 0, durationSec: 60 });
    expect(readSet(st, EXERCISE_BY_ID[CARRY], "metric")).toMatchObject({ weightKg: 20, reps: 0, distanceM: 40 });
    expect(readSet(st, EXERCISE_BY_ID[RUN], "metric")).toMatchObject({ weightKg: null, reps: 0, durationSec: 60, distanceM: 40000 });
    expect(readSet(st, EXERCISE_BY_ID[HELPED], "metric").weightKg).toBe(-20);
  });
  test("a weight logged in pounds survives being opened in kilos and saved", () => {
    const kg = 225 * 0.45359237;
    const [e] = fromEntries([{ id: "e", exerciseId: BENCH, sets: [set(kg, 5)] }], "metric");
    expect(e.sets[0].weight).toBe("102.1");
    expect(toEntries([e], "metric", true)[0].sets[0].weightKg).toBe(kg);
    expect(convertDraft([e], "metric", "imperial")[0].sets[0].weight).toBe("225");
    expect(readSet(typeCell(e.sets[0], "weight", "102"), EXERCISE_BY_ID[BENCH], "metric").weightKg).toBe(102);
  });
  test("a load keeps its small plates, but not the crumbs of a converted one", () => {
    expect([loadToDisplay(41.25, "metric"), loadToDisplay(60, "imperial"), loadToDisplay(225 * 0.45359237, "imperial")]).toEqual([41.25, 132.3, 225]);
  });
  test("a typed 0 means no weight, whatever the unit does", () => {
    const st = newSet({ weight: "0", reps: "5" });
    expect(convertDraft([{ ...newExercise(BENCH, 90), sets: [st] }], "metric", "imperial")[0].sets[0].weight).toBe("0");
    expect(withHint(st, { weight: "60", kg: 60, reps: "8" })).toMatchObject({ weight: "0", reps: "5" });
  });
});

describe("hints", () => {
  const prev: ExerciseEntry = { id: "e", exerciseId: BENCH, warmups: [set(40, 8)], sets: [set(80, 8), set(80, 6)] };
  test("rows line up with last time, warm-ups apart, and an extra row repeats the last one", () => {
    const e = { ...newExercise(BENCH, 90, 3), sets: [newSet({ kind: "warmup" }), newSet(), newSet(), newSet()] };
    expect(hintsFor(e, prev, "metric").map((h) => `${h.weight}x${h.reps}`)).toEqual(["40x8", "80x8", "80x6", "80x6"]);
  });
  test("a weight written in the routine beats last time", () => {
    const e = fromRoutine({ exerciseId: BENCH, sets: 1, plan: [{ kg: 90, repLow: 3, repHigh: 5 }] }, 90);
    expect(hintsFor(e, prev, "metric")[0]).toMatchObject({ weight: "90", reps: "5" });
  });
  test("last time skips a session where it was only warmed up", () => {
    const s = (id: string, sets: ExerciseEntry["sets"]) => ({ id, createdAt: id, entries: [{ id, exerciseId: BENCH, sets, warmups: [set(20, 10)] }] }) as unknown as Session;
    expect(lastTime(BENCH, [s("2", []), s("1", [set(60, 5)])])?.at).toBe("1");
  });
});

describe("saving", () => {
  test("only ticked, filled rows; warm-ups keep their kind; a lone superset partner is let go", () => {
    const [a, b] = joinSuperset(list(BENCH, PLANK), BENCH, PLANK);
    const e = { ...a, note: " slow ", sets: [newSet({ kind: "warmup", weight: "40", reps: "8", done: true }), newSet({ weight: "80", reps: "8", done: true }), newSet({ weight: "80", reps: "8" }), newSet({ done: true })] };
    const out = toEntries([e, b], "metric", true);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ exerciseId: BENCH, note: "slow", superset: undefined });
    expect(out[0].sets.map((x) => [x.kind, x.weightKg, x.reps])).toEqual([["warmup", 40, 8], [undefined, 80, 8]]);
    expect(toEntries([e, b], "metric", false)[0].sets).toHaveLength(3);
  });
  test("a routine survives being opened in the builder and saved", () => {
    const r = { exerciseId: BENCH, sets: 2, repLow: 5, repHigh: 8, restSec: 120, plan: [{ kind: "warmup" as const, kg: 40, repLow: 8, repHigh: 8 }, { kg: 80, repLow: 5, repHigh: 8 }, { kind: "drop" as const, kg: 60, repLow: 10, repHigh: 10 }], note: "Pause", superset: undefined };
    const back = toRoutine(cellsToTargets(targetsToCells(fromRoutine(r, 120), "imperial"), "imperial"), "imperial");
    expect(JSON.parse(JSON.stringify(back))).toEqual(JSON.parse(JSON.stringify(r)));
  });
  test("a plain routine keeps its count and range", () => {
    const r = { exerciseId: BENCH, sets: 3, repLow: 8, repHigh: 12, restSec: 90 };
    expect(JSON.parse(JSON.stringify(toRoutine(fromRoutine(r, 90), "metric")))).toEqual(r);
  });
  test("in the builder a blank row takes the one above, but never a warm-up's", () => {
    const e = { ...newExercise(BENCH, 90), sets: [newSet({ kind: "warmup", weight: "40", reps: "8" }), newSet({ reps: "5", repsTo: "8" }), newSet()] };
    expect(above(e.sets, 2)).toMatchObject({ reps: "5", repsTo: "8", weight: undefined });
    expect(toRoutine(cellsToTargets(e, "metric"), "metric").plan!.map((p) => [p.kg, p.repLow, p.repHigh])).toEqual([[40, 8, 8], [undefined, 5, 8], [undefined, 5, 8]]);
  });
  test("doing a workout again keeps its shape, not its numbers", () => {
    const [r] = routineFrom([{ id: "e", exerciseId: BENCH, note: "Wide grip", warmups: [set(40, 8)], sets: [set(80, 8), set(60, 12, { kind: "drop" })] }], () => 150);
    expect(r).toMatchObject({ exerciseId: BENCH, sets: 2, restSec: 150, note: "Wide grip" });
    expect(r.plan!.map((p) => [p.kind, p.kg, p.repLow])).toEqual([["warmup", undefined, undefined], [undefined, undefined, undefined], ["drop", undefined, undefined]]);
  });
  test("updating a routine writes the new weight only where it had one", () => {
    const e = fromRoutine({ exerciseId: BENCH, sets: 2, plan: [{ kg: 80 }, {}] }, 90);
    e.sets = e.sets.map((st) => ({ ...st, weight: "85", reps: "5", done: true }));
    expect(toRoutine(e, "metric").plan!.map((p) => p.kg)).toEqual([85, undefined]);
  });
});

describe("order and supersets", () => {
  const abc = () => list("a", "b", "c", "d");
  test("joining brings the partner alongside, leaving keeps the others together", () => {
    const l = joinSuperset(joinSuperset(abc(), "a", "c"), "a", "d");
    expect(names(l)).toBe("a1 c1 d1 b");
    expect(names(leaveSuperset(l, "c"))).toBe("a1 d1 c b");
    expect(names(leaveSuperset(joinSuperset(abc(), "a", "b"), "a"))).toBe("b a c d");
  });
  test("dropping one inside a superset joins it, dragging it off leaves it", () => {
    const l = joinSuperset(abc(), "a", "b");
    expect(names(moveExercise(l, "d", 1))).toBe("a1 d1 b1 c");
    expect(names(moveExercise(l, "a", 3))).toBe("b c d a");
    expect(names(moveExercise(l, "a", 1))).toBe("b1 a1 c d");
  });
  test("two supersets side by side stay two", () => {
    expect(names(joinSuperset(joinSuperset(abc(), "a", "b"), "c", "d"))).toBe("a1 b1 c2 d2");
  });
  test("a superset alternates and rests at the end of the round", () => {
    const tick = (l: LiveExercise[], id: string) => { let left = 1; return l.map((e) => (e.id === id ? { ...e, sets: e.sets.map((st) => (!st.done && left-- > 0 ? { ...st, done: true } : st)) } : e)); };
    let l = joinSuperset(list("a", "b", "c"), "a", "b").map((e) => addSet(e));
    const seen: string[] = [];
    for (const id of ["a", "b", "a", "b", "c", "c"]) {
      l = tick(l, id);
      const { next, rest } = afterSet(l, id);
      seen.push(`${next?.id ?? "-"}${rest ? " rest" : ""}`);
    }
    expect(seen).toEqual(["b", "a rest", "b", "c rest", "c rest", "-"]);
  });
  test("swapping what's left keeps the ticked sets where they were", () => {
    const e = { ...newExercise(BENCH, 90, 3), id: "a" };
    e.sets[0] = { ...e.sets[0], weight: "80", reps: "8", done: true };
    const l = swapRest([e], "a", PLANK, 60, { weight: "", reps: "" });
    expect(l.map((x) => [x.exerciseId, x.sets.length])).toEqual([[BENCH, 1], [PLANK, 2]]);
  });
  test("other equipment keeps a routine's reps but not its weights, and all of a workout that's done", () => {
    const plan = fromRoutine({ exerciseId: BENCH, sets: 2, plan: [{ kg: 90, repLow: 6, repHigh: 8 }, { kg: 80, repLow: 8, repHigh: 10 }] }, 120);
    const cells = targetsToCells(plan, "metric"), to = switchGear(cells, "dumbbell-bench-press", "plan");
    expect([to.id, to.exerciseId, to.restSec]).toEqual([cells.id, "dumbbell-bench-press", 120]);
    expect(toRoutine(cellsToTargets(to, "metric"), "metric").plan?.map((p) => [p.kg ?? null, p.repLow, p.repHigh])).toEqual([[null, 6, 8], [null, 8, 10]]);
    const [past] = fromEntries([{ id: "e", exerciseId: BENCH, note: "Slow", sets: [set(30, 8, { rpe: 8 })] }], "metric");
    expect(toEntries([switchGear(past, "dumbbell-bench-press", "past")], "metric", true)).toEqual(toEntries([past], "metric", true).map((e) => ({ ...e, exerciseId: "dumbbell-bench-press" })));
  });
  test("sets done elsewhere fill the exercise's empty rows, then follow them, or come last", () => {
    const e = { ...newExercise(BENCH, 90, 3), id: "a" };
    e.sets = [newSet({ kind: "warmup" }), newSet({ weight: "80", reps: "8", done: true }), newSet({ targetReps: 8 }), newSet({ weight: "82.5" })];
    const l = addDone([e, { ...newExercise(PLANK, 60), id: "b" }], [{ exerciseId: BENCH, sets: [{ weightKg: 80, reps: 7 }, { weightKg: 80, reps: 6 }] }, { exerciseId: "dumbbell-bench-press", sets: [{ weightKg: 30, reps: 10 }] }], "metric", () => 120);
    expect(l.map((x) => [x.exerciseId, x.restSec])).toEqual([[BENCH, 90], [PLANK, 60], ["dumbbell-bench-press", 120]]);
    expect(l[0].sets.map((x) => `${x.kind ?? ""}${x.weight}x${x.reps}${x.done ? "✓" : ""}`)).toEqual(["warmupx", "80x8✓", "80x7✓", "82.5x", "80x6✓"]);
    expect(l[0].sets[2].targetReps).toBe(8);
    expect(toEntries(l, "metric", true).map((x) => x.sets.length)).toEqual([3, 1]);
  });
  test("the set column", () => {
    expect(setMarks([{ kind: "warmup" }, {}, { kind: "drop" }, {}, { kind: "failure" }])).toEqual(["W", "1", "D", "3", "F"]);
  });
});

describe("the bar", () => {
  test("warm-ups climb to the working weight and never go under the bar", () => {
    expect(warmupLoads(100, 20, 2.5).map((x) => x.weight)).toEqual([40, 60, 80]);
    expect(warmupLoads(30, 20, 2.5)).toEqual([{ weight: 20, reps: 8 }, { weight: 25, reps: 3 }]);
    expect(warmupLoads(20, 20, 2.5)).toEqual([]);
  });
  test("plates", () => {
    expect(platesFor(100, 20, "metric")).toEqual({ each: [25, 15], off: 0 });
    expect(platesFor(61.25, 20, "metric")).toEqual({ each: [20], off: 1.25 });
    expect(platesFor(225, 45, "imperial")).toEqual({ each: [45, 45], off: 0 });
    expect(platesFor(15, 20, "metric")).toEqual({ each: [], off: -5 });
  });
});

test("only ticked sets count, warm-ups never do, and ticking the rest takes last time's numbers", () => {
  const was = { id: "s", createdAt: "2026-12-01T18:00:00Z", entries: [{ id: "e", exerciseId: BENCH, sets: [set(80, 8), set(80, 7)] }] } as unknown as Session;
  const l: LiveExercise[] = [
    { ...newExercise(BENCH, 90), sets: [newSet({ kind: "warmup", weight: "40", reps: "10", done: true }), newSet({ weight: "82.5", reps: "8", done: true }), newSet()] },
    { ...newExercise(PLANK, 60), sets: [newSet()] },
  ];
  expect(tally(l, "metric", 80, true)).toEqual({ done: 1, all: 3, volumeKg: 82.5 * 8 });
  expect(doneSets(l, BENCH, "metric")).toEqual([{ kg: 82.5, reps: 8 }]);
  expect(doneSets([{ ...l[0], sets: [newSet({ weight: "102,5", reps: "5", done: true })] }], BENCH, "metric")).toEqual([{ kg: 102.5, reps: 5 }]);
  const all = tickAll(l, [was], "metric");
  expect(all[0].sets.map((x) => `${x.weight}×${x.reps}`)).toEqual(["40×10", "82.5×8", "80×7"]);
  expect(all[1].sets[0].done).toBe(false); // never done before, so there's nothing to fill in
  expect(tally(all, "metric", 80, true)).toEqual({ done: 2, all: 3, volumeKg: 82.5 * 8 + 80 * 7 });
});
