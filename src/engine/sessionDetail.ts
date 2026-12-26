// Peak — logged SESSION summary view model (the "expand a logged activity into a
// full page" detail). PURE / DETERMINISTIC given the session.
//
// Everything here is derived from the REAL committed Session — its logged sets and
// cardio efforts. Nothing is invented: volume/reps/est-1RM are computed from the
// stored values, and the muscle-emphasis breakdown reuses the SAME attribution
// coefficients the scoring engine uses, so it never claims more work than the
// session actually did.

import type { ExerciseEntry, LogKind, MuscleGroup, RoutineDef, Session, SetKind, SetRecord, WorkoutType } from "../types";
import { est1RM } from "./math";
import { EXERCISE_BY_ID } from "../data/exercises";
import { isPerArm, logKindOf, perArmFactor, muscleLabel, bodyweightBaseKg } from "../data/exerciseCatalog";

/** When a session began, in ms. It is stamped when it ends. A recorded run took as long as it did, stops and all. */
export const startOf = (s: Pick<Session, "createdAt" | "durationMin" | "run">): number => Date.parse(s.createdAt) - (s.run ? s.run.elapsedSec * 1000 : (s.durationMin ?? 0) * 60_000);

/** Every cardio effort in a session: logged as cardio, or done between lifts. */
export const cardioOf = (s: Pick<Session, "cardio" | "entries">): { id: string; exerciseId?: string; km: number; min: number }[] => [
  ...(s.cardio ?? []).map((c) => ({ id: c.id, km: c.distance?.value ?? 0, min: c.duration.value })),
  ...s.entries.filter((e) => logKindOf(EXERCISE_BY_ID[e.exerciseId]) === "cardio").flatMap((e) => e.sets.map((x) => ({ id: x.id, exerciseId: e.exerciseId, km: (x.distanceM ?? 0) / 1000, min: (x.durationSec ?? 0) / 60 }))),
];

// Sessions logged before the `activity` field are read from their title.
export const ACTIVITIES: [RegExp, string][] = [
  [/\b(run|jog)/i, "run"],
  [/\b(ride|bike|cycl|spin)/i, "ride"],
  [/\bswim/i, "swim"],
  [/\brow/i, "row"],
  [/\b(walk|hik)/i, "walk"],
];
export function activityNoun(title: string): string {
  const hit = ACTIVITIES.find(([re]) => re.test(title));
  if (hit) return hit[1];
  return title === "Cardio Session" ? "cardio session" : `“${title}”`;
}
export const activityOf = (s: Pick<Session, "activity" | "title">): string => s.activity ?? activityNoun(s.title);

export type SessionSetRow = {
  kind?: SetKind;
  weightKg: number | null;   // ENTERED external load; for a bodyweight set this is added plates, or help below zero (null = none)
  reps: number;
  sec?: number;              // a hold or cardio
  m?: number;                // a carry or cardio
  rpe: number | null;
  est1RM: number | null;     // est-1RM of the effective load (bodyweight base + added, for calisthenics)
  bodyweight: boolean;       // a calisthenics set — its load is bodyweight-derived, not the bar
};

export type SessionExerciseRow = {
  entryId: string;
  exerciseId: string;
  name: string;
  log: LogKind;
  perArm: boolean;
  note?: string;
  superset?: number;
  sets: SessionSetRow[];
  warmups: SessionSetRow[];  // listed, never counted
  topSetKg: number | null;   // load of the heaviest est-1RM set
  topSetReps: number | null;
  best1RM: number | null;
  volumeKg: number;          // Σ weight · armMult · reps (loaded sets only)
  totalReps: number;
};

export type SessionCardioRow = {
  cardioId: string;
  distanceKm: number | null;
  durSec: number;
  paceSecPerKm: number | null;
  avgHrBpm: number | null;
};

export type SessionMuscleShare = { group: MuscleGroup; label: string; share: number };

export type SessionSummary = {
  id: string;
  type: WorkoutType;
  title: string;
  durationMin: number | null;
  notes: string | null;
  exercises: SessionExerciseRow[];
  cardio: SessionCardioRow[];
  totalVolumeKg: number;
  totalSets: number;
  totalReps: number;
  totalDistanceKm: number;   // summed across cardio efforts
  totalCardioSec: number;
  avgPaceSecPerKm: number | null;
  muscles: MuscleWork[];
};

/** What a muscle got, and from which exercises. */
export type MuscleWork = SessionMuscleShare & { sets: number; volumeKg: number; from: { exerciseId: string; sets: number }[] };

/** The sets each muscle gets, most first: a whole one where it does the work, half where it helps, and the weight moved the same way. */
function workOf(exercises: { exerciseId: string; sets: number; volumeKg: number }[]): MuscleWork[] {
  const got = new Map<MuscleGroup, { sets: number; volumeKg: number; from: Map<string, number> }>();
  for (const { exerciseId, sets, volumeKg } of exercises) {
    const def = EXERCISE_BY_ID[exerciseId];
    if (!def || !sets || logKindOf(def) === "cardio") continue;
    const credit = (m: MuscleGroup, part: number) => {
      const w = got.get(m) ?? { sets: 0, volumeKg: 0, from: new Map<string, number>() };
      w.sets += sets * part;
      w.volumeKg += volumeKg * part;
      w.from.set(exerciseId, (w.from.get(exerciseId) ?? 0) + sets * part);
      got.set(m, w);
    };
    for (const m of def.primaryMuscles) credit(m, 1);
    for (const m of def.secondaryMuscles) credit(m, 0.5);
  }
  const all = [...got.values()].reduce((n, w) => n + w.sets, 0);
  return [...got].map(([group, w]) => ({
    group, label: muscleLabel(group), sets: w.sets, share: w.sets / all, volumeKg: w.volumeKg,
    from: [...w.from].map(([exerciseId, sets]) => ({ exerciseId, sets })).sort((a, b) => b.sets - a.sets),
  })).sort((a, b) => b.sets - a.sets);
}
export const muscleSets = (sessions: Session[]): MuscleWork[] =>
  workOf(sessions.flatMap((s) => s.entries.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.length, volumeKg: exerciseRow(e, s.build.bodyweightKg).volumeKg }))));
/** What a routine (or several, put together) will give them. */
export const routineMuscles = (r: Pick<RoutineDef, "exercises">): MuscleWork[] => workOf(r.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets, volumeKg: 0 })));

/** One exercise of a session with everything that's worked out from its sets. */
export function exerciseRow(entry: ExerciseEntry, bodyweightKg: number | null | undefined): SessionExerciseRow {
  const def = EXERCISE_BY_ID[entry.exerciseId];
  const log = logKindOf(def);
  const perArm = def ? isPerArm(def) : false;
  const armMult = def ? perArmFactor(def) : 1;
  const isBw = def?.isBodyweight ?? false;
  // Calisthenics load = bodyweight × leverage (the weight they had that day)
  // plus any belt/vest plates. Bodyweight unknown → base 0 (falls back to reps).
  const bwBase = def ? bodyweightBaseKg(def, bodyweightKg) : 0;
  let volumeKg = 0;
  let totalReps = 0;
  let best1RM: number | null = null;
  let topSetKg: number | null = null;
  let topSetReps: number | null = null;
  // Effective load (kg): bodyweight base + added plates for calisthenics, else the
  // raw entered weight (per-implement — matches how it was logged). Volume tonnage
  // uses the per-arm total; the est-1RM rides the effective load.
  const effOf = (st: SetRecord) => Math.max(0, bwBase + (st.weight?.value ?? 0));
  const rowOf = (st: SetRecord): SessionSetRow => {
    const eff = effOf(st);
    return { kind: st.kind, weightKg: st.weight?.value ?? null, reps: st.reps, sec: st.durationSec, m: st.distanceM, rpe: st.rpe ?? null, est1RM: eff > 0 && st.reps > 0 ? est1RM(eff, st.reps) : null, bodyweight: isBw };
  };
  const sets: SessionSetRow[] = entry.sets.map((st) => {
    const row = rowOf(st);
    const eff = effOf(st);
    const e1 = row.est1RM;
    const movedPerRep = isBw ? eff : eff * armMult;
    totalReps += st.reps;
    volumeKg += movedPerRep * st.reps;
    if (e1 != null && (best1RM == null || e1 > best1RM)) {
      best1RM = e1;
      topSetKg = eff;
      topSetReps = st.reps;
    }
    return row;
  });
  return {
    entryId: entry.id,
    exerciseId: entry.exerciseId,
    name: def?.name ?? entry.exerciseId,
    log,
    perArm,
    note: entry.note,
    superset: entry.superset,
    sets,
    warmups: (entry.warmups ?? []).map(rowOf),
    topSetKg,
    topSetReps,
    best1RM,
    volumeKg,
    totalReps,
  };
}

export function buildSessionSummary(session: Session): SessionSummary {
  const exercises = session.entries.map((e) => exerciseRow(e, session.build.bodyweightKg));

  const cardio: SessionCardioRow[] = (session.cardio ?? []).map((cs) => {
    const durSec = cs.duration.value * 60; // cardio duration canonical = minutes
    const distanceKm = cs.distance?.value ?? null;
    return {
      cardioId: cs.id,
      distanceKm,
      durSec,
      paceSecPerKm: distanceKm != null && distanceKm > 0 ? durSec / distanceKm : null,
      avgHrBpm: cs.avgHr?.value ?? null,
    };
  });

  const totalVolumeKg = exercises.reduce((a, e) => a + e.volumeKg, 0);
  const totalSets = exercises.reduce((a, e) => a + e.sets.length, 0);
  const totalReps = exercises.reduce((a, e) => a + e.totalReps, 0);
  const efforts = cardioOf(session);
  const totalDistanceKm = efforts.reduce((a, c) => a + c.km, 0);
  const totalCardioSec = efforts.reduce((a, c) => a + c.min * 60, 0);

  return {
    id: session.id,
    type: session.type,
    title: session.title,
    durationMin: session.durationMin ?? null,
    notes: session.notes ?? null,
    exercises,
    cardio,
    totalVolumeKg,
    totalSets,
    totalReps,
    totalDistanceKm,
    totalCardioSec,
    avgPaceSecPerKm: totalDistanceKm > 0 ? totalCardioSec / totalDistanceKm : null,
    muscles: muscleSets([session]),
  };
}
