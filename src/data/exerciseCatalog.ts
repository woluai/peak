// Peak — exercise catalog QUERY helpers for the live Gym session (§6.4 UX).
//
// Pure, derived-from-data utilities over EXERCISES: a body-part CATEGORY view for
// the picker (alphabetical), free-text search, and a smart ALTERNATIVES ranking
// (e.g. Barbell Bench Press → Dumbbell Bench, Incline, Machine Chest Press…) that
// reads movement pattern + muscle overlap straight off the catalog — no new data.

import type { ExerciseDef, LogKind, MovementPattern, MuscleGroup } from "../types";
import { EXERCISES, EXERCISE_BY_ID } from "./exercises";
import { gearOf, movementOf } from "./movements";
import { MUSCLE_TO_SVG } from "./muscleMap";

// ── Body-part categories (the picker groups + sorts by these, alphabetically) ──
export type ExerciseCategory = "Arms" | "Back" | "Chest" | "Core" | "Legs" | "Shoulders" | "Cardio";

const MUSCLE_CATEGORY: Record<MuscleGroup, ExerciseCategory> = {
  chest: "Chest",
  front_delt: "Shoulders",
  side_delt: "Shoulders",
  rear_delt: "Shoulders",
  biceps: "Arms",
  triceps: "Arms",
  forearms: "Arms",
  lat: "Back",
  trap: "Back",
  lower_back: "Back",
  abs: "Core",
  obliques: "Core",
  glutes: "Legs",
  quads: "Legs",
  hamstrings: "Legs",
  calves: "Legs",
  tibialis: "Legs",
};

/** The body-part category an exercise files under (first primary mover wins). */
export function categoryOf(ex: ExerciseDef): ExerciseCategory {
  const m = ex.primaryMuscles[0];
  return m ? MUSCLE_CATEGORY[m] : "Cardio";
}

// Every strength exercise that ships, alphabetical: what an alternative is chosen from.
export const GYM_EXERCISES: ExerciseDef[] = EXERCISES
  .filter((e) => e.dimension !== "aerobic")
  .sort((a, b) => a.name.localeCompare(b.name));

// ── The user's own exercises ──────────────────────────────────────────────────
/** Puts the user's exercises beside the shipped ones, so every screen finds them by id. */
export function registerExercises(own: ExerciseDef[]): void {
  for (const e of own) EXERCISE_BY_ID[e.id] = e;
}

/** Everything that can be added to a workout, alphabetical. */
export const library = (own: ExerciseDef[]): ExerciseDef[] =>
  [...EXERCISES, ...own.filter((e) => !e.archived)].sort((a, b) => a.name.localeCompare(b.name));

// ── One row a movement ────────────────────────────────────────────────────────
/** A movement in a list, with the equipment of it that's in that list. Most have one. */
export type MovementRow = { key: string; name: string; of: ExerciseDef[] };

/** Folds a list of exercises into movements, each where its first exercise stood. */
export function rowsOf(list: ExerciseDef[]): MovementRow[] {
  const rows = new Map<string, MovementRow>();
  for (const ex of list) {
    const m = movementOf(ex.id), key = m ? `movement.${m.id}` : ex.id, row = rows.get(key);
    if (row) row.of.push(ex);
    else rows.set(key, { key, name: m?.name ?? ex.name, of: [ex] });
  }
  const at = (ex: ExerciseDef) => movementOf(ex.id)?.gear.findIndex(([id]) => id === ex.id) ?? 0;
  for (const row of rows.values()) row.of.sort((a, b) => at(a) - at(b));
  return [...rows.values()];
}

/** The one of them to offer: the last one done, else the first. `recent` is the exercises done, the latest first. */
export const usual = (of: ExerciseDef[], recent: Iterable<string>): ExerciseDef => {
  for (const id of recent) { const ex = of.find((e) => e.id === id); if (ex) return ex; }
  return of[0];
};

/** An exercise's movement with all its equipment, or nothing where there's no choice. */
export const gearFor = (exerciseId: string): ExerciseDef[] => movementOf(exerciseId)?.gear.map(([id]) => EXERCISE_BY_ID[id]) ?? [];

/** "Bench Press (Dumbbell)": said whole, where nothing beside it shows the equipment. */
export const fullName = (ex: ExerciseDef): string => { const m = movementOf(ex.id); return m ? `${m.name} (${gearOf(ex.id)})` : ex.name; };

// ── How a set is written down ─────────────────────────────────────────────────
/** An exercise that isn't in the catalog any more reads as load and reps. */
export const logKindOf = (ex: ExerciseDef | undefined): LogKind =>
  ex?.log ?? (ex?.dimension === "aerobic" ? "cardio" : ex?.movementPattern === "carry" ? "distance" : ex?.movementPattern === "isometric" ? "time" : "reps");

/** The movement an exercise of the user's own stands for, from how it's logged. */
export const PATTERN_OF: Record<LogKind, MovementPattern> = { reps: "isolation", time: "isometric", distance: "carry", cardio: "run" };

/** Whether a set holds anything: reps, a hold, a carry or a distance. */
export const worked = (s: { reps: number; durationSec?: number; distanceM?: number }): boolean =>
  s.reps > 0 || (s.durationSec ?? 0) > 0 || (s.distanceM ?? 0) > 0;

// ── Display labels ────────────────────────────────────────────────────────────
const EQUIP_LABEL: Record<string, string> = {
  barbell: "Barbell", dumbbell: "Dumbbell", machine: "Machine", cable: "Cable",
  bodyweight: "Bodyweight", kettlebell: "Kettlebell", band: "Band",
  treadmill: "Treadmill", track: "Track", erg: "Erg", none: "Free",
};
export const equipmentLabel = (e: string): string => EQUIP_LABEL[e] ?? e;

/** Human label for a muscle group, reusing the body-map vocabulary. */
export const muscleLabel = (m: MuscleGroup): string => MUSCLE_TO_SVG[m]?.label ?? m;

/** Every muscle, body part by body part: the order they're offered in. */
export const MUSCLES: MuscleGroup[] = [
  "chest", "lat", "trap", "lower_back", "front_delt", "side_delt", "rear_delt", "biceps", "triceps", "forearms",
  "quads", "hamstrings", "glutes", "calves", "tibialis", "abs", "obliques",
];

// ── Per-arm loading ───────────────────────────────────────────────────────────
// Dumbbell / kettlebell movements are loaded PER HAND (one implement per arm, or
// trained one side at a time), so the weight entered — and the volume figure — is
// per arm, not a barbell-style total. The few dumbbell/kettlebell moves held with
// BOTH hands on a single implement are the exceptions and load as a total.
const TWO_HANDED_SINGLE_IMPLEMENT = new Set<string>([
  "goblet-squat", "kettlebell-swing", "overhead-triceps-extension",
  "dumbbell-pullover", "svend-press", "frog-pump",
]);
export function isPerArm(ex: ExerciseDef): boolean {
  if (ex.equipment !== "dumbbell" && ex.equipment !== "kettlebell") return false;
  return !TWO_HANDED_SINGLE_IMPLEMENT.has(ex.id);
}

// ── Load model ───────────────────────────────────────────────────────────────
// A set carries the load as entered: per arm for dumbbell and kettlebell work, added plates
// (or help, below zero) for a bodyweight move. perArmFactor turns the first into iron moved,
// two 34 kg dumbbells = 68 kg, for volume. Ranks compare the entered load itself
// (distributions/strength.ts), so nothing here converts one lift into another.

/** Multiplier that turns a per-implement entry into the total across both hands. */
export function perArmFactor(ex: ExerciseDef): number {
  return isPerArm(ex) ? 2 : 1;
}

// ── Bodyweight loading (calisthenics) ─────────────────────────────────────────
// A bodyweight movement carries no external bar — its RESISTANCE is a fraction of
// the user's own bodyweight, set by leverage: a pull-up/chin-up hauls ~all of it, a
// dip ~95%, a standard push-up only ~64% (the hands bear part of the torso), a bench
// dip far less. That fraction × the user's bodyweight is the load the movement
// actually trains with. Any belt/vest plates are ADDED on top — entered in the same
// weight cell, which for a bodyweight exercise means "+ added" (null = none).
//
// These fractions are biomechanically grounded (published push-up/pull-up load
// studies), NOT measured per-user. Pure-cardio bodyweight work (run, cycle, jump-rope)
// carries no strength load and is never scored against a strength reference (§5.3), so
// its factor is moot. Anything bodyweight without an explicit entry falls back to a
// movement-pattern default.
const BW_LOAD_FACTOR: Record<string, number> = {
  pullup: 1.0, chinup: 1.0, "inverted-row": 0.6, "dead-hang": 1.0,
  dip: 0.95, "bench-dip": 0.4,
  pushup: 0.64, "close-grip-pushup": 0.66, "diamond-pushup": 0.66, "pike-pushup": 0.72,
  "pistol-squat": 0.85, "sissy-squat": 0.7, "cossack-squat": 0.55, "lateral-lunge": 0.5,
  "glute-bridge": 0.45, "single-leg-hip-thrust": 0.55, "frog-pump": 0.4,
  "nordic-curl": 0.6, "glute-ham-raise": 0.55, "back-extension": 0.5,
  "hanging-leg-raise": 0.5, "toes-to-bar": 0.5, "hanging-knee-raise": 0.35,
  "captains-chair-knee-raise": 0.35, "l-sit": 0.5, "dragon-flag": 0.6, "v-up": 0.4,
  "ab-wheel-rollout": 0.55, "decline-situp": 0.4, "oblique-crunch": 0.3, "pallof-press": 0.25,
};

// Movement-pattern default fraction when an id has no explicit BW_LOAD_FACTOR entry.
const BW_PATTERN_DEFAULT: Partial<Record<MovementPattern, number>> = {
  vertical_pull: 1.0, horizontal_pull: 0.6,
  horizontal_push: 0.64, vertical_push: 0.7,
  squat: 0.6, lunge: 0.55, hinge: 0.5, isometric: 0.45, isolation: 0.4,
};

/** Fraction of bodyweight a calisthenics movement resists with (0 if not bodyweight). */
export function bodyweightLoadFactor(ex: ExerciseDef): number {
  if (!ex.isBodyweight) return 0;
  return BW_LOAD_FACTOR[ex.id] ?? BW_PATTERN_DEFAULT[ex.movementPattern] ?? 0.5;
}

/** The bodyweight portion (kg) of a calisthenics set's load; 0 when not bodyweight or bw unknown.
 *  Help on an assisted lift is a negative entered weight, so the two add up either way. */
export function bodyweightBaseKg(ex: ExerciseDef, bodyweightKg: number | null | undefined): number {
  if (!ex.isBodyweight || bodyweightKg == null || bodyweightKg <= 0) return 0;
  return bodyweightKg * bodyweightLoadFactor(ex);
}

/**
 * Literal load moved by one set (kg) for VOLUME / tonnage: both arms and the bodyweight
 * base. Used by the live-session and logged-session volume tallies.
 */
export function movedLoadKg(ex: ExerciseDef, enteredKg: number, bodyweightKg?: number | null): number {
  if (ex.isBodyweight) return Math.max(0, bodyweightBaseKg(ex, bodyweightKg) + enteredKg);
  return Math.max(0, enteredKg) * perArmFactor(ex);
}

/** "Barbell · Chest", or "Chest · per arm" where the equipment is a choice shown beside it. */
export function exerciseSubtitle(ex: ExerciseDef): string {
  const primary = ex.primaryMuscles[0];
  const parts = gearOf(ex.id) ? [] : [equipmentLabel(ex.equipment)];
  if (primary) parts.push(muscleLabel(primary));
  if (isPerArm(ex)) parts.push("per arm");
  return parts.join(" · ");
}

// ── Search ────────────────────────────────────────────────────────────────────
/** A name as plain lower-case words: no accents, punctuation or plural s. */
export function normalizeSearchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b([a-z]+[^s])s\b/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const SHORT: Record<string, string> = { db: "dumbbell", bb: "barbell", kb: "kettlebell" };

/** Case-insensitive, punctuation-tolerant match across name, movement, aliases, id, equipment, and muscle labels. */
export function matchesQuery(ex: ExerciseDef, q: string): boolean {
  const needle = normalizeSearchText(q).replace(/\b(db|bb|kb)\b/g, (x) => SHORT[x]);
  if (!needle) return true;
  const needleCompact = needle.replace(/\s+/g, "");
  const needleTokens = needle.split(" ");
  const hay = [
    ex.id,
    ex.name,
    movementOf(ex.id)?.name ?? "",
    ...(ex.aliases ?? []),
    equipmentLabel(ex.equipment),
    gearOf(ex.id) ?? "",
    ...ex.primaryMuscles.map(muscleLabel),
  ].map(normalizeSearchText).join(" ");
  const hayCompact = hay.replace(/\s+/g, "");
  return hay.includes(needle) ||
    hayCompact.includes(needleCompact) ||
    needleTokens.every((token) => hay.includes(token) || hayCompact.includes(token));
}

// ── Smart alternatives ────────────────────────────────────────────────────────
// Rank other exercises by how well they substitute for `exerciseId`: same movement
// pattern is the strongest signal, then primary-muscle overlap, then any overlap.
// This is what turns "Barbell Bench Press" into a tidy list led by Dumbbell Bench,
// Incline, Machine Chest Press, Decline, Close-Grip — all honest, all from data.
const overlap = (a: MuscleGroup[], b: MuscleGroup[]): number =>
  a.filter((m) => b.includes(m)).length;

export function scoreAlternative(base: ExerciseDef, cand: ExerciseDef): number {
  if (cand.id === base.id) return -1;
  let score = 0;
  if (cand.movementPattern === base.movementPattern) score += 4;
  if (categoryOf(cand) === categoryOf(base)) score += 2;
  score += overlap(cand.primaryMuscles, base.primaryMuscles) * 2.5;
  const baseAll = [...base.primaryMuscles, ...base.secondaryMuscles];
  const candAll = [...cand.primaryMuscles, ...cand.secondaryMuscles];
  score += overlap(candAll, baseAll) * 0.6;
  if (cand.dimension === base.dimension) score += 0.5;
  return score;
}

/** Ranked substitute exercises for `exerciseId` (best first), score-positive only. */
export function alternativesFor(exerciseId: string, limit = 16): ExerciseDef[] {
  const base = EXERCISE_BY_ID[exerciseId];
  if (!base) return [];
  return GYM_EXERCISES
    .map((cand) => ({ cand, score: scoreAlternative(base, cand) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.cand.name.localeCompare(b.cand.name))
    .slice(0, limit)
    .map((x) => x.cand);
}
