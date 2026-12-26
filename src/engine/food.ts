// Peak — eating: what a day added up to, how much to aim for, and which vitamins came with it.
// Where every number is from is in docs/FOOD.md.

import type { BuildSnapshot, Food, FoodEntry, FoodPlan, MacroId, Macros, MealId, NutrientId, Nutrients, PeakData, Sex } from "../types";
import { localDayKey } from "../utils/date";
import { leanKg, paceOf, weightAt } from "./composition";
import { keyToDate, mondayKey } from "./feed";
import { bodyMeasureOf } from "./goalLadder";

export const MEALS: [MealId, string][] = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snacks", "Snacks"]];
export const MACROS: [MacroId, string, kcalPerG: number][] = [["protein", "Protein", 4], ["carbs", "Carbs", 4], ["fat", "Fat", 9]];
/** The meal most likely being eaten at an hour. */
export const mealAt = (hour: number): MealId => (hour < 4 ? "snacks" : hour < 11 ? "breakfast" : hour < 15 ? "lunch" : hour < 17 ? "snacks" : hour < 22 ? "dinner" : "snacks");

export const addDays = (day: string, by: number): string => { const d = keyToDate(day); d.setDate(d.getDate() + by); return localDayKey(d); };

// ── Adding up ────────────────────────────────────────────────────────────────
const NONE: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
const each = (fn: (k: keyof Macros) => number): Macros => ({ kcal: fn("kcal"), protein: fn("protein"), carbs: fn("carbs"), fat: fn("fat") });
export const macrosIn = (per100: Macros, g: number): Macros => each((k) => (per100[k] * g) / 100);
export const totals = (entries: Macros[]): Macros => entries.reduce((t, e) => each((k) => t[k] + e[k]), NONE);

export type Amount = Pick<FoodEntry, "g" | "portion">;
/** "2 × egg", "1 cup", "150 g". */
export const amountText = ({ g, portion }: Amount): string => {
  if (!portion) return `${Math.round(g * 10) / 10} g`;
  const [n, label] = portion;
  return n === 1 ? label : `${Math.round(n * 100) / 100} × ${label.replace(/^1 /, "")}`;
};
/** Turns what was typed beside a unit into an amount. No unit means grams. */
export const amountOf = (n: number, unit: Food["portions"][number] | null): Amount => (unit ? { g: n * unit[1], portion: [n, unit[0]] } : { g: n });

const cents = (v: number) => Math.round(v * 100) / 100; // a year of eating is thousands of these
export const eat = (food: Pick<Food, "id" | "name" | "per100">, amount: Amount, day: string, meal: MealId): Omit<FoodEntry, "id"> => {
  const has = macrosIn(food.per100, amount.g);
  return { day, meal, foodId: food.id, name: food.name, ...amount, g: cents(amount.g), ...each((k) => cents(has[k])) };
};
/** The food an entry was of, as far as the entry knows, for when the food itself is gone. */
export const foodFrom = (e: FoodEntry): Food => ({
  id: e.foodId, name: e.name, per100: each((k) => (e[k] / e.g) * 100), portions: e.portion ? [[e.portion[1], e.g / e.portion[0]]] : [],
});

/** What you eat, each once and as you last had it: what this meal usually has first, then the rest, most often first. */
export function usuals(log: FoodEntry[], meal: MealId, limit = 25): FoodEntry[] {
  const seen = new Map<string, { last: FoodEntry; times: number }>();
  for (const e of log.slice(-600)) { // about two months
    const was = seen.get(e.foodId), here = e.meal === meal;
    seen.set(e.foodId, { last: here || was?.last.meal !== meal ? e : was.last, times: (was?.times ?? 0) + (here ? 10 : 1) });
  }
  return [...seen.values()].sort((a, b) => b.times - a.times || b.last.day.localeCompare(a.last.day)).slice(0, limit).map((x) => x.last);
}
/** The last time this meal was logged in the week before a day. */
export function lastMeal(log: FoodEntry[], meal: MealId, day: string): FoodEntry[] {
  const from = addDays(day, -7);
  const was = log.filter((e) => e.meal === meal && e.day < day && e.day >= from);
  const latest = was.reduce((d, e) => (e.day > d ? e.day : d), "");
  return was.filter((e) => e.day === latest);
}

// ── What you burn ────────────────────────────────────────────────────────────
/** Every formula and target here is for this age and up. */
export const FROM_AGE = 19;
export const ACTIVITY = ["Mostly sitting", "On your feet some", "Active", "Very active"] as const;
type Eer = [base: number, age: number, height: number, weight: number];
/** Energy needs of adults, by how active: National Academies 2023, fitted to doubly labelled water. */
const EER: Record<"male" | "female", Eer[]> = {
  male: [[753.07, 10.83, 6.5, 14.1], [581.47, 10.83, 8.3, 14.94], [1004.82, 10.83, 6.52, 15.91], [-517.88, 10.83, 15.61, 19.11]],
  female: [[584.9, 7.01, 5.72, 11.71], [575.77, 7.01, 6.6, 12.14], [710.25, 7.01, 6.54, 12.34], [511.83, 7.01, 9.07, 12.56]],
};
/** Without a sex, the middle of the two. */
const bySex = (sex: Sex, of: (s: "male" | "female") => number): number => (sex === "unspecified" ? (of("male") + of("female")) / 2 : of(sex));
export const estimatedBurn = (b: Pick<BuildSnapshot, "sex" | "ageYears" | "heightCm">, kg: number, activity: FoodPlan["activity"]): number =>
  bySex(b.sex, (s) => { const [base, age, h, w] = EER[s][activity]; return base - age * b.ageYears + h * b.heightCm + w * kg; });

const KCAL_PER_KG = 7700; // of body weight gained or lost
const WINDOW = 28, LEAST_DAYS = 7;
/** How far off, one standard deviation: the formula for one person, a weigh-in from the trend, a day's eating from the usual. */
const OFF = { formula: 300, weighIn: 0.7, day: 400 };

/** Which days say what was eaten. Half the estimate is the line under which a day was probably only part logged. */
function dayTotals(log: FoodEntry[], from: string, to: string): Map<string, Macros> {
  const days = new Map<string, Macros>();
  for (const e of log) if (e.day >= from && e.day < to) days.set(e.day, totals([days.get(e.day) ?? NONE, e]));
  return days;
}

export type Burn = { kcal: number; days: number };
/**
 * What you burn in a day: what you ate, less what your weight did, over the four weeks to this Monday, so it holds
 * still all week. The less there is to go on, the nearer it stays to the formula. `days` is how many counted, 0 for the formula alone.
 */
export function burnOf(data: PeakData, now: Date): Burn | null {
  const build = data.biometric?.build, kg = build?.bodyweightKg;
  if (!build || !kg || build.ageYears < FROM_AGE) return null;
  const guess = estimatedBurn(build, kg, data.foodPlan.activity);
  const to = mondayKey(localDayKey(now)), from = addDays(to, -WINDOW);
  const eaten = [...dayTotals(data.foodLog, from, to).values()].map((t) => t.kcal).filter((k) => k > guess / 2);
  const x = data.measurements.flatMap((m) => (m.values.weight ? [{ day: localDayKey(new Date(m.at)), t: Date.parse(m.at) / 86_400_000, kg: m.values.weight }] : [])).filter((p) => p.day >= from && p.day < to);
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const t = mean(x.map((p) => p.t)), spread = x.reduce((n, p) => n + (p.t - t) ** 2, 0);
  if (eaten.length < LEAST_DAYS || !(spread > 0)) return { kcal: guess, days: 0 };
  const perDay = x.reduce((n, p) => n + (p.t - t) * p.kg, 0) / spread;
  const seen = mean(eaten) - perDay * KCAL_PER_KG;
  const doubt = (KCAL_PER_KG * OFF.weighIn) ** 2 / spread + OFF.day ** 2 / eaten.length;
  const trust = OFF.formula ** 2 / (OFF.formula ** 2 + doubt);
  return { kcal: guess + (seen - guess) * trust, days: eaten.length };
}

// ── What to aim for ──────────────────────────────────────────────────────────
/** Never sent under this to lose weight: the low end of what the AHA, ACC and TOS prescribe (2013). */
const LEAST = { male: 1500, female: 1200 };
const PROTEIN_PER_KG = 1.6;
/** The most of a day's calories protein may be, and what fat is (National Academies: 10–35% and 20–35%). */
const PROTEIN_MOST = 0.35, FAT_SHARE = 0.3;
const toNearest = (step: number, v: number) => Math.round(v / step) * step;

export type Targets = Macros & { burn: Burn; toKg: number | null };
/** What a day should come to. Null without a weight, or too young for the formulas; `toKg` is where a goal is taking you. */
export function targetsOf(data: PeakData, now: Date, plan: FoodPlan = data.foodPlan): Targets | null {
  const burn = burnOf(data, now), build = data.biometric?.build;
  if (!burn || !build?.bodyweightKg) return null;
  const kg = build.bodyweightKg, fatNow = build.bodyFatPct;
  const aims = data.goals.filter((g) => g.state === "active" && bodyMeasureOf(g)).map((g) => {
    const v = g.target!.targetQuantity!.value;
    return bodyMeasureOf(g) === "weight" ? v : fatNow != null ? weightAt(leanKg(kg, fatNow), v) : kg;
  });
  const toKg = aims.find((v) => Math.abs(v / kg - 1) > 0.005) ?? null;
  const pace = toKg == null ? 0 : ((paceOf(kg, toKg)[0] + paceOf(kg, toKg)[1]) / 2) * kg * (KCAL_PER_KG / 7) * Math.sign(toKg - kg);
  const least = Math.min(burn.kcal, bySex(build.sex, (s) => LEAST[s]));
  const kcal = plan.kcal ?? toNearest(50, Math.max(least, burn.kcal + pace));
  const protein = plan.protein ?? toNearest(5, Math.min(PROTEIN_PER_KG * kg, (PROTEIN_MOST * kcal) / 4));
  const fat = Math.round(Math.min(FAT_SHARE * kcal, Math.max(0, kcal - protein * 4)) / 9);
  return { kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)), burn, toKg };
}

// ── Vitamins and minerals ────────────────────────────────────────────────────
type ByAge = [men: number, women: number];
/** What covers nearly everyone (RDA), or the usual intake of healthy people where that isn't known (AI). National Academies. */
function needs(age: number): Partial<Record<NutrientId, ByAge>> {
  const over = (at: number, then: number, before: number) => (age >= at ? then : before);
  return {
    fiber: [over(51, 30, 38), over(51, 21, 25)],
    vitA: [900, 700], vitC: [90, 75], vitD: [over(71, 20, 15), over(71, 20, 15)], vitE: [15, 15], vitK: [120, 90],
    b1: [1.2, 1.1], b2: [1.3, 1.1], b3: [16, 14], b6: [over(51, 1.7, 1.3), over(51, 1.5, 1.3)], folate: [400, 400], b12: [2.4, 2.4], choline: [550, 425],
    calcium: [over(71, 1200, 1000), over(51, 1200, 1000)], iron: [8, over(51, 8, 18)], magnesium: [over(31, 420, 400), over(31, 320, 310)],
    phosphorus: [700, 700], potassium: [3400, 2600], zinc: [11, 8], copper: [0.9, 0.9], selenium: [55, 55],
  };
}
/** What a day needs of each. Without a sex, the larger of the two. */
export const needsOf = ({ sex, ageYears }: Pick<BuildSnapshot, "sex" | "ageYears">): [NutrientId, number][] =>
  ageYears < FROM_AGE ? [] : (Object.entries(needs(ageYears)) as [NutrientId, ByAge][]).map(([id, [m, f]]) => [id, sex === "male" ? m : sex === "female" ? f : Math.max(m, f)]);
/** The most sodium in a day, in mg, before more raises the risk of illness (CDRR), and the most of a day's calories from saturated fat. */
export const MOST_SODIUM = 2300, MOST_SAT_FAT = 0.1;

export type Past = {
  days: { day: string; eaten: Macros | null }[];   // oldest first, today last
  logged: number;                                   // days in the average; today isn't over, so it only counts when it's all there is
  average: Macros;
  nutrients: Partial<Record<NutrientId, number>>;   // on an average day, from the foods that say
  unknown: number;                                  // how many different foods don't say what vitamins they have
};
/** An average day over the last `length` days, of the ones with something logged. */
export function pastOf(log: FoodEntry[], foods: Map<string, Pick<Food, "per100">>, today: string, length: number): Past {
  const from = addDays(today, 1 - length), by = dayTotals(log, from, addDays(today, 1));
  const days = Array.from({ length }, (_, i) => { const day = addDays(from, i); return { day, eaten: by.get(day) ?? null }; });
  const whole = days.filter((d) => d.eaten && d.day !== today);
  const counted = whole.length ? whole : days.filter((d) => d.eaten);
  const keys = new Set(counted.map((d) => d.day)), n = Math.max(1, counted.length);
  const nutrients: Past["nutrients"] = {}, unknown = new Set<string>();
  for (const e of log) {
    if (!keys.has(e.day)) continue;
    const per100: Partial<Nutrients> = foods.get(e.foodId)?.per100 ?? {};
    if (per100.calcium == null && per100.vitA == null) unknown.add(e.foodId);
    for (const [id, v] of Object.entries(per100) as [NutrientId, number][]) nutrients[id] = (nutrients[id] ?? 0) + (v * e.g) / 100 / n;
  }
  const sum = totals(counted.map((d) => d.eaten!));
  return { days, logged: counted.length, average: each((k) => sum[k] / n), nutrients, unknown: unknown.size };
}
