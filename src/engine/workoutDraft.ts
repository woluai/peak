// Peak — a workout while it's being written down: the live one, a past one, or a routine.
// All three are the same list of exercises and sets, so they share these rules. Cells hold
// what was typed, in the unit on screen; `readSet` turns a row into kg, metres and seconds.
// PURE.

import type { CardioSetRecord, ExerciseDef, ExerciseEntry, RoutineExercise, RoutineSet, Session, SetKind, SetRecord, UnitSystem } from "../types";
import { EXERCISE_BY_ID } from "../data/exercises";
import { logKindOf, movedLoadKg, worked } from "../data/exerciseCatalog";
import { carryToM, distanceToKm, fmtClock, kmToDisplay, loadToDisplay, mToCarry, weightToKg } from "../units";
import { uid } from "../utils/id";

export type LiveSet = {
  id: string;
  kind?: SetKind;
  weight: string;                   // the help, on an assisted lift
  reps: string;
  repsTo?: string;                  // the top of the range, in a routine
  rpe: string;
  time?: string;                    // "m:ss"
  dist?: string;                    // m or yd for a carry, km or mi for cardio
  kg?: number;                      // the stored value behind a cell nobody has typed over
  m?: number;
  done: boolean;                    // ticked: gates saving, drives the totals
  targetReps?: number | null;       // what the routine asks for: the top of the range…
  targetRepLow?: number | null;     // …and the bottom
  target?: Pick<RoutineSet, "kg" | "sec" | "m">;
};
export type LiveExercise = {
  id: string;
  exerciseId: string;
  restSec: number;                  // 0 = no timer
  sets: LiveSet[];
  note?: string;
  superset?: number;                // neighbours with the same number are one superset
};
export type Cell = "weight" | "reps" | "repsTo" | "rpe" | "time" | "dist";

export type LogSetInput = { kind?: SetKind; weightKg?: number | null; reps: number; durationSec?: number; distanceM?: number; rpe?: number | null };
export type LogEntryInput = { exerciseId: string; sets: LogSetInput[]; note?: string; superset?: number };
export type LogCardioInput = { distanceKm?: number | null; durationMin: number; avgHr?: number | null };

const defOf = (e: { exerciseId: string }): ExerciseDef | undefined => EXERCISE_BY_ID[e.exerciseId];

// ── Cells ────────────────────────────────────────────────────────────────────
export const numOf = (s: string | undefined): number => {
  const n = parseFloat((s ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

/** Digits fill a clock from the right, so "130" is 1:30. */
export function typeTime(v: string): string {
  const d = v.replace(/\D/g, "").replace(/^0+/, "").slice(0, 6);
  if (!d) return "";
  const p = d.padStart(3, "0");
  return [p.slice(0, -4), p.slice(-4, -2), p.slice(-2)].filter(Boolean).join(":");
}
export const secOf = (time: string | undefined): number => (time ?? "").split(":").reduce((n, x) => n * 60 + (Number(x) || 0), 0);

export const newSet = (over: Partial<LiveSet> = {}): LiveSet => ({ id: uid("lset"), weight: "", reps: "", rpe: "", done: false, ...over });

type Stored = { kg?: number | null; reps?: number | null; sec?: number | null; m?: number | null };
/** Stored values as cell text, keeping the exact numbers behind them. */
export function cellsOf(v: Stored, ex: ExerciseDef | undefined, sys: UnitSystem): Pick<LiveSet, "weight" | "reps" | "time" | "dist" | "kg" | "m"> {
  return {
    weight: v.kg ? String(loadToDisplay(Math.abs(v.kg), sys)) : "",
    kg: v.kg || undefined,
    reps: v.reps ? String(v.reps) : "",
    time: v.sec ? fmtClock(v.sec) : "",
    dist: v.m ? String(logKindOf(ex) === "cardio" ? kmToDisplay(v.m / 1000, sys, 2) : mToCarry(v.m, sys)) : "",
    m: v.m || undefined,
  };
}

/** Types into a cell; the exact number behind it is gone once it's typed over. */
export function typeCell(st: LiveSet, cell: Cell, v: string): LiveSet {
  const n = cell === "time" ? typeTime(v) : v.replace(cell === "reps" || cell === "repsTo" ? /\D/g : /[^\d.,]/g, "").slice(0, 7);
  return { ...st, [cell]: n, ...(cell === "weight" ? { kg: undefined } : cell === "dist" ? { m: undefined } : {}) };
}

/** A row in stored units. Only what its kind of exercise uses is read. */
export function readSet(st: LiveSet, ex: ExerciseDef | undefined, sys: UnitSystem): LogSetInput {
  const log = logKindOf(ex);
  const w = numOf(st.weight), d = numOf(st.dist), rpe = numOf(st.rpe);
  const out: LogSetInput = {
    kind: st.kind,
    weightKg: w > 0 && log !== "cardio" ? st.kg ?? weightToKg(w, sys) * (ex?.assisted ? -1 : 1) : null,
    reps: log === "reps" ? Math.floor(Math.max(0, numOf(st.reps))) : 0,
    rpe: rpe > 0 ? Math.min(10, rpe) : null,
  };
  if (log === "time" || log === "cardio") out.durationSec = secOf(st.time);
  if (log === "distance" || log === "cardio") out.distanceM = d > 0 ? st.m ?? (log === "cardio" ? distanceToKm(d, sys) * 1000 : carryToM(d, sys)) : 0;
  return out;
}

/** Whether a row holds something worth saving. */
export const filled = (st: LiveSet, ex: ExerciseDef | undefined, sys: UnitSystem): boolean => worked(readSet(st, ex, sys));

/** The other unit on every typed cell, without moving the real load. A typed 0 stays: it means no weight. */
export const convertDraft = (list: LiveExercise[], from: UnitSystem, to: UnitSystem): LiveExercise[] =>
  list.map((e) => ({
    ...e,
    sets: e.sets.map((st) => {
      const ex = defOf(e), v = readSet(st, ex, from);
      const c = cellsOf({ kg: v.weightKg, m: v.distanceM }, ex, to);
      return { ...st, ...(v.weightKg ? { weight: c.weight, kg: c.kg } : {}), ...(v.distanceM ? { dist: c.dist, m: c.m } : {}) };
    }),
  }));

// ── Hints: what a blank cell would log ────────────────────────────────────────
export type Hint = Partial<ReturnType<typeof cellsOf>>;

/** The last time an exercise was done, from sessions newest first. */
export function lastTime(exerciseId: string, sessions: Session[]): (ExerciseEntry & { at: string }) | null {
  for (const s of sessions) {
    const e = s.entries.find((x) => x.exerciseId === exerciseId && x.sets.length > 0);
    if (e) return { ...e, at: s.createdAt };
  }
  return null;
}

/** Last time's set for each row: warm-ups against warm-ups, and the last working set again for any extra. */
export function previousSets(sets: LiveSet[], prev: ExerciseEntry | null): (ExerciseEntry["sets"][number] | null)[] {
  let warm = 0, work = 0;
  return sets.map((st) => (st.kind === "warmup" ? prev?.warmups?.[warm++] : prev?.sets[work++]) ?? null);
}

/** Grey values per row: a weight written in the routine, else what you did last time. */
export function hintsFor(e: LiveExercise, prev: ExerciseEntry | null, sys: UnitSystem): Hint[] {
  const ex = defOf(e);
  const last = prev?.sets[prev.sets.length - 1];
  return previousSets(e.sets, prev).map((p, i) => {
    const st = e.sets[i];
    const was = p ?? (st.kind === "warmup" ? undefined : last);
    const own = st.target?.kg != null; // the routine sets the load, so its reps go with it
    return cellsOf({
      kg: st.target?.kg ?? was?.weight?.value,
      reps: (own ? st.targetReps : null) ?? was?.reps ?? st.targetReps,
      sec: st.target?.sec ?? was?.durationSec,
      m: st.target?.m ?? was?.distanceM,
    }, ex, sys);
  });
}

/** Ticking a row logs the numbers it shows, so blank cells take their grey ones. */
export const withHint = (st: LiveSet, h: Hint | undefined): LiveSet =>
  !h ? st : {
    ...st,
    ...(st.weight === "" && h.weight ? { weight: h.weight, kg: h.kg } : {}),
    ...(st.reps === "" && h.reps ? { reps: h.reps } : {}),
    ...(!st.time && h.time ? { time: h.time } : {}),
    ...(!st.dist && h.dist ? { dist: h.dist, m: h.m } : {}),
  };

// ── Exercises and sets ───────────────────────────────────────────────────────
export const newExercise = (exerciseId: string, restSec: number, sets = 1): LiveExercise => ({ id: uid("lex"), exerciseId, restSec, sets: Array.from({ length: sets }, () => newSet()) });

/** One more set like the last one, so only what changed needs typing. */
export function addSet(e: LiveExercise): LiveExercise {
  const last = e.sets[e.sets.length - 1];
  const same = last && last.kind !== "warmup" ? { weight: last.weight, kg: last.kg, reps: last.reps, repsTo: last.repsTo, time: last.time, dist: last.dist, m: last.m, targetReps: last.targetReps, targetRepLow: last.targetRepLow, target: last.target } : {};
  return { ...e, sets: [...e.sets, newSet(same)] };
}

/** Another exercise in the same place: the sets stay, the numbers don't carry over. */
export const swapExercise = (e: LiveExercise, exerciseId: string, restSec: number): LiveExercise => ({
  ...e, exerciseId, restSec,
  sets: e.sets.map((st) => newSet({ id: st.id, kind: st.kind, targetReps: st.targetReps, targetRepLow: st.targetRepLow })),
});

/** Swaps only what's left to do: ticked sets stay under the old exercise. */
export function swapRest(list: LiveExercise[], id: string, exerciseId: string, restSec: number, cells: Pick<LiveSet, "weight" | "reps">): LiveExercise[] {
  return list.flatMap((e) => {
    if (e.id !== id) return [e];
    const done = e.sets.filter((st) => st.done), open = e.sets.filter((st) => !st.done);
    const next: LiveExercise = { ...e, exerciseId, restSec, sets: (open.length ? open : [newSet()]).map((st) => newSet({ kind: st.kind, targetReps: st.targetReps, targetRepLow: st.targetRepLow, ...cells })) };
    return done.length ? [{ ...e, sets: done }, { ...next, id: uid("lex") }] : [next];
  });
}

/** Puts sets that are done already into a live workout. They fill the exercise's own empty rows first, then follow them; one that isn't in it goes last. */
export function addDone(list: LiveExercise[], entries: LogEntryInput[], sys: UnitSystem, restFor: (exerciseId: string) => number): LiveExercise[] {
  return fromEntries(toRecords(entries), sys).reduce((l, { sets, ...e }) => {
    const at = l.map((x) => x.exerciseId).lastIndexOf(e.exerciseId);
    if (at < 0) return [...l, { ...e, restSec: restFor(e.exerciseId), sets }];
    const more = [...sets], empty = (st: LiveSet) => !st.done && st.kind !== "warmup" && !st.weight && !st.reps && !st.time && !st.dist;
    const rows = l[at].sets.map((st) => (more.length && empty(st) ? { ...more.shift()!, id: st.id, kind: st.kind, targetReps: st.targetReps, targetRepLow: st.targetRepLow, target: st.target } : st));
    return l.map((x, i) => (i === at ? { ...x, sets: [...rows, ...more] } : x));
  }, list);
}

/** The same movement on other equipment, where nothing is being lifted right now (a live workout swaps instead). A routine
 *  keeps its reps, but its weights were for the old one. In a workout that's done, only what it was done with was wrong. */
export const switchGear = (e: LiveExercise, exerciseId: string, mode: "plan" | "past"): LiveExercise => ({
  ...e, exerciseId,
  sets: mode === "past" ? e.sets : e.sets.map((st) => ({ ...st, weight: "", kg: undefined, target: undefined })),
});

/** The Set column: W a warm-up, D a drop set, F one taken to failure, else its number among the working sets. */
export function setMarks(sets: { kind?: SetKind }[]): string[] {
  let n = 0;
  return sets.map(({ kind }) => (kind === "warmup" ? "W" : (n++, kind === "drop" ? "D" : kind === "failure" ? "F" : String(n))));
}

/** The same in words: "set 2", "warm-up", "drop set". */
export const markName = (mark: string): string => ({ W: "warm-up", D: "drop set", F: "set to failure" })[mark] ?? `set ${mark}`;

/** What a set adds to the volume: load moved × reps, both arms and the body's share included. */
export const volumeOf = (v: LogSetInput, ex: ExerciseDef | undefined, bodyweightKg: number | null): number =>
  ex && v.reps > 0 ? movedLoadKg(ex, v.weightKg ?? 0, bodyweightKg) * v.reps : 0;

/** Sets that will be saved out of all there are, and what they moved. Warm-ups aside. */
export function tally(list: LiveExercise[], sys: UnitSystem, bodyweightKg: number | null, doneOnly: boolean): { done: number; all: number; volumeKg: number } {
  const out = { done: 0, all: 0, volumeKg: 0 };
  for (const e of list) for (const st of e.sets) {
    if (st.kind === "warmup") continue;
    out.all++;
    if ((doneOnly && !st.done) || !filled(st, defOf(e), sys)) continue;
    out.done++;
    out.volumeKg += volumeOf(readSet(st, defOf(e), sys), defOf(e), bodyweightKg);
  }
  return out;
}

/** What's ticked of an exercise so far, warm-ups aside, to hold against an objective. */
export const doneSets = (list: LiveExercise[], exerciseId: string, sys: UnitSystem): { kg: number | null; reps: number }[] =>
  list.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter((st) => st.done && st.kind !== "warmup").map((st) => {
    const v = readSet(st, defOf(e), sys);
    return { kg: v.weightKg ?? null, reps: v.reps };
  }));

/** Ticks every row that has something to log, grey numbers included. */
export const tickAll = (list: LiveExercise[], sessions: Session[], sys: UnitSystem): LiveExercise[] =>
  list.map((e) => {
    const hints = hintsFor(e, lastTime(e.exerciseId, sessions), sys);
    return { ...e, sets: e.sets.map((st, i) => { const full = withHint(st, hints[i]); return !st.done && filled(full, defOf(e), sys) ? { ...full, done: true } : st; }) };
  });

// ── In and out ───────────────────────────────────────────────────────────────
const byRow = (e: ExerciseEntry) => [...(e.warmups ?? []).map((x) => ({ ...x, kind: "warmup" as const })), ...e.sets];

/** A logged workout, to correct. */
export const fromEntries = (entries: ExerciseEntry[], sys: UnitSystem): LiveExercise[] =>
  entries.map((e) => ({
    id: uid("lex"), exerciseId: e.exerciseId, restSec: 0, note: e.note, superset: e.superset,
    sets: byRow(e).map((x) => newSet({ ...cellsOf({ kg: x.weight?.value, reps: x.reps, sec: x.durationSec, m: x.distanceM }, defOf(e), sys), kind: x.kind, rpe: x.rpe != null ? String(x.rpe) : "", done: true })),
  }));

/** What gets saved: every row that holds something, or only the ticked ones. */
export const toEntries = (list: LiveExercise[], sys: UnitSystem, doneOnly: boolean): LogEntryInput[] =>
  tidySupersets(list.map((e) => ({
    exerciseId: e.exerciseId, note: e.note?.trim() || undefined, superset: e.superset,
    sets: e.sets.filter((st) => (st.done || !doneOnly) && filled(st, defOf(e), sys)).map((st) => readSet(st, defOf(e), sys)),
  })).filter((e) => e.sets.length > 0));

/** What was typed as what is kept: warm-ups apart from the sets that count. */
export const toRecords = (entries: LogEntryInput[]): ExerciseEntry[] => entries.map((e) => {
  const keep = (warm: boolean): SetRecord[] => e.sets.filter((st) => (st.kind === "warmup") === warm).map((st, i) => ({
    id: uid("set"), seq: i, kind: st.kind,
    weight: st.weightKg != null ? { value: st.weightKg, unit: "kg" } : null,
    reps: st.reps, durationSec: st.durationSec || undefined, distanceM: st.distanceM || undefined,
    rpe: st.rpe ?? null, restSec: null, targetHit: null,
  }));
  const warmups = keep(true);
  return { id: uid("entry"), exerciseId: e.exerciseId, sets: keep(false), ...(warmups.length ? { warmups } : {}), note: e.note, superset: e.superset };
});

export const toCardio = (cardio: LogCardioInput[] | undefined): CardioSetRecord[] | undefined => cardio?.length ? cardio.map((c, i) => ({
  id: uid("cardio"), seq: i,
  distance: c.distanceKm != null ? { value: c.distanceKm, unit: "km" } : null,
  duration: { value: c.durationMin, unit: "min" },
  avgHr: c.avgHr != null ? { value: c.avgHr, unit: "bpm" } : null,
  targetHit: null,
})) : undefined;

/** A routine's exercise, ready to do. */
export const fromRoutine = (r: RoutineExercise, restSec: number): LiveExercise => ({
  id: uid("lex"), exerciseId: r.exerciseId, restSec, note: r.note, superset: r.superset,
  sets: (r.plan?.length ? r.plan : Array.from({ length: Math.max(1, r.sets) }, (): RoutineSet => ({ repLow: r.repLow, repHigh: r.repHigh }))).map((p) =>
    newSet({
      kind: p.kind, targetRepLow: p.repLow ?? null, targetReps: p.repHigh ?? p.repLow ?? null,
      target: p.kg != null || p.sec != null || p.m != null ? { kg: p.kg, sec: p.sec, m: p.m } : undefined,
    })),
});

/** A workout's shape as a routine: sets, kinds, rest, notes and rep targets. A weight is written only
 *  where the routine already had one, and becomes what was lifted. */
export function toRoutine(e: LiveExercise, sys: UnitSystem): RoutineExercise {
  const plan = e.sets.map((st): RoutineSet => ({
    kind: st.kind,
    kg: st.target?.kg != null ? (st.done && readSet(st, defOf(e), sys).weightKg) || st.target.kg : undefined,
    repLow: st.targetRepLow ?? undefined,
    repHigh: st.targetReps ?? undefined,
    sec: st.target?.sec, m: st.target?.m,
  }));
  const work = plan.filter((p) => p.kind !== "warmup");
  const { repLow, repHigh } = work[0] ?? {};
  const plain = plan.every((p) => !p.kind && p.kg == null && p.sec == null && p.m == null && p.repLow === repLow && p.repHigh === repHigh);
  return { exerciseId: e.exerciseId, sets: Math.max(1, work.length), repLow, repHigh, restSec: e.restSec, ...(plain ? {} : { plan }), note: e.note?.trim() || undefined, superset: e.superset };
}

/** A logged workout's shape, to do again or keep as a routine. */
export const routineFrom = (entries: ExerciseEntry[], restFor: (exerciseId: string) => number): RoutineExercise[] =>
  fromEntries(entries, "metric").map((e) => toRoutine({ ...e, restSec: restFor(e.exerciseId) }, "metric"));

/** A routine's targets as cells to type in, for the builder… */
export const targetsToCells = (e: LiveExercise, sys: UnitSystem): LiveExercise => ({
  ...e,
  sets: e.sets.map((st) => ({
    ...st, ...cellsOf({ ...st.target, reps: st.targetRepLow ?? st.targetReps }, defOf(e), sys),
    repsTo: st.targetReps != null && st.targetReps !== st.targetRepLow && st.targetRepLow != null ? String(st.targetReps) : "",
  })),
});
/** …and back. A blank cell means the same as the row above, or as last time when that's blank too. */
export const cellsToTargets = (e: LiveExercise, sys: UnitSystem): LiveExercise => ({
  ...e,
  sets: e.sets.map((_, i) => {
    const st = withHint(e.sets[i], above(e.sets, i));
    const v = readSet(st, defOf(e), sys);
    const to = Math.floor(numOf(st.repsTo || (st.reps === e.sets[i].reps ? "" : above(e.sets, i).repsTo)));
    const target = { kg: v.weightKg || undefined, sec: v.durationSec || undefined, m: v.distanceM || undefined };
    return { ...e.sets[i], targetRepLow: v.reps || null, targetReps: Math.max(v.reps, to) || null, target: target.kg != null || target.sec != null || target.m != null ? target : undefined };
  }),
});
/** The nearest typed value above a row, cell by cell, warm-ups and working sets apart. */
export function above(sets: LiveSet[], i: number): Hint & { repsTo?: string } {
  const up = sets.slice(0, i).reverse().filter((x) => (x.kind === "warmup") === (sets[i].kind === "warmup"));
  const w = up.find((x) => x.weight !== ""), r = up.find((x) => x.reps !== ""), d = up.find((x) => x.dist);
  return { weight: w?.weight, kg: w?.kg, reps: r?.reps, repsTo: r?.repsTo, time: up.find((x) => x.time)?.time, dist: d?.dist, m: d?.m };
}

// ── Order and supersets ──────────────────────────────────────────────────────
type Grouped = { superset?: number };
/** Numbers each run of neighbours afresh; one exercise on its own is no superset. */
export function tidySupersets<T extends Grouped>(list: T[]): T[] {
  let n = 0;
  return list.map((x, i) => {
    const with_ = (y?: T) => y != null && x.superset != null && y.superset === x.superset;
    if (!with_(list[i - 1])) n += with_(list[i + 1]) ? 1 : 0;
    const superset = with_(list[i - 1]) || with_(list[i + 1]) ? n : undefined;
    return superset === x.superset ? x : { ...x, superset };
  });
}

/** Puts an exercise at `at`, counted without it. Dropped inside a superset it joins; away from its own it leaves. */
export function moveExercise(list: LiveExercise[], id: string, at: number): LiveExercise[] {
  const item = list.find((e) => e.id === id);
  if (!item) return list;
  const rest = list.filter((e) => e !== item);
  const [a, b] = [rest[at - 1]?.superset, rest[at]?.superset];
  const superset = a != null && a === b ? a : item.superset != null && (a === item.superset || b === item.superset) ? item.superset : undefined;
  return tidySupersets([...rest.slice(0, at), { ...item, superset }, ...rest.slice(at)]);
}

const endOf = (list: LiveExercise[], n: number) => list.reduce((k, e, i) => (e.superset === n ? i + 1 : k), 0);

/** Pairs two exercises; the second moves up beside the first (or beside its group). */
export function joinSuperset(list: LiveExercise[], id: string, withId: string): LiveExercise[] {
  const a = list.find((e) => e.id === id), b = list.find((e) => e.id === withId);
  if (!a || !b || a === b) return list;
  const [host, guest] = a.superset == null && b.superset != null ? [b, a] : [a, b];
  const n = host.superset ?? 1 + Math.max(0, ...list.map((e) => e.superset ?? 0));
  const rest = list.filter((e) => e !== guest).map((e) => (e === host ? { ...e, superset: n } : e));
  const at = endOf(rest, n);
  return tidySupersets([...rest.slice(0, at), { ...guest, superset: n }, ...rest.slice(at)]);
}
export function leaveSuperset(list: LiveExercise[], id: string): LiveExercise[] {
  const item = list.find((e) => e.id === id);
  if (item?.superset == null) return list;
  const rest = list.filter((e) => e !== item);
  const at = endOf(rest, item.superset);
  return tidySupersets([...rest.slice(0, at), { ...item, superset: undefined }, ...rest.slice(at)]);
}

/** Where to go after ticking a set, and whether to rest first: a superset rests at the end of its round,
 *  and a drop set follows straight on. */
export function afterSet(list: LiveExercise[], id: string): { next: LiveExercise | null; rest: boolean } {
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return { next: null, rest: false };
  const group = list[i].superset == null ? [list[i]] : list.filter((e) => e.superset === list[i].superset);
  const done = (e: LiveExercise) => e.sets.filter((st) => st.done).length;
  const open = (e: LiveExercise) => e.sets.some((st) => !st.done);
  if (list[i].sets.find((st) => !st.done)?.kind === "drop") return { next: list[i], rest: false };
  const partner = group.slice(group.indexOf(list[i]) + 1).find((e) => open(e) && done(e) < done(list[i]));
  if (partner) return { next: partner, rest: false };
  const round = group.filter(open).sort((a, b) => done(a) - done(b))[0];
  const next = round ?? [...list.slice(i + 1), ...list.slice(0, i)].find(open) ?? null;
  return { next, rest: next != null };
}

// ── The bar ──────────────────────────────────────────────────────────────────
/** Sets to warm up with before a weight: 40, 60 and 80% of it, never below the bar. In the unit on screen. */
export function warmupLoads(top: number, bar: number, step: number): { weight: number; reps: number }[] {
  const out: { weight: number; reps: number }[] = [];
  for (const [part, reps] of [[0.4, 8], [0.6, 5], [0.8, 3]]) {
    const weight = Math.max(bar, Math.round((top * part) / step) * step);
    if (weight > (out[out.length - 1]?.weight ?? 0) && weight < top) out.push({ weight, reps });
  }
  return out;
}

const PLATES = { metric: [25, 20, 15, 10, 5, 2.5, 1.25], imperial: [45, 35, 25, 10, 5, 2.5] };
/** The plates for each side, biggest first. `off` is what they can't make up, below zero when the bar is already too heavy. */
export function platesFor(weight: number, bar: number, sys: UnitSystem): { each: number[]; off: number } {
  const each: number[] = [];
  let side = (weight - bar) / 2;
  for (const p of PLATES[sys]) for (; side >= p - 1e-6; side -= p) each.push(p);
  return { each, off: Math.round(side * 200) / 100 };
}
