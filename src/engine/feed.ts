// Peak — activity feed view model. PURE / DETERMINISTIC given (data, now).
//
// Everything is derived from what was actually logged or tested. A "best" or a
// coach note exists only when a real earlier entry backs the comparison. Numbers
// stay canonical (kg, km, minutes, sec/km); the UI formats and converts them.

import type { PeakData, RawMeasurement, RunMap, Session, WorkoutType } from "../types";
import { buildSessionSummary, type SessionSummary } from "./sessionDetail";
import { peakScoreFromPercentile } from "./score";
import { mondayIndex } from "./weeklyPlan";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { localDayKey } from "../utils/date";

export type FeedStat = { label: string; unit: "min" | "km" | "pace" | "kg" | "count" | "bpm"; value: number };

/** `kg` is the entered load (added plates for bodyweight work), null = none. */
export type LadderSet = { kg: number | null; reps: number };
export type Effort = { id: string; at: string; title: string; km: number | null; min: number };

export type Best =
  | { kind: "est1rm"; name: string; kg: number; prevKg: number }
  | { kind: "reps"; name: string; reps: number; prevReps: number }
  | { kind: "longest"; noun: string; km: number; prevKm: number }
  | { kind: "longestTime"; noun: string; min: number; prevMin: number }
  | { kind: "fastest"; noun: string; secPerKm: number; prevSecPerKm: number };

export type Note =
  | { kind: "allUp"; name: string; reps: number | null }     // reps = the uniform gain, if uniform
  | { kind: "topSet"; name: string; bodyweight: boolean; set: LadderSet; prev: LadderSet }
  | { kind: "matched"; name: string }
  | { kind: "pace"; noun: string; diffSecPerKm: number };    // negative = faster

export type GymVisual = {
  kind: "gym";
  exerciseId: string;
  name: string;
  bodyweight: boolean;          // ladder heights are reps, not load × reps
  sets: LadderSet[];
  prev: { at: string; sets: LadderSet[] } | null;
};
export type CardioVisual = { kind: "cardio"; noun: string; efforts: Effort[] };  // oldest first, this one last

export type SessionItem = {
  kind: "session";
  id: string;
  at: string;
  day: string;
  title: string;
  type: WorkoutType;
  stats: FeedStat[];
  summary: SessionSummary;
  visual: GymVisual | CardioVisual | null;
  map?: RunMap;                 // where it went, when that was recorded
  prevLifts: Record<string, { at: string; sets: LadderSet[] }>;  // each exercise's previous session
  best: Best | null;
  note: Note | null;
  starred: string[];            // `${entryId}:${setIndex}` of record sets
};

export type TestResult = { at: string; raw: RawMeasurement; peak: number | null };  // peak = rating [0,1]
export type TestItem = TestResult & { kind: "test"; id: string; day: string; label: string; prev: TestResult | null };

export type WeekTotals = {
  sessions: number;
  minutes: number;
  km: number;
  activeDays: number;
  dayMinutes: number[];         // Mon..Sun
  dayActive: boolean[];
};
export type RecapItem = WeekTotals & {
  kind: "recap";
  id: string;                   // Monday "YYYY-MM-DD"
  done: number | null;          // null when no plan covered that week
  planned: number | null;
};

/** Someone else's session, as Home shows it. */
export type Post = { id: string; name: string; caption?: string; likes: number; likedBy: string[] /* a few of their names */; comments: number; item: SessionItem };

export type FeedItem = SessionItem | TestItem | RecapItem;

export const sessionMinutes = (s: Session): number =>
  s.durationMin ?? Math.round((s.cardio ?? []).reduce((n, c) => n + c.duration.value, 0));

const keyToDate = (key: string): Date => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const mondayKey = (day: string): string => {
  const d = keyToDate(day);
  d.setDate(d.getDate() - mondayIndex(d));
  return localDayKey(d);
};

/** Totals for the Mon–Sun week that starts on `monday`. */
export function weekTotals(sessions: Session[], monday: string): WeekTotals {
  const t: WeekTotals = { sessions: 0, minutes: 0, km: 0, activeDays: 0, dayMinutes: Array(7).fill(0), dayActive: Array(7).fill(false) };
  for (const s of sessions) {
    if (mondayKey(s.localDay) !== monday) continue;
    const i = mondayIndex(keyToDate(s.localDay));
    const min = sessionMinutes(s);
    t.sessions += 1;
    t.minutes += min;
    t.km += (s.cardio ?? []).reduce((n, c) => n + (c.distance?.value ?? 0), 0);
    t.dayMinutes[i] += min;
    t.dayActive[i] = true;
  }
  t.activeDays = t.dayActive.filter(Boolean).length;
  return t;
}

// Sessions logged before the `activity` field are read from their title.
const ACTIVITIES: [RegExp, string][] = [
  [/\b(run|jog)/i, "run"],
  [/\b(ride|bike|cycl|spin)/i, "ride"],
  [/\bswim/i, "swim"],
  [/\brow/i, "row"],
  [/\b(walk|hike)/i, "walk"],
];
export function activityNoun(title: string): string {
  const hit = ACTIVITIES.find(([re]) => re.test(title));
  if (hit) return hit[1];
  return title === "Cardio Session" ? "cardio session" : `“${title}”`;
}

type Lift = { exerciseId: string; name: string; bodyweight: boolean; volumeKg: number; reps: number; sets: (LadderSet & { e1: number | null; ref: string })[] };

/** A session's exercises merged by exerciseId (an exercise can be entered twice). */
function liftsOf(v: SessionSummary): Lift[] {
  const by = new Map<string, Lift>();
  for (const ex of v.exercises) {
    let l = by.get(ex.exerciseId);
    if (!l) by.set(ex.exerciseId, (l = { exerciseId: ex.exerciseId, name: ex.name, bodyweight: ex.sets[0]?.bodyweight ?? false, volumeKg: 0, reps: 0, sets: [] }));
    l.volumeKg += ex.volumeKg;
    l.reps += ex.totalReps;
    l.sets.push(...ex.sets.map((s, i) => ({ kg: s.weightKg, reps: s.reps, e1: s.est1RM, ref: `${ex.entryId}:${i}` })));
  }
  return [...by.values()];
}

const loaded = (s: LadderSet): boolean => (s.kg ?? 0) > 0;
const EPS = 0.05;
const sameKg = (a: LadderSet, b: LadderSet) => Math.abs((a.kg ?? 0) - (b.kg ?? 0)) < EPS;

/** The set to show for a lift: the heaviest effort, not the first. */
export function topOf(sets: LadderSet[], bodyweight: boolean): LadderSet {
  // Bodyweight: more added plates first, then reps. Loaded: the best est. 1RM.
  const val = (s: LadderSet) => (bodyweight ? (s.kg ?? 0) * 1000 + s.reps : loaded(s) ? s.kg! * (1 + s.reps / 30) : s.reps / 1000);
  return sets.reduce((a, b) => (val(b) > val(a) ? b : a));
}

function gymNote(name: string, bodyweight: boolean, cur: LadderSet[], prev: LadderSet[]): Note | null {
  const paired = cur.length === prev.length && cur.every((s, i) => sameKg(s, prev[i]));
  if (paired && cur.every((s, i) => s.reps === prev[i].reps)) return { kind: "matched", name };
  if (paired && cur.length > 1 && cur.every((s, i) => s.reps > prev[i].reps)) {
    const d = cur[0].reps - prev[0].reps;
    return { kind: "allUp", name, reps: cur.every((s, i) => s.reps - prev[i].reps === d) ? d : null };
  }
  const a = topOf(cur, bodyweight);
  const b = topOf(prev, bodyweight);
  const kg = (a.kg ?? 0) - (b.kg ?? 0);
  // "Up" only when it is unambiguous: never a lighter load.
  const up = kg > EPS
    ? bodyweight || a.reps >= b.reps || a.kg! * (1 + a.reps / 30) > (b.kg ?? 0) * (1 + b.reps / 30)
    : kg > -EPS && a.reps > b.reps;
  return up ? { kind: "topSet", name, bodyweight, set: a, prev: b } : null;
}

type Records = { e1: number; reps: number };

export function buildFeed(data: PeakData, now: Date): FeedItem[] {
  const chrono = [...data.sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const records = new Map<string, Records>();                                   // per exercise
  const lastLift = new Map<string, { at: string; sets: LadderSet[] }>();
  const cardioLog = new Map<string, Effort[]>();                                // per activity
  const sessions: SessionItem[] = [];

  for (const sess of chrono) {
    const v = buildSessionSummary({ ...data, sessions: [sess] }, sess.id)!;
    const minutes = sessionMinutes(sess);
    const time: FeedStat[] = minutes > 0 ? [{ label: "Time", unit: "min", value: minutes }] : [];
    let visual: SessionItem["visual"] = null;
    let best: Best | null = null;
    let note: Note | null = null;
    const starred: string[] = [];

    // ── strength records (tracked for every session, whatever its type) ──
    const lifts = liftsOf(v);
    const prevLifts: SessionItem["prevLifts"] = {};
    for (const l of lifts) {
      const last = lastLift.get(l.exerciseId);
      if (last) prevLifts[l.exerciseId] = last;
    }
    const main = [...lifts].sort((a, b) => (b.volumeKg || b.reps) - (a.volumeKg || a.reps))[0];
    for (const l of lifts) {
      const prior = records.get(l.exerciseId);
      const byReps = l.bodyweight && !l.sets.some(loaded);
      const value = (s: Lift["sets"][number]): number => (byReps ? (loaded(s) ? 0 : s.reps) : s.e1 ?? 0);
      const top = l.sets.reduce((a, b) => (value(b) > value(a) ? b : a), l.sets[0]);
      const was = prior ? (byReps ? prior.reps : prior.e1) : 0;
      if (top && was > 0 && value(top) > was + (byReps ? 0 : 0.5)) {
        starred.push(top.ref);
        const b: Best = byReps
          ? { kind: "reps", name: l.name, reps: top.reps, prevReps: was }
          : { kind: "est1rm", name: l.name, kg: value(top), prevKg: was };
        if (!best || l === main) best = b;   // the main lift's record leads
      }
      records.set(l.exerciseId, {
        e1: Math.max(prior?.e1 ?? 0, ...l.sets.map((s) => s.e1 ?? 0)),
        reps: Math.max(prior?.reps ?? 0, ...l.sets.map((s) => (loaded(s) ? 0 : s.reps))),
      });
    }

    let stats: FeedStat[];
    if (sess.type === "Cardio" && v.cardio.length) {
      const km = v.totalDistanceKm;
      const min = v.totalCardioSec / 60;
      const noun = sess.activity ?? activityNoun(sess.title);
      const prior = cardioLog.get(noun) ?? [];
      const effort: Effort = { id: sess.id, at: sess.createdAt, title: sess.title.toLowerCase(), km: km > 0 ? km : null, min };
      // Compare like with like: distance when this effort has one, else duration.
      const comparable = prior.filter((e) => (e.km != null) === (effort.km != null));
      if (comparable.length) {
        visual = { kind: "cardio", noun, efforts: [...comparable.slice(-8), effort] };
        if (effort.km != null) {
          const longest = Math.max(...comparable.map((e) => e.km!));
          const fastest = Math.min(...comparable.map((e) => (e.min * 60) / e.km!));
          const pace = (min * 60) / km;
          if (km > longest + 0.05) best = { kind: "longest", noun, km, prevKm: longest };
          else if (pace < fastest - 1) best = { kind: "fastest", noun, secPerKm: pace, prevSecPerKm: fastest };
          // Pace only means something like for like: an easy run against the last easy run, if there is one.
          const same = [...comparable].reverse().find((e) => e.title === effort.title);
          const last = same ?? comparable[comparable.length - 1];
          const named = same && ACTIVITIES.some(([re]) => re.test(effort.title));
          note = { kind: "pace", noun: named ? effort.title : noun, diffSecPerKm: pace - (last.min * 60) / last.km! };
        } else {
          const longest = Math.max(...comparable.map((e) => e.min));
          if (min > longest + 0.5) best = { kind: "longestTime", noun, min, prevMin: longest };
        }
      }
      cardioLog.set(noun, [...prior, effort]);
      const hr = v.cardio.find((c) => c.avgHrBpm != null)?.avgHrBpm;
      stats = km > 0
        ? [{ label: "Distance", unit: "km", value: km }, ...time, { label: "Pace", unit: "pace", value: v.totalCardioSec / km }]
        : [...time, ...(hr != null ? [{ label: "Heart rate", unit: "bpm" as const, value: hr }] : [])];
    } else {
      const added = v.exercises.some((e) => e.sets.some((s) => (s.weightKg ?? 0) > 0));
      stats = [...time];
      if (v.totalSets) {
        stats.push({ label: "Sets", unit: "count", value: v.totalSets });
        stats.push(added && v.totalVolumeKg > 0
          ? { label: "Volume", unit: "kg", value: v.totalVolumeKg }
          : { label: "Reps", unit: "count", value: v.totalReps });
      }
      if (v.totalDistanceKm > 0) stats.push({ label: "Distance", unit: "km", value: v.totalDistanceKm });
      stats = stats.slice(0, 3);

      if (sess.type === "Gym" && main && main.sets.length) {
        const prev = prevLifts[main.exerciseId] ?? null;
        const sets = main.sets.map(({ kg, reps }) => ({ kg, reps }));
        visual = { kind: "gym", exerciseId: main.exerciseId, name: main.name, bodyweight: main.bodyweight, sets, prev };
        if (prev) note = gymNote(main.name, main.bodyweight, sets, prev.sets);
      }
    }
    for (const l of lifts) lastLift.set(l.exerciseId, { at: sess.createdAt, sets: l.sets.map(({ kg, reps }) => ({ kg, reps })) });

    sessions.push({ kind: "session", id: sess.id, at: sess.createdAt, day: sess.localDay, title: sess.title, type: sess.type, stats, summary: v, visual, map: sess.map, prevLifts, best, note, starred });
  }

  // ── tests ──
  const lastTest = new Map<string, TestResult>();
  const tests: TestItem[] = [...data.benchmarkResults]
    .sort((a, b) => a.performedAt.localeCompare(b.performedAt))
    .map((r) => {
      const result: TestResult = { at: r.performedAt, raw: r.raw, peak: peakScoreFromPercentile(r.percentileRaw) };
      const prev = lastTest.get(r.leafId) ?? null;
      lastTest.set(r.leafId, result);
      return { ...result, kind: "test", id: r.id, day: localDayKey(new Date(r.performedAt)), label: LEAF_BY_ID[r.leafId]?.label ?? r.leafId, prev };
    });

  // ── interleave, with a recap heading each past week that has sessions ──
  const thisWeek = mondayKey(localDayKey(now));
  const plan = data.weeklyPlan;
  // The plan template is only known to have applied since its last edit.
  const planSince = plan ? localDayKey(new Date(plan.updatedAt)) : null;
  const recap = (monday: string): RecapItem | null => {
    const totals = weekTotals(data.sessions, monday);
    if (monday >= thisWeek || totals.sessions === 0) return null;
    let done: number | null = null;
    let planned: number | null = null;
    if (plan && planSince! <= monday) {
      planned = done = 0;
      for (let i = 0; i < 7; i++) {
        if (!plan.days[i]?.length) continue;
        const d = keyToDate(monday);
        d.setDate(d.getDate() + i);
        planned += 1;
        if (totals.dayActive[i] || plan.completions.includes(localDayKey(d))) done += 1;
      }
      if (!planned) planned = done = null;
    }
    return { ...totals, kind: "recap", id: monday, done, planned };
  };

  const out: FeedItem[] = [];
  const seen = new Set<string>();
  for (const item of [...sessions, ...tests].sort((a, b) => b.at.localeCompare(a.at))) {
    const week = mondayKey(item.day);
    if (!seen.has(week)) {
      seen.add(week);
      const r = recap(week);
      if (r) out.push(r);
    }
    out.push(item);
  }
  return out;
}
