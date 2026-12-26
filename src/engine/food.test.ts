import { expect, test } from "bun:test";
import { emptyPeakData } from "../defaults";
import { fromPackaged } from "../data/packaged";
import { parseFoods, searchFoods } from "../data/foods";
import type { FoodEntry, GoalV3, PeakData, Sex } from "../types";
import { addDays, amountOf, amountText, burnOf, eat, estimatedBurn, foodFrom, lastMeal, needsOf, pastOf, targetsOf, usuals } from "./food";

const NOW = new Date(2026, 11, 18, 12), TODAY = "2026-12-18", MONDAY = "2026-12-14";
const foods = parseFoods(await Bun.file(new URL("../data/foods.txt", import.meta.url)).text());

function person(kg: number | null, o: { sex?: Sex; age?: number; fat?: number } = {}): PeakData {
  const build = { sex: o.sex ?? "male", heightCm: 178, birthDate: "1995-06-01", ageYears: o.age ?? 31, bodyweightKg: kg, bodyFatPct: o.fat ?? null, ffmi: null, capturedAt: "", source: "user-stated" };
  return { ...emptyPeakData(), biometric: { build } } as unknown as PeakData;
}
const goal = (nodeId: string, value: number) => ({ id: "g", state: "active", target: { nodeId, targetQuantity: { value } } }) as unknown as GoalV3;
const ate = (day: string, kcal: number, o: Partial<FoodEntry> = {}): FoodEntry => ({ id: day + kcal, day, meal: "lunch", foodId: "x", name: "X", g: 100, kcal, protein: 0, carbs: 0, fat: 0, ...o });
/** Four weeks to Monday of eating the same, while weight moves in a line. */
const month = (d: PeakData, kcal: number, kgAWeek: number, kg: number): PeakData => ({
  ...d,
  foodLog: Array.from({ length: 28 }, (_, i) => ate(addDays(MONDAY, i - 28), kcal)),
  measurements: Array.from({ length: 28 }, (_, i) => ({ id: `${i}`, at: `${addDays(MONDAY, i - 28)}T12:00:00.000Z`, values: { weight: kg + (kgAWeek * (i - 27)) / 7 } })),
});

test("the built-in foods are whole, and plain words find plain foods", () => {
  expect(foods.length).toBeGreaterThan(5000);
  expect(new Set(foods.map((f) => f.id)).size).toBe(foods.length);
  for (const f of foods) {
    for (const k of ["kcal", "protein", "carbs", "fat"] as const) expect(f.per100[k]).toBeGreaterThanOrEqual(0);
    expect(f.portions.every(([label, g]) => label && g > 0)).toBe(true);
  }
  const first = (q: string) => searchFoods(foods, q)[0]?.name;
  expect([first("eggs"), first("chicken breast"), first("banana"), first("tofu"), first("peanut butter")]).toEqual(["Egg, whole, raw", "Chicken breast, raw, no skin", "Banana, raw", "Tofu", "Peanut butter"]);
  expect(searchFoods(foods, "zzz")).toEqual([]);
  expect(searchFoods(foods, "banana", (f) => (f.name === "Banana chips" ? 1 : 0))[0].name).toBe("Banana chips");
});

test("amounts", () => {
  const egg = foods.find((f) => f.name === "Egg, whole, raw")!, unit = egg.portions[0];
  const two = eat(egg, amountOf(2, unit), TODAY, "breakfast");
  expect(two.kcal).toBeCloseTo((egg.per100.kcal * unit[1] * 2) / 100, 1);
  expect(amountText(amountOf(1, ["1 egg", 50]))).toBe("1 egg");
  expect(amountText(amountOf(2, ["1 egg", 50]))).toBe("2 × egg");
  expect(amountText(amountOf(150, null))).toBe("150 g");
  // The food an entry leaves behind makes the same entry again.
  const again = eat(foodFrom({ ...two, id: "a" }), amountOf(2, foodFrom({ ...two, id: "a" }).portions[0]), TODAY, "breakfast");
  expect(again.protein).toBeCloseTo(two.protein, 1);
});

test("the estimate is the National Academies' equation", () => {
  // Worked by hand: 581.47 − 10.83×31 + 8.30×178 + 14.94×78.
  expect(estimatedBurn({ sex: "male", ageYears: 31, heightCm: 178 }, 78, 1)).toBeCloseTo(2888.46, 1);
  expect(estimatedBurn({ sex: "female", ageYears: 31, heightCm: 165 }, 60, 0)).toBeCloseTo(584.9 - 217.31 + 943.8 + 702.6, 1);
});

test("the log corrects it: weight holding on 2,400 means burning about 2,400", () => {
  const d = month(person(78), 2400, 0, 78), b = burnOf(d, NOW)!;
  expect(b.days).toBe(28);
  expect(b.kcal).toBeGreaterThan(2400);
  expect(b.kcal).toBeLessThan(2560); // the formula says 2,888
  // Losing half a kilo a week on it means burning 550 more than that.
  const losing = burnOf(month(person(78), 2400, -0.5, 78), NOW)!;
  expect(losing.kcal).toBeGreaterThan(2880);
  expect(losing.kcal).toBeLessThan(2960);
  // Two weigh-ins or half-logged days don't move it.
  expect(burnOf({ ...d, foodLog: d.foodLog.slice(0, 6) }, NOW)!.days).toBe(0);
  expect(burnOf({ ...d, foodLog: d.foodLog.map((e) => ({ ...e, kcal: 900 })) }, NOW)!.days).toBe(0);
  expect(burnOf({ ...d, measurements: d.measurements.slice(0, 1) }, NOW)!.days).toBe(0);
  // What's eaten this week waits for Monday, so the target holds still.
  expect(burnOf({ ...d, foodLog: [...d.foodLog, ate(TODAY, 6000)] }, NOW)!.kcal).toBe(b.kcal);
});

test("targets follow the goal, and never starve anyone", () => {
  const at = (d: PeakData) => targetsOf(d, NOW)!;
  const keep = at(person(78));
  expect(keep).toMatchObject({ kcal: 2900, protein: 125, toKg: null });
  expect(keep.protein * 4 + keep.carbs * 4 + keep.fat * 9).toBeCloseTo(keep.kcal, -1);
  // 0.75% of 78 kg a week is 644 kcal a day.
  const cut = { ...person(78), goals: [goal("weight", 72)] };
  expect(at(cut)).toMatchObject({ kcal: 2250, toKg: 72 });
  expect(at({ ...person(78), goals: [goal("weight", 82)] }).kcal).toBe(3200);
  expect(at({ ...person(78, { fat: 20 }), goals: [goal("fat", 15)] }).toKg).toBeCloseTo(73.4, 1);
  expect(at({ ...person(78), goals: [goal("weight", 78.2)] }).toKg).toBeNull(); // there already
  const small = { ...person(48, { sex: "female", age: 70 }), goals: [goal("weight", 45)], foodPlan: { track: "full" as const, activity: 0 as const } };
  expect(at(small).kcal).toBeGreaterThanOrEqual(1200);
  expect(at({ ...person(78), foodPlan: { track: "full", activity: 1, kcal: 1000, protein: 300 } })).toMatchObject({ kcal: 1000, protein: 300, fat: 0, carbs: 0 });
  expect(targetsOf(person(null), NOW)).toBeNull();
  expect(targetsOf(person(60, { age: 16 }), NOW)).toBeNull();
});

test("vitamins by age and sex", () => {
  const of = (sex: Sex, ageYears: number) => Object.fromEntries(needsOf({ sex, ageYears }));
  expect(of("female", 30)).toMatchObject({ iron: 18, calcium: 1000, magnesium: 310, fiber: 25 });
  expect(of("female", 51)).toMatchObject({ iron: 8, calcium: 1200, magnesium: 320, fiber: 21 });
  expect(of("male", 71)).toMatchObject({ vitD: 20, calcium: 1200, fiber: 30 });
  expect(of("unspecified", 30)).toMatchObject({ iron: 18, vitC: 90 });
  expect(needsOf({ sex: "male", ageYears: 15 })).toEqual([]);
});

test("an average day is over the days logged, and today isn't over", () => {
  const known = new Map([["milk", { per100: { kcal: 60, protein: 3, carbs: 5, fat: 3, calcium: 120 } }]]);
  const log = [ate("2026-12-16", 2000, { foodId: "milk", g: 500 }), ate("2026-12-17", 3000), ate(TODAY, 200)];
  const p = pastOf(log, known, TODAY, 7);
  expect(p.days.length).toBe(7);
  expect(p).toMatchObject({ logged: 2, unknown: 1, average: { kcal: 2500 } });
  expect(p.nutrients.calcium).toBe(300);
  expect(pastOf([ate(TODAY, 200)], known, TODAY, 7)).toMatchObject({ logged: 1, average: { kcal: 200 } });
  expect(pastOf([], known, TODAY, 7).logged).toBe(0);
});

test("usual foods come as they were last eaten, this meal's first", () => {
  const log = [ate("2026-12-15", 1, { foodId: "a" }), ate("2026-12-16", 2, { foodId: "a" }), ate("2026-12-16", 3, { foodId: "b", meal: "breakfast" }), ate("2026-12-17", 4, { foodId: "a", meal: "dinner" })];
  expect(usuals(log, "breakfast").map((e) => e.kcal)).toEqual([3, 4]);
  expect(usuals(log, "lunch").map((e) => e.kcal)).toEqual([2, 3]);
  expect(lastMeal(log, "lunch", TODAY).map((e) => e.kcal)).toEqual([2]);
  expect(lastMeal(log, "lunch", "2026-12-30")).toEqual([]);
});

test("packaged foods are checked before they're believed", () => {
  const ok = { code: "737628064502", product_name: " Noodles ", brands: ["xx:fage"], serving_size: "1 pot (60 g)", serving_quantity: "60", nutriments: { "energy-kj_100g": 1600, proteins_100g: "9.6", carbohydrates_100g: 71, fat_100g: 7.7, sodium_100g: 0.29 } };
  const f = fromPackaged(ok)!;
  expect(f).toMatchObject({ id: "off.737628064502", name: "Noodles", brand: "Fage", portions: [["1 pot (60 g)", 60]] });
  expect(f.per100.kcal).toBeCloseTo(382.4, 1);
  expect(f.per100.sodium).toBeCloseTo(290);
  expect(fromPackaged({ ...ok, product_name: "" })).toBeNull();
  expect(fromPackaged({ ...ok, nutriments: { ...ok.nutriments, fat_100g: undefined } })).toBeNull();
  expect(fromPackaged({ ...ok, nutriments: { ...ok.nutriments, fat_100g: 80 } })).toBeNull();
  expect(fromPackaged(undefined)).toBeNull();
});
