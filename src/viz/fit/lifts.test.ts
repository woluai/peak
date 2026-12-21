import { expect, test } from "bun:test";
import { EXERCISES, EXERCISE_BY_ID } from "../../data/exercises";
import { LIFTS, hasLift, rep } from "./lifts";
import { FIG_MUSCLES, liftHeat } from "./muscleFigure";

test("every animated lift is a real exercise", () => {
  expect(Object.keys(LIFTS).filter((id) => !EXERCISE_BY_ID[id])).toEqual([]);
  expect(hasLift("plank")).toBe(false);
});

test("the figure lights the muscles an exercise lists, hardest first", () => {
  const known = new Set(Object.values(FIG_MUSCLES).flat());
  for (const ex of EXERCISES.filter((e) => Object.keys(e.muscleWeights).length)) {
    const heat = liftHeat(ex);
    for (const [m, h] of Object.entries(heat)) {
      expect(known.has(m)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(1);
    }
    expect(Math.max(...Object.values(heat))).toBeCloseTo(1);
  }
  const rdl = liftHeat(EXERCISE_BY_ID["romanian-deadlift"]);
  expect(rdl.hamstrings).toBeGreaterThan(rdl.lowerBack);
  expect(rdl.midChest).toBeUndefined();
});

test("a rep goes from squeezed to stretched and back", () => {
  expect(rep(0).k).toBe(1);
  expect(rep(1.6).k).toBe(0);
  expect(rep(3).k).toBe(1);
});
