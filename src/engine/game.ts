// Stats and ranks (docs/VISION.md → "Self-improvement as a game").
//
//   rank  what the body can do: a stat's 0–100 score, cut into E D C B A S
//
// Ranks are the whole game: there are no levels, points or XP. PURE given (data, now).
// A rank is never stored, so it can't drift from the score. What the plan asked of a
// session and the objectives it met are stored on it (`award`), so editing the plan
// later can't change what a past session was.

import type { BuildSnapshot, DimensionId, ExerciseEntry, LeafId, LeafScore, Objective, PeakData, Projection, RoutineDef, Session, SessionAward, UnitSystem, WeeklyPlan, WeeklyPlanItem, WorkoutType } from "../types";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { lookupCohortDist } from "../data/distributions";
import { EXERCISE_BY_ID } from "../data/exercises";
import { logKindOf } from "../data/exerciseCatalog";
import { ROUTINE_BY_ID } from "../data/routines";
import { KG_PER_LB } from "../units";
import { localDayKey } from "../utils/date";
import { buildCohort } from "./cohort";
import { est1RM } from "./math";
import { getHeadlineAndDimensions, recomputeAll } from "./index";
import { projectToTarget } from "./projection";
import { liftRanks, type LiftRank } from "./ranks";
import { peakScoreFromPercentile, rawAtScore } from "./score";
import { mondayIndex } from "./weeklyPlan";

const DAY_MS = 86_400_000;

// ── Ranks ───────────────────────────────────────────────────────────────────
export type Letter = "E" | "D" | "C" | "B" | "A" | "S";
/** The cuts match the six steps of the capability ramp, so a colour and a letter agree. */
export const GRADES: { g: Letter; from: number }[] = [
  { g: "E", from: 0 }, { g: "D", from: 20 }, { g: "C", from: 40 }, { g: "B", from: 55 }, { g: "A", from: 70 }, { g: "S", from: 85 },
];
export const stepOf = (score: number): number => GRADES.reduce((k, x, i) => (score >= x.from ? i : k), 0);
export const gradeOf = (score: number): Letter => GRADES[stepOf(score)].g;
/** The next rank up, or null at S. */
export const nextGrade = (score: number) => GRADES[stepOf(score) + 1] ?? null;
/** A rank test opens this close to the next rank, so nobody tries a lift they aren't near. */
export const TEST_OPENS_WITHIN = 3;

// ── Stats ────────────────────────────────────────────────────────────────────
export type StatId = "strength" | "power" | "endurance" | "stamina" | "speed" | "mobility";
export type StatDef = { id: StatId; name: string; means: string; dimension: DimensionId; tests: LeafId[] };
/** Physical ability only: body composition is not an ability, so it gets no rank.
 *  Shoulder mobility is left out until its norms are fixed: S would take 193°. */
export const STATS: StatDef[] = [
  { id: "strength", name: "Strength", means: "How much you can lift once.", dimension: "strength", tests: ["strength.bench_1rm", "strength.squat_1rm", "strength.deadlift_1rm", "strength.ohp_1rm"] },
  { id: "power", name: "Power", means: "How explosive you are.", dimension: "power", tests: ["power.vertical_jump", "power.broad_jump", "power.med_ball_throw"] },
  { id: "endurance", name: "Endurance", means: "How many you can do.", dimension: "muscular_endurance", tests: ["muscular_endurance.pushups_max", "muscular_endurance.pullups_max", "muscular_endurance.squats_bw", "muscular_endurance.plank"] },
  { id: "stamina", name: "Stamina", means: "How long you can keep going.", dimension: "aerobic", tests: ["aerobic.5k", "aerobic.mile", "aerobic.10k", "aerobic.half_marathon", "aerobic.marathon"] },
  { id: "speed", name: "Speed", means: "How fast you are flat out.", dimension: "anaerobic", tests: ["anaerobic.400m", "anaerobic.sprint_repeats", "anaerobic.max_effort_60s"] },
  { id: "mobility", name: "Mobility", means: "How far you can move.", dimension: "mobility", tests: ["mobility.spine", "mobility.hip", "mobility.ankle"] },
];
export const STAT_BY_ID = Object.fromEntries(STATS.map((s) => [s.id, s])) as Record<StatId, StatDef>;
export const statOfLeaf = (leafId: LeafId): StatDef | null => STATS.find((s) => s.dimension === LEAF_BY_ID[leafId]?.dimension) ?? null;
/** The stat a kind of workout trains, for the word beside an objective. */
export const STAT_OF_TYPE: Record<WorkoutType, StatId | null> = { Gym: "strength", Cardio: "stamina", Mobility: "mobility", Sport: null };

export type Standing = { overall: number | null; stats: Record<StatId, number | null> };
const to100 = (v: number | null | undefined): number | null => (v == null ? null : Math.round(v * 100));

export function standing(data: PeakData): Standing {
  const { headline, dimensions } = getHeadlineAndDimensions(data);
  const of = (d: DimensionId) => to100(dimensions.find((x) => x.dimension === d)?.peakScore);
  return { overall: to100(headline.peakScore), stats: Object.fromEntries(STATS.map((s) => [s.id, of(s.dimension)])) as Standing["stats"] };
}

/** The data as it stood on a date: a real recompute over only what had been logged by then. */
export const dataAt = (data: PeakData, date: string): PeakData =>
  recomputeAll(
    { ...data, sessions: data.sessions.filter((s) => s.createdAt <= date), benchmarkResults: data.benchmarkResults.filter((r) => r.performedAt <= date) },
    date,
  );

export type TimelinePoint = { date: string; weeksAgo: number; standing: Standing };
/** Weekly standings, oldest first, ending now. */
export function timeline(data: PeakData, now: string, weeks = 8): TimelinePoint[] {
  return Array.from({ length: weeks + 1 }, (_, i) => {
    const weeksAgo = weeks - i;
    const date = new Date(Date.parse(now) - weeksAgo * 7 * DAY_MS).toISOString();
    return { date, weeksAgo, standing: weeksAgo ? standing(dataAt(data, date)) : standing(data) };
  });
}

/** When a stat reaches the next rank at its recent pace, or null without a real trend. */
export function gradeWindow(points: TimelinePoint[], id: StatId, now: string): { low: Date; high: Date } | null {
  const score = points[points.length - 1]?.standing.stats[id];
  const next = score == null ? null : nextGrade(score);
  if (!next) return null;
  const history = points.flatMap((p) => {
    const v = p.standing.stats[id];
    return v == null ? [] : [{ at: p.date, percentileRaw: null, cappedPercentile: null, normalizedValue: v / 100 }];
  });
  const proj = projectToTarget(history, next.from / 100, { asOf: now });
  if (proj.state !== "ok" || proj.etaWeeks.high > 52) return null; // a year out is a guess, not a date
  const at = (weeks: number) => new Date(Date.parse(now) + weeks * 7 * DAY_MS);
  return { low: at(proj.etaWeeks.low), high: at(proj.etaWeeks.high) };
}

/** How long until one result reaches its next rank at its recent pace. */
export function toNextRank(leaf: LeafScore | undefined): Projection {
  const next = nextGrade(to100(leaf?.peakScore) ?? 0);
  const history = (leaf?.history ?? []).map((p) => ({ at: p.at, percentileRaw: null, cappedPercentile: null, normalizedValue: peakScoreFromPercentile(p.percentileRaw) ?? undefined }));
  return projectToTarget(history, (next?.from ?? 100) / 100);
}

// ── What moved ───────────────────────────────────────────────────────────────
/** Standing without one session or test, and with it. */
export function whatMoved(data: PeakData, id: string, now: string): { before: Standing; after: Standing } {
  const without = { ...data, sessions: data.sessions.filter((s) => s.id !== id), benchmarkResults: data.benchmarkResults.filter((r) => r.id !== id) };
  return { before: standing(recomputeAll(without, now)), after: standing(data) };
}

/** The lifts one session gave a rank or a better letter, the best first. `was` is null for a lift ranked for the first time. */
export function newRanks(data: PeakData, sessionId: string, now: string): { is: LiftRank; was: LiftRank | null }[] {
  const without = liftRanks({ ...data, sessions: data.sessions.filter((s) => s.id !== sessionId) }, now);
  return Object.values(liftRanks(data, now))
    .map((is) => ({ is, was: without[is.exerciseId] ?? null }))
    .filter(({ is, was }) => !was || stepOf(is.score) > stepOf(was.score))
    .sort((a, b) => b.is.score - a.is.score);
}

export type Raise = { id: string; kind: "session" | "test"; title: string; at: string; delta: number };
/** What each recent session or test did to a stat at the time it was logged, newest first. */
export function recentRaises(data: PeakData, id: StatId, now: string, days = 14): Raise[] {
  const since = new Date(Date.parse(now) - days * DAY_MS).toISOString();
  const events = [
    ...data.sessions.map((s) => ({ id: s.id, kind: "session" as const, title: s.title, at: s.createdAt })),
    ...data.benchmarkResults.map((r) => ({ id: r.id, kind: "test" as const, title: `${LEAF_BY_ID[r.leafId]?.label ?? "Test"} test`, at: r.performedAt })),
  ].filter((e) => e.at >= since && e.at <= now);
  return events
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((e) => {
      const then = dataAt(data, e.at);
      const { before, after } = whatMoved(then, e.id, e.at);
      return { ...e, delta: (after.stats[id] ?? 0) - (before.stats[id] ?? 0) };
    });
}

// ── Tests ────────────────────────────────────────────────────────────────────
/** The raw result a rank takes on a test, in the test's unit; null without norms. */
export function targetFor(leafId: LeafId, from: number, build: BuildSnapshot): number | null {
  const dist = lookupCohortDist(leafId, buildCohort(build));
  return dist && rawAtScore(from, dist);
}

export type TestStanding = { score: number; value: number; source: "tested" | "logged"; stale: boolean };
/** Where the user stands on one test: a real result, or what their training implies. */
export function testStanding(leafId: LeafId, data: PeakData): TestStanding | null {
  const score = data.leafScores[leafId];
  if (score?.peakScore == null || !score.raw) return null;
  return { score: Math.round(score.peakScore * 100), value: score.raw.value, source: score.rawSource === "benchmark" ? "tested" : "logged", stale: score.state === "stale" };
}

/** The tests outside strength that logging an exercise counts toward, and where they stand: push-ups for Endurance. */
export const testsOf = (data: PeakData, exerciseId: string): { leafId: LeafId; stat: StatDef; score: number }[] =>
  STATS.filter((x) => x.id !== "strength").flatMap((stat) =>
    stat.tests.flatMap((leafId) => {
      const at = LEAF_BY_ID[leafId]?.contributingExerciseIds.includes(exerciseId) ? testStanding(leafId, data) : null;
      return at ? [{ leafId, stat, score: at.score }] : [];
    }));

/** Whether the next rank's test is open: near the line, or never measured at all. */
export const testOpen = (at: TestStanding | null): boolean => {
  const next = at && nextGrade(at.score);
  return !at || (!!next && next.from - at.score <= TEST_OPENS_WITHIN);
};

export type TestOutcome = {
  leafId: LeafId; value: number; score: number;
  before: TestStanding | null;          // where the test stood without this result
  kind: "first" | "passed" | "held" | "missed";  // held = still at the top rank
  stat: StatDef; statBefore: number | null; statAfter: number | null; overallBefore: number | null; overallAfter: number | null;
};
/** What one test result was worth, on its own, against where the user stood without it. */
export function testOutcome(data: PeakData, resultId: string, now: string): TestOutcome | null {
  const result = data.benchmarkResults.find((r) => r.id === resultId);
  const stat = result && statOfLeaf(result.leafId);
  if (!result || !stat) return null;
  const { leafId } = result;
  const own = testStanding(leafId, recomputeAll({ ...data, sessions: [], benchmarkResults: [result] }, now));
  if (!own) return null;
  const without = recomputeAll({ ...data, benchmarkResults: data.benchmarkResults.filter((r) => r.id !== resultId) }, now);
  const before = testStanding(leafId, without);
  const [was, is] = [standing(without), standing(data)];
  const kind = !before ? "first" : stepOf(own.score) > stepOf(before.score) ? "passed" : nextGrade(before.score) ? "missed" : "held";
  return { leafId, value: own.value, score: own.score, before, kind, stat, statBefore: was.stats[stat.id], statAfter: is.stats[stat.id], overallBefore: was.overall, overallAfter: is.overall };
}

// ── Objectives ───────────────────────────────────────────────────────────────
type SetLike = { kg: number | null; reps: number };
const setsOf = (s: Session, exerciseId: string): SetLike[] =>
  s.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets).filter((x) => x.reps > 0).map((x) => ({ kg: x.weight?.value || null, reps: x.reps }));
const strength = (s: SetLike) => (s.kg ? est1RM(s.kg, s.reps) * 1000 : s.reps); // any load outranks none
const REPS_CEILING = 12; // without a rep range, add weight past this

/** One objective per exercise: beat last time by a rep, or add weight once the reps are there. */
export function objectiveFor(exerciseId: string, prior: Session[], target: { sets: number; low?: number | null; high?: number | null }, sys: UnitSystem): Objective {
  const last = prior.filter((s) => setsOf(s, exerciseId).length).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!last) return { exerciseId, kg: null, reps: target.low ?? 1, sets: Math.max(1, target.sets) };
  const top = setsOf(last, exerciseId).reduce((a, b) => (strength(b) > strength(a) ? b : a));
  if (top.kg && top.reps >= (target.high ?? REPS_CEILING)) {
    const step = sys === "imperial" ? 5 * KG_PER_LB : 2.5;
    return { exerciseId, kg: top.kg + step, reps: target.low ?? 8, sets: 1 };
  }
  return { exerciseId, kg: top.kg, reps: top.reps + 1, sets: 1 };
}

export const isMet = (o: Objective, sets: SetLike[]): boolean =>
  sets.filter((s) => s.reps >= o.reps && (o.kg == null || (s.kg ?? 0) >= o.kg - 0.05)).length >= o.sets;

const MAX_OBJECTIVES = 3; // a short list to finish, however long the routine
/** "One more rep, then more weight" only makes sense for reps, and not where weight is help. */
const canProgress = (exerciseId: string) => logKindOf(EXERCISE_BY_ID[exerciseId]) === "reps" && !EXERCISE_BY_ID[exerciseId]?.assisted;
export const objectivesFor = (routine: RoutineDef, prior: Session[], sys: UnitSystem): Objective[] =>
  routine.exercises
    .filter((e, i, all) => canProgress(e.exerciseId) && all.findIndex((x) => x.exerciseId === e.exerciseId) === i)
    .slice(0, MAX_OBJECTIVES)
    .map((e) => objectiveFor(e.exerciseId, prior, { sets: e.sets, low: e.repLow, high: e.repHigh }, sys));

export const findRoutine = (id: string | undefined, own: RoutineDef[]): RoutineDef | null =>
  (id && (ROUTINE_BY_ID[id] ?? own.find((r) => r.id === id))) || null;

/** A plan item as it reads now: routine names and counts stay fresh; a deleted routine keeps its stored title. */
export function planItemText(item: WeeklyPlanItem, own: RoutineDef[]): { title: string; detail?: string } {
  const r = findRoutine(item.routineId, own);
  if (!r) return { title: item.title, detail: item.detail };
  return { title: r.name, detail: `${r.exercises.length} exercise${r.exercises.length === 1 ? "" : "s"}` };
}

// ── The plan ─────────────────────────────────────────────────────────────────
const keyDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const shiftKey = (key: string, days: number) => {
  const d = keyDate(key);
  d.setDate(d.getDate() + days);
  return localDayKey(d);
};

/** Did the plan ask for this session: on its own day, or making up a day missed in the last two? */
function askedFor(day: string, prior: Session[], plan: WeeklyPlan | null): SessionAward["planned"] {
  if (!plan) return null;
  const since = localDayKey(new Date(plan.createdAt));
  const items = (k: string) => (k < since ? 0 : plan.days[mondayIndex(keyDate(k))]?.length ?? 0);
  const paid = (k: string) => prior.filter((s) => s.localDay === k && s.award?.planned).length;
  if (items(day)) return paid(day) < items(day) ? "day" : null;
  if (paid(day)) return null;
  for (const back of [1, 2]) {
    const k = shiftKey(day, -back);
    const missed = items(k) > 0 && !plan.completions.includes(k) && !prior.some((s) => s.localDay === k);
    const madeUp = back === 2 && prior.some((s) => s.localDay === shiftKey(day, -1) && s.award?.planned === "makeup");
    if (missed && !madeUp) return "makeup";
  }
  return null;
}

/** Whether training now would make up a missed day although nothing is planned today. */
export const canMakeUp = (data: PeakData, now: Date): boolean =>
  !data.weeklyPlan?.days[mondayIndex(now)]?.length && askedFor(localDayKey(now), data.sessions, data.weeklyPlan) === "makeup";

const entrySets = (entries: ExerciseEntry[], exerciseId: string) => setsOf({ entries } as Session, exerciseId);

/** Whether the plan asked for a finished session, and which of its objectives were met. */
export function awardFor(session: Session, prior: Session[], data: Pick<PeakData, "weeklyPlan" | "routines" | "unitSystem">): SessionAward {
  const planned = askedFor(session.localDay, prior, data.weeklyPlan);
  const routine = findRoutine(session.programId, data.routines);
  const objectives = routine ? objectivesFor(routine, prior, data.unitSystem) : [];
  return settle(planned, objectives, session.entries);
}

/** Re-checks an edited session against the objectives it had; what the plan asked for stands. */
export const reAward = (award: SessionAward | undefined, entries: ExerciseEntry[]): SessionAward | undefined => award && settle(award.planned, award.objectives, entries);

function settle(planned: SessionAward["planned"], objectives: Objective[], entries: ExerciseEntry[]): SessionAward {
  const checked = objectives.map((o) => ({ ...o, met: isMet(o, entrySets(entries, o.exerciseId)) }));
  return { planned, objectives: checked };
}

const HALF_YEAR = 182 * DAY_MS;
/** A score keeps the points it came by, but ones set against older standards can't share a line with
 *  today's. The lifts' are played back from the log instead. */
export function replayLifts(data: PeakData, now: string): PeakData {
  const isLift = (id: LeafId) => LEAF_BY_ID[id]?.dimension === "strength";
  if (!Object.values(data.leafScores).some((x) => isLift(x.leafId) && x.normalizerVersion !== LEAF_BY_ID[x.leafId].normalizer.version)) return data;
  const only = (d: PeakData, lifts: boolean) => Object.fromEntries(Object.entries(d.leafScores).filter(([id]) => isLift(id) === lifts));
  const since = new Date(Date.parse(now) - HALF_YEAR).toISOString();
  const dates = [...data.sessions.map((s) => s.createdAt), ...data.benchmarkResults.map((r) => r.performedAt)].filter((at) => at >= since && at <= now).sort();
  let leafScores: PeakData["leafScores"] = {};
  for (const at of dates) leafScores = only(dataAt({ ...data, leafScores }, at), true);
  return { ...data, leafScores: { ...only(data, false), ...leafScores } };
}

/** Awards for sessions logged before awards existed, oldest first. */
export function withAwards(data: PeakData): PeakData {
  if (data.sessions.every((s) => s.award)) return data;
  const done: Session[] = [];
  for (const s of [...data.sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) done.push(s.award ? s : { ...s, award: awardFor(s, done, data) });
  const byId = new Map(done.map((s) => [s.id, s]));
  return { ...data, sessions: data.sessions.map((s) => byId.get(s.id)!) };
}
