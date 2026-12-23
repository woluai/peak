// Peak — one exercise over time: every time it was done, what its charts plot, and its records. PURE.

import type { LogKind, Session } from "../types";
import { activityOf, cardioOf, exerciseRow, type SessionSetRow } from "./sessionDetail";

export type Effort = {
  id: string;                // the session's
  at: string;
  title: string;
  note?: string;
  sets: SessionSetRow[];
  warmups: SessionSetRow[];
  volumeKg: number;
};

/** Every time an exercise was done, newest first. Done twice in one session, it counts as one. */
export const effortsOf = (exerciseId: string, sessions: Session[]): Effort[] =>
  sessions.flatMap((s) => {
    const rows = s.entries.filter((e) => e.exerciseId === exerciseId).map((e) => exerciseRow(e, s.build.bodyweightKg));
    const sets = rows.flatMap((r) => r.sets);
    if (!sets.length) return [];
    return [{
      id: s.id, at: s.createdAt, title: s.title, sets, warmups: rows.flatMap((r) => r.warmups),
      note: rows.map((r) => r.note).filter(Boolean).join("\n") || undefined,
      volumeKg: rows.reduce((n, r) => n + r.volumeKg, 0),
    }];
  });

/** Every effort like one cardio effort: the same activity over about the same distance, or any without one. */
export function effortsLike(id: string, sessions: Session[]): { noun: string; km: number; efforts: Effort[] } | null {
  const from = sessions.find((s) => cardioOf(s).some((c) => c.id === id));
  if (!from) return null;
  const noun = activityOf(from), { km } = cardioOf(from).find((c) => c.id === id)!;
  const like = (x: number) => (km > 0 ? Math.abs(x - km) / km < 0.12 : !(x > 0));
  return {
    noun, km,
    efforts: sessions.filter((s) => activityOf(s) === noun).flatMap((s) => {
      const sets = cardioOf(s).filter((c) => !c.exerciseId && like(c.km)).map((c): SessionSetRow => ({ weightKg: null, reps: 0, sec: c.min * 60, m: c.km * 1000 || undefined, rpe: null, est1RM: null, bodyweight: false }));
      return sets.length ? [{ id: s.id, at: s.createdAt, title: s.title, sets, warmups: [], volumeKg: 0 }] : [];
    }),
  };
}

const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), 0);
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);

// ── Records ──────────────────────────────────────────────────────────────────
type Tried = Pick<SessionSetRow, "weightKg" | "reps" | "est1RM" | "sec">;
export type Bests = { e1: number; reps: number; sec: number };
export const NO_BESTS: Bests = { e1: 0, reps: 0, sec: 0 };
export const bestsWith = (was: Bests, sets: Tried[]): Bests => ({
  e1: Math.max(was.e1, max(sets.map((s) => s.est1RM ?? 0))),
  reps: Math.max(was.reps, max(sets.map((s) => (s.weightKg ? 0 : s.reps)))),
  sec: Math.max(was.sec, max(sets.map((s) => s.sec ?? 0))),
});

export type Beat = { i: number; kind: "est1rm" | "reps" | "hold"; value: number; was: number };
/** The set that beats everything before it, if one does: the best estimated max, the most reps when no
 *  set had a weight, or the longest hold. The first time an exercise is done is no record. */
export function beats(sets: Tried[], was: Bests, log: LogKind): Beat | null {
  if (!sets.length || (log !== "reps" && log !== "time")) return null;
  const kind = log === "time" ? "hold" : sets.some((s) => s.weightKg) ? "est1rm" : "reps";
  const value = (s: Tried) => (kind === "hold" ? s.sec ?? 0 : kind === "reps" ? s.reps : s.est1RM ?? 0);
  const prior = kind === "hold" ? was.sec : kind === "reps" ? was.reps : was.e1;
  const i = sets.reduce((k, s, j) => (value(s) > value(sets[k]) ? j : k), 0);
  return prior > 0 && value(sets[i]) > prior + (kind === "est1rm" ? 0.5 : 0) ? { i, kind, value: value(sets[i]), was: prior } : null;
}

/** The efforts that set a record when they were done. */
export function recordsIn(efforts: Effort[], log: LogKind): Set<string> {
  const out = new Set<string>();
  let was = NO_BESTS;
  for (const e of [...efforts].reverse()) {
    if (beats(e.sets, was, log)) out.add(e.id);
    was = bestsWith(was, e.sets);
  }
  return out;
}

// ── What the charts plot ─────────────────────────────────────────────────────
export type Metric = { name: string; best: string; unit: "kg" | "reps" | "sec" | "m" | "km" | "pace"; of: (e: Effort) => number; lower?: boolean };
const heaviest: Metric = { name: "Heaviest", best: "Heaviest", unit: "kg", of: (e) => max(e.sets.map((s) => s.weightKg ?? 0)) };
const km = (e: Effort) => sum(e.sets.map((s) => s.m ?? 0)) / 1000;
const secs = (e: Effort) => sum(e.sets.map((s) => s.sec ?? 0));
const METRICS: Record<LogKind, Metric[]> = {
  reps: [
    { name: "Est. 1RM", best: "Best est. 1RM", unit: "kg", of: (e) => max(e.sets.map((s) => s.est1RM ?? 0)) },
    heaviest,
    { name: "Volume", best: "Most volume", unit: "kg", of: (e) => e.volumeKg },
    { name: "Reps", best: "Most reps", unit: "reps", of: (e) => max(e.sets.map((s) => s.reps)) },
  ],
  time: [{ name: "Longest", best: "Longest", unit: "sec", of: (e) => max(e.sets.map((s) => s.sec ?? 0)) }, { name: "Total time", best: "Most in one workout", unit: "sec", of: secs }, heaviest],
  distance: [heaviest, { name: "Farthest", best: "Farthest", unit: "m", of: (e) => max(e.sets.map((s) => s.m ?? 0)) }, { name: "Total distance", best: "Most in one workout", unit: "m", of: (e) => km(e) * 1000 }],
  cardio: [{ name: "Distance", best: "Farthest", unit: "km", of: km }, { name: "Time", best: "Longest", unit: "sec", of: secs }, { name: "Pace", best: "Fastest", unit: "pace", of: (e) => (km(e) > 0 ? secs(e) / km(e) : 0), lower: true }],
};
/** The ones with something to show, the most telling first. An unloaded lift is about its reps. */
export function metricsFor(log: LogKind, efforts: Effort[]): Metric[] {
  const loaded = efforts.some((e) => e.sets.some((s) => s.weightKg));
  const has = METRICS[log].filter((m) => efforts.some((e) => m.of(e) > 0));
  return log === "reps" && !loaded ? has.filter((m) => m.name === "Reps" || m.name === "Volume").reverse() : has;
}

/** The time a number was at its best, the first one when it was matched later. */
export const bestOf = (m: Metric, efforts: Effort[]): { value: number; effort: Effort } | null =>
  [...efforts].reverse().reduce<{ value: number; effort: Effort } | null>((best, effort) => {
    const value = m.of(effort);
    return value > 0 && (!best || (m.lower ? value < best.value : value > best.value)) ? { value, effort } : best;
  }, null);

/** The heaviest set for each number of reps, leaving out any that a longer set matches or beats. */
export function repBests(efforts: Effort[]): { reps: number; kg: number; at: string; id: string }[] {
  const sets = efforts.flatMap((e) => e.sets.filter((s) => (s.weightKg ?? 0) > 0 && s.reps > 0).map((s) => ({ reps: s.reps, kg: s.weightKg!, at: e.at, id: e.id })));
  sets.sort((a, b) => b.reps - a.reps || b.kg - a.kg || a.at.localeCompare(b.at));
  let top = 0;
  return sets.filter((s) => s.kg > top && (top = s.kg)).reverse();
}
