// Peak — the body itself (§3.3–§3.6): lean mass, what's healthy to weigh with it, and how fast that can
// change. Weight and body fat are yours to change, so they're goals and never part of a rank.
// Body fat is in percent throughout. The studies are in docs/STANDARDS.md → "Weight and body fat".

import type { BuildSnapshot, CapabilityLeaf, CompMethod, CompositionSnapshot, Sex } from "../types";
import { lookupCohortDist } from "../data/distributions";
import { buildCohort } from "./cohort";
import { round1 } from "./math";
import { normalCdf } from "./score";

export type Range = [low: number, high: number];
const perM2 = (heightCm: number) => (heightCm / 100) ** 2;

/** Every range below was measured on adults, so nobody younger is held to one or offered a body goal. */
export const isAdult = (b: Pick<BuildSnapshot, "ageYears">): boolean => b.ageYears >= 18;

export const leanKg = (kg: number, fat: number): number => kg * (1 - fat / 100);
/** What this much lean mass weighs at a body fat. */
export const weightAt = (lean: number, fat: number): number => lean / (1 - fat / 100);

/** Healthy body fat by age, from 20, 40 and 60: Gallagher et al. 2000, 1,626 adults. */
export const HEALTHY_FAT: Record<"male" | "female", Range[]> = { male: [[8, 20], [11, 22], [13, 25]], female: [[21, 33], [23, 34], [24, 36]] };
/** …at one age. Null without a sex: men's and women's ranges don't even meet, so there's no one answer. */
export const healthyFat = (sex: Sex, age: number): Range | null => (sex === "unspecified" ? null : HEALTHY_FAT[sex][age < 40 ? 0 : age < 60 ? 1 : 2]);
/** What's healthy to weigh with the muscle someone has. */
export const healthyKg = ({ sex, ageYears }: BuildSnapshot, kg: number, fat: number): Range | null =>
  (healthyFat(sex, ageYears)?.map((f) => weightAt(leanKg(kg, fat), f)) ?? null) as Range | null;
/** The least body fat a goal can ask for: the limit college wrestling holds men and women to (Jagim et al. 2024). */
export const leastFat = (sex: Sex): number => (sex === "female" ? 12 : 5);
/** The least weight a goal can ask for: under a body mass index of 18.5, WHO calls it underweight. */
export const leastKg = (heightCm: number): number => 18.5 * perM2(heightCm);

/** What the middle half of people who train weigh at a height: 3,140 Americans who do strength work twice a week (NHANES 1999–2006). */
export const usualKg = (sex: Sex, heightCm: number): Range =>
  [sex === "male" ? 23.6 : 21.7, sex === "female" ? 28.5 : 29.7].map((bmi) => bmi * perM2(heightCm)) as Range;

/** The share of people who train with less muscle for their height: body scans of 2,374 of the same people.
 *  Lean mass over height squared barely changes with age or height there, so neither is asked for. */
export function muscleAhead(sex: Sex, lean: number, heightCm: number): number {
  const [middle, spread] = sex === "female" ? [16, 0.13] : [20, 0.122];
  return normalCdf(Math.log(lean / perM2(heightCm) / middle) / spread);
}

/** A healthy pace in shares of body weight a week, slow then fast. Down 0.5 to 1% keeps the most muscle
 *  (Helms 2014, Garthe 2011); up half that adds the least fat (Iraki 2019). */
export const paceOf = (from: number, to: number): Range => (to < from ? [0.005, 0.01] : [0.0025, 0.005]);
/** Weeks from one weight to another at that pace, the quickest first. */
export const weeksTo = (from: number, to: number): Range =>
  [...paceOf(from, to)].reverse().map((share) => Math.max(1, Math.round(Math.abs(Math.log(to / from)) / share))) as Range;

/**
 * §3.6.1 — nobody earns a better result by starving for it. For a leaf where being light helps, someone under
 * the least healthy body fat is scored as if they were at it: their result is moved by (their weight ÷ that
 * weight)^⅓, toward slower or fewer. The result itself is kept as it was done.
 */
export function applyFloorGuard(rawValue: number, build: BuildSnapshot, leaf: CapabilityLeaf): number {
  const { bodyweightKg: kg, bodyFatPct: fat, sex } = build;
  if (!leaf.massRelative || !kg || fat == null || fat >= leastFat(sex)) return rawValue;
  const factor = Math.cbrt(kg / weightAt(leanKg(kg, fat), leastFat(sex))); // under 1
  return lookupCohortDist(leaf.id, buildCohort(build))?.lowerIsBetter ? rawValue / factor : rawValue * factor;
}

/** Weight and body fat as they stood at one time. Without body fat there's no lean mass to give. */
export function compositionSnapshotFrom(kg: number, fat: number | null, build: BuildSnapshot, { asOf, method = "bia" }: { asOf: string; method?: CompMethod }): CompositionSnapshot {
  const lean = fat == null ? null : leanKg(kg, fat);
  return {
    bodyweight: { value: round1(kg), unit: "kg" },
    bodyFatPct: fat == null ? null : { value: round1(fat), unit: "percent" },
    ffmi: lean == null ? null : { value: round1(lean / perM2(build.heightCm)), unit: "kg/m2" },
    leanMass: lean == null ? null : { value: round1(lean), unit: "kg" },
    measurementLadder: fat == null ? "none" : method,
    provenance: { source: fat == null ? "untested" : "measured", confidence: null, asOf, method: fat == null ? "none" : `composition:${method}` },
    measuredAt: asOf,
  };
}
