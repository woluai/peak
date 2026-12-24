// Peak — every lift's rank, against people who train at the user's sex, height and age.
// PURE given (data, asOf).
//
//   a lift    its best set of the last six weeks, or its last rank test if that says more.
//             With neither, the last workout that had it stands and is marked old.
//   a muscle  the best-ranked lift it's a main mover in. Those muscles make the Strength stat.
//
// Body weight counts in one place: a pull-up lifts it, so it takes the weight of the day it was done.

import type { BuildSnapshot, Cohort, MuscleGroup, PeakData, RawMeasurement, SetRecord, Sex } from "../types";
import { STALE_DAYS } from "../constants";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { standardEquivFactor, variantById } from "../data/benchmarkVariants";
import { EXERCISE_BY_ID } from "../data/exercises";
import { bodyweightBaseKg } from "../data/exerciseCatalog";
import { liftDist, MUSCLE_LIFT, spreadOf, standardFor, typicalBodyweightKg, typicalKg } from "../data/distributions/strength";
import { buildCohort } from "./cohort";
import { est1RM } from "./math";
import { normalCdf, peakScoreFromPercentile, percentileInGaussian, rawAtScore } from "./score";

/** Up to here weight × (1 + reps/30) lands within about 7% of a measured max on the bench press and
 *  squat; past it the guesses scatter, so a longer set counts as this many. */
export const MAX_REPS = 15;
const DAY_MS = 86_400_000;

type Try = {
  kg: number;                                  // the one-rep max it implies, as the lift is logged
  set: { kg: number | null; reps: number };    // what was done
  at: string;
  test: string | null;                         // a rank test: "" for the lift itself, else what was done ("dumbbell"); null for a workout
};
export type LiftRank = Try & {
  exerciseId: string;
  typical: number;                             // the middle of people who train, in kg
  old: boolean;                                // done more than six weeks ago
  score: number;                               // 0–100
  beats: number;                               // share of people who train that it beats
};

/** What someone weighs, or what people who train at that height usually do. */
export const bodyweightOf = (b: Pick<BuildSnapshot, "sex" | "heightCm" | "bodyweightKg">): number => b.bodyweightKg || typicalBodyweightKg(b.sex, b.heightCm);

/** A one-rep max from one set, as the lift is logged; a pull-up's is everything lifted. */
export function setMax(exerciseId: string, set: Pick<SetRecord, "weight" | "reps">, bodyweightKg: number): number {
  const ex = EXERCISE_BY_ID[exerciseId];
  const load = (ex ? bodyweightBaseKg(ex, bodyweightKg) : 0) + (set.weight?.value ?? 0);
  return load > 0 && set.reps > 0 ? est1RM(load, Math.min(set.reps, MAX_REPS)) : 0;
}

/** A strength test as a one-rep max on the lift it ranks, or null when it can't be read as one. */
export function testMax(raw: RawMeasurement, sex: Sex): number | null {
  const factor = raw.kind === "max_load" ? standardEquivFactor(raw.variantId, sex) : null;
  return raw.kind === "max_load" && factor ? est1RM(raw.load.value, Math.min(raw.reps, MAX_REPS)) * factor : null;
}

/** Where a one-rep max puts someone: its 0–100 score, and the share of people who train it beats. */
export function rankOf(exerciseId: string, kg: number, who: Cohort): { typical: number; score: number; beats: number } | null {
  const dist = liftDist(exerciseId, who), typical = typicalKg(exerciseId, who);
  if (!dist || !typical) return null;
  return { typical, score: Math.round(peakScoreFromPercentile(percentileInGaussian(kg, dist))! * 100), beats: normalCdf(Math.log(kg / typical) / spreadOf(exerciseId)) };
}

/** The one-rep max a score starts at; null without a standard. */
export function kgAtScore(exerciseId: string, score: number, who: Cohort): number | null {
  const dist = liftDist(exerciseId, who);
  return dist && rawAtScore(score, dist);
}

/** A rank on one lift as the same standing on another, in kg. */
export const standingOn = (exerciseId: string, r: LiftRank, who: Cohort): number =>
  typicalKg(exerciseId, who)! * (r.kg / r.typical) ** (spreadOf(exerciseId) / spreadOf(r.exerciseId));

const better = (a: Try | undefined, b: Try): Try => (a && a.kg >= b.kg ? a : b);

export function liftRanks(data: Pick<PeakData, "biometric" | "sessions" | "benchmarkResults">, asOf: string): Record<string, LiftRank> {
  const build = data.biometric?.build;
  if (!build) return {};
  const who = buildCohort(build);
  const since = new Date(Date.parse(asOf) - STALE_DAYS.strength! * DAY_MS).toISOString();
  const recent: Record<string, Try> = {}, last: Record<string, Try> = {}, tested: Record<string, Try> = {};

  for (const s of data.sessions) {
    if (s.createdAt > asOf) continue;
    for (const { exerciseId: id, sets } of s.entries) {
      if (!standardFor(id)) continue;
      for (const x of sets) {
        const t: Try = { kg: setMax(id, x, s.build.bodyweightKg || bodyweightOf(build)), set: { kg: x.weight?.value ?? null, reps: x.reps }, at: s.createdAt, test: null };
        if (!t.kg) continue;
        if (t.at >= since) recent[id] = better(recent[id], t);
        last[id] = !last[id] || t.at > last[id].at ? t : t.at === last[id].at ? better(last[id], t) : last[id];
      }
    }
  }
  for (const r of data.benchmarkResults) {
    const leaf = LEAF_BY_ID[r.leafId];
    const kg = leaf?.viaMuscles && r.performedAt <= asOf ? testMax(r.raw, who.sex) : null;
    if (!kg || r.raw.kind !== "max_load") continue;
    const id = leaf.contributingExerciseIds[0];
    if (tested[id] && tested[id].at > r.performedAt) continue;
    const v = variantById(r.raw.variantId);
    tested[id] = { kg, set: { kg: r.raw.load.value, reps: r.raw.reps }, at: r.performedAt, test: v && !v.isStandard ? v.label.toLowerCase() : "" };
  }

  const out: Record<string, LiftRank> = {};
  for (const id of new Set([...Object.keys(last), ...Object.keys(tested)])) {
    const logged: Try | undefined = recent[id] ?? last[id];
    const top = tested[id] ? (logged ? better(tested[id], logged) : tested[id]) : logged;
    out[id] = { ...top, exerciseId: id, old: top.at < since, ...rankOf(id, top.kg, who)! };
  }
  return out;
}

/** Each muscle's best-ranked lift. A lift from long ago counts only when nothing newer says anything;
 *  a rank test keeps its place. */
export function muscleRanks(ranks: Record<string, LiftRank>): Partial<Record<MuscleGroup, LiftRank>> {
  const counts = (r: LiftRank) => !r.old || r.test != null;
  const out: Partial<Record<MuscleGroup, LiftRank>> = {};
  for (const r of Object.values(ranks)) {
    for (const m of EXERCISE_BY_ID[r.exerciseId].primaryMuscles) {
      const was = out[m];
      if (MUSCLE_LIFT[m] && (!was || (counts(r) === counts(was) ? r.beats > was.beats : counts(r)))) out[m] = r;
    }
  }
  return out;
}
