// Data migration / normalization helpers. Pure transforms run on load and at
// capture time — no React, no store state.

import { emptyPeakData, DATA_VERSION } from "../defaults";
import { ageYearsFrom, compositionSnapshotFrom } from "../engine";
import { EXERCISE_BY_ID } from "./exercises";
import type { PeakData, BuildSnapshot, CompositionSnapshot, MeasureId, Measurement, Session, SetRecord } from "../types";

/** Help on an assisted lift is stored below zero; older logs wrote it as a plain weight. */
const help = (st: SetRecord): SetRecord => ((st.weight?.value ?? 0) > 0 ? { ...st, weight: { value: -st.weight!.value, unit: "kg" } } : st);
const withHelp = (s: Session): Session =>
  s.entries.some((e) => EXERCISE_BY_ID[e.exerciseId]?.assisted)
    ? { ...s, entries: s.entries.map((e) => (EXERCISE_BY_ID[e.exerciseId]?.assisted ? { ...e, sets: e.sets.map(help) } : e)) }
    : s;

// Migrate / reconcile: this is a fresh v3 model, so any older/missing doc resets
// to an empty v3 document (the old v1 prototype lived under a different storage
// key, so no real user data is destroyed).
export function reconcile(loaded: Partial<PeakData> | null): PeakData {
  const base = emptyPeakData();
  if (!loaded || (loaded.version ?? 0) < DATA_VERSION || !loaded.schema) return base;
  return {
    ...base, ...loaded,
    sessions: (loaded.sessions ?? []).map(withHelp),
    measurements: loaded.measurements ?? firstWeighIn(loaded.biometric?.latestComposition),
    settings: { ...base.settings, ...loaded.settings },
    foodPlan: { ...base.foodPlan, ...loaded.foodPlan },
  } as PeakData;
}

/** A backup file's text as a log, or null when it isn't one. */
export function readBackup(text: string): PeakData | null {
  try {
    const d = JSON.parse(text) as Partial<PeakData> | null;
    const whole = d?.schema?.spec === "peak-data-v3" && (d.version ?? 0) >= DATA_VERSION && !!d.biometric?.build && Array.isArray(d.sessions) && d.sessions.every((s) => Date.parse(s?.createdAt) > 0 && Array.isArray(s.entries));
    return whole ? reconcile(d) : null;
  } catch {
    return null; // not JSON, or cut short
  }
}

/** The weight on file from before weigh-ins were kept, as the first of them. */
const firstWeighIn = (c: CompositionSnapshot | null | undefined): Measurement[] =>
  c?.bodyweight ? [{ id: "body_first", at: c.measuredAt, values: { weight: c.bodyweight.value, ...(c.bodyFatPct ? { fat: c.bodyFatPct.value } : {}) } }] : [];

/** Carries the newest weight and body fat over to the profile the engine reads. */
export function withBody(d: PeakData): PeakData {
  if (!d.biometric) return d;
  const latest = (id: MeasureId) => d.measurements.find((m) => m.values[id] != null);
  const weighed = latest("weight");
  if (!weighed) return d;
  const kg = weighed.values.weight!, fat = latest("fat")?.values.fat ?? null;
  const build = { ...d.biometric.build, bodyweightKg: kg, bodyFatPct: fat };
  return { ...d, biometric: { ...d.biometric, build, latestComposition: compositionSnapshotFrom(kg, fat, build, { asOf: weighed.at, method: fat != null ? "bia" : "none" }) } };
}

/** The body on a date: the last weigh-in by then, else the weight on file. */
export function buildOn(d: PeakData, at: string): BuildSnapshot {
  const { build, latestComposition } = d.biometric!;
  const kg = d.measurements.find((m) => m.at <= at && m.values.weight != null)?.values.weight;
  const then = snapshotBuild(build, latestComposition, at);
  return kg != null ? { ...then, bodyweightKg: kg } : then;
}

// Build the immutable BuildSnapshot from stored covariates, refreshing the derived
// ageYears + capturedAt at the moment of capture (birthDate is the source of truth).
export function snapshotBuild(build: BuildSnapshot, comp: CompositionSnapshot | null, at: string): BuildSnapshot {
  return {
    ...build,
    ageYears: ageYearsFrom(build.birthDate, at),
    bodyweightKg: comp?.bodyweight?.value ?? build.bodyweightKg,
    bodyFatPct: comp?.bodyFatPct?.value ?? build.bodyFatPct,
    ffmi: comp?.ffmi?.value ?? build.ffmi,
    capturedAt: at,
  };
}
