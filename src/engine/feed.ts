// Peak — activity feed view model. PURE / DETERMINISTIC given (data, now).
//
// Everything is derived from what was actually logged or tested. A "best" or a
// coach note exists only when a real earlier entry backs the comparison. Numbers
// stay canonical (kg, km, minutes, sec/km); the UI formats and converts them.

import type { PeakData, RawMeasurement, RunMap, RunStats, Session, WorkoutType } from "../types";
import { ACTIVITIES, activityOf, buildSessionSummary, cardioOf, type SessionSummary } from "./sessionDetail";
import { NO_BESTS, beats, bestsWith, type Bests } from "./lifts";
import { scoreBenchmark } from "./index";
import { peakScoreFromPercentile } from "./score";
import { mondayIndex } from "./weeklyPlan";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { localDayKey } from "../utils/date";

export type FeedStat = { label: string; unit: "min" | "km" | "pace" | "kg" | "count" | "bpm"; value: number };

/** `kg` is the entered load (added plates for bodyweight work, help below zero), null = none. */
export type LadderSet = { kg: number | null; reps: number };
export type Effort = { id: string; at: string; title: string; km: number | null; min: number };

export type Best =
  | { kind: "est1rm"; name: string; kg: number; prevKg: number }
  | { kind: "reps"; name: string; reps: number; prevReps: number }
  | { kind: "hold"; name: string; sec: number; prevSec: number }
  | { kind: "longest"; noun: string; km: number; prevKm: number }
  | { kind: "longestTime"; noun: string; min: number; prevMin: number }
  | { kind: "fastest"; noun: string; secPerKm: number; prevSecPerKm: number }
  | { kind: "stretch"; m: number; sec: number; prevSec: number };   // the quickest 1 km, 5 km… inside a recorded run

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
  map?: RunMap;                 // a sample run's map
  run?: RunStats;               // recorded: its map is with its route (data/runs.ts)
  prevLifts: Record<string, { at: string; sets: LadderSet[] }>;  // each exercise's previous session
  best: Best | null;
  records: Best[];              // everything it beat, `best` among them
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
  s.durationMin ?? Math.round(cardioOf(s).reduce((n, c) => n + c.min, 0));

export const keyToDate = (key: string): Date => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const mondayKey = (day: string): string => {
  const d = keyToDate(day);
  d.setDate(d.getDate() - mondayIndex(d));
  return localDayKey(d);
};

/** Totals for one Mon–Sun week of sessions. */
function weekTotals(sessions: Session[]): WeekTotals {
  const t: WeekTotals = { sessions: 0, minutes: 0, km: 0, activeDays: 0, dayMinutes: Array(7).fill(0), dayActive: Array(7).fill(false) };
  for (const s of sessions) {
    const i = mondayIndex(keyToDate(s.localDay));
    const min = sessionMinutes(s);
    t.sessions += 1;
    t.minutes += min;
    t.km += cardioOf(s).reduce((n, c) => n + c.km, 0);
    t.dayMinutes[i] += min;
    t.dayActive[i] = true;
  }
  t.activeDays = t.dayActive.filter(Boolean).length;
  return t;
}

type Lift = { exerciseId: string; name: string; bodyweight: boolean; volumeKg: number; reps: number; sets: LadderSet[] };

/** A session's lifts merged by exerciseId (an exercise can be entered twice). Holds, carries and cardio have no reps to compare. */
function liftsOf(v: SessionSummary): Lift[] {
  const by = new Map<string, Lift>();
  for (const ex of v.exercises) {
    if (ex.log !== "reps" || !ex.sets.length) continue;
    let l = by.get(ex.exerciseId);
    if (!l) by.set(ex.exerciseId, (l = { exerciseId: ex.exerciseId, name: ex.name, bodyweight: ex.sets[0]?.bodyweight ?? false, volumeKg: 0, reps: 0, sets: [] }));
    l.volumeKg += ex.volumeKg;
    l.reps += ex.totalReps;
    l.sets.push(...ex.sets.map((s) => ({ kg: s.weightKg, reps: s.reps })));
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

export function buildFeed(data: PeakData, now: Date): FeedItem[] {
  const chrono = [...data.sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const records = new Map<string, Bests>();                                     // per exercise
  const lastLift = new Map<string, { at: string; sets: LadderSet[] }>();
  const cardioLog = new Map<string, Effort[]>();                                // per activity
  const stretches = new Map<number, number>();                                  // quickest seconds for each distance run
  const sessions: SessionItem[] = [];

  for (const sess of chrono) {
    const v = buildSessionSummary(sess);
    const minutes = sessionMinutes(sess);
    const time: FeedStat[] = minutes > 0 ? [{ label: "Time", unit: "min", value: minutes }] : [];
    let visual: SessionItem["visual"] = null;
    let best: Best | null = null;
    const beaten: Best[] = [];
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
    // The best estimated max, the most reps or the longest hold so far. The main lift's record leads.
    for (const ex of new Set(v.exercises.map((x) => x.exerciseId))) {
      const rows = v.exercises.filter((x) => x.exerciseId === ex);
      const sets = rows.flatMap((x) => x.sets.map((set, i) => ({ ...set, ref: `${x.entryId}:${i}` })));
      const prior = records.get(ex) ?? NO_BESTS;
      const hit = beats(sets, prior, rows[0].log);
      if (hit) {
        starred.push(sets[hit.i].ref);
        const { name } = rows[0], { value, was } = hit;
        const b: Best = hit.kind === "hold" ? { kind: "hold", name, sec: value, prevSec: was } : hit.kind === "reps" ? { kind: "reps", name, reps: value, prevReps: was } : { kind: "est1rm", name, kg: value, prevKg: was };
        beaten.push(b);
        if (!best || ex === main?.exerciseId) best = b;
      }
      records.set(ex, bestsWith(prior, sets));
    }

    let stats: FeedStat[];
    if (sess.type === "Cardio" && v.cardio.length) {
      const km = v.totalDistanceKm;
      const min = v.totalCardioSec / 60;
      const noun = activityOf(sess);
      const prior = cardioLog.get(noun) ?? [];
      const effort: Effort = { id: sess.id, at: sess.createdAt, title: sess.title.toLowerCase(), km: km > 0 ? km : null, min };
      // Compare like with like: distance when this effort has one, else duration.
      const comparable = prior.filter((e) => (e.km != null) === (effort.km != null));
      if (comparable.length) {
        visual = { kind: "cardio", noun, efforts: [...comparable.slice(-8), effort] };
        if (effort.km != null) {
          const longest = Math.max(...comparable.map((e) => e.km!));
          const quick = comparable.reduce((a, b) => (b.min / b.km! < a.min / a.km! ? b : a)), fastest = (quick.min * 60) / quick.km!;
          const pace = (min * 60) / km;
          if (km > longest + 0.05) best = { kind: "longest", noun, km, prevKm: longest };
          // Shorter is always quicker, so only one about as long can take the record.
          else if (pace < fastest - 1 && km >= quick.km! * 0.9) best = { kind: "fastest", noun, secPerKm: pace, prevSecPerKm: fastest };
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
      if (noun === "run") for (const { m, sec } of sess.run?.bests ?? []) {
        const was = stretches.get(m);
        if (was != null && sec < was - 0.5) beaten.unshift({ kind: "stretch", m, sec, prevSec: was }); // the longest first
        if (was == null || sec < was) stretches.set(m, sec);
      }
      if (beaten.length) { if (best) beaten.push(best); best = beaten[0]; }
      const hr = v.cardio.find((c) => c.avgHrBpm != null)?.avgHrBpm;
      stats = km > 0
        ? [{ label: "Distance", unit: "km", value: km }, ...time, { label: "Pace", unit: "pace", value: v.totalCardioSec / km }]
        : [...time, ...(hr != null ? [{ label: "Heart rate", unit: "bpm" as const, value: hr }] : [])];
    } else {
      const added = v.exercises.some((e) => e.sets.some((s) => (s.weightKg ?? 0) > 0));
      stats = [...time];
      if (v.totalSets) {
        stats.push({ label: "Sets", unit: "count", value: v.totalSets });
        if (added && v.totalVolumeKg > 0) stats.push({ label: "Volume", unit: "kg", value: v.totalVolumeKg });
        else if (v.totalReps > 0) stats.push({ label: "Reps", unit: "count", value: v.totalReps });
      }
      if (v.totalDistanceKm > 0) stats.push({ label: "Distance", unit: "km", value: v.totalDistanceKm });
      stats = stats.slice(0, 3);

      if (sess.type === "Gym" && main) {
        const prev = prevLifts[main.exerciseId] ?? null;
        const sets = main.sets.map(({ kg, reps }) => ({ kg, reps }));
        visual = { kind: "gym", exerciseId: main.exerciseId, name: main.name, bodyweight: main.bodyweight, sets, prev };
        if (prev) note = gymNote(main.name, main.bodyweight, sets, prev.sets);
      }
    }
    for (const l of lifts) lastLift.set(l.exerciseId, { at: sess.createdAt, sets: l.sets.map(({ kg, reps }) => ({ kg, reps })) });

    sessions.push({ kind: "session", id: sess.id, at: sess.createdAt, day: sess.localDay, title: sess.title, type: sess.type, stats, summary: v, visual, map: sess.map, run: sess.run, prevLifts, best, records: beaten.length ? beaten : best ? [best] : [], note, starred });
  }

  // ── tests ──
  const lastTest = new Map<string, TestResult>();
  const tests: TestItem[] = [...data.benchmarkResults]
    .sort((a, b) => a.performedAt.localeCompare(b.performedAt))
    .map((r) => {
      // A lift is scored as its own page does it, for today's standards and body weight.
      const { percentileRaw } = data.biometric && LEAF_BY_ID[r.leafId]?.viaMuscles ? scoreBenchmark(r.leafId, r.raw, data.biometric.build, r.performedAt) : r;
      const result: TestResult = { at: r.performedAt, raw: r.raw, peak: peakScoreFromPercentile(percentileRaw) };
      const prev = lastTest.get(r.leafId) ?? null;
      lastTest.set(r.leafId, result);
      return { ...result, kind: "test", id: r.id, day: localDayKey(new Date(r.performedAt)), label: LEAF_BY_ID[r.leafId]?.label ?? r.leafId, prev };
    });

  // ── interleave, with a recap heading each past week that has sessions ──
  const thisWeek = mondayKey(localDayKey(now));
  const plan = data.weeklyPlan;
  // The plan template is only known to have applied since its last edit.
  const planSince = plan ? localDayKey(new Date(plan.updatedAt)) : null;
  const weeks = new Map<string, Session[]>();
  for (const s of data.sessions) {
    const k = mondayKey(s.localDay), w = weeks.get(k);
    if (w) w.push(s);
    else weeks.set(k, [s]);
  }
  const recap = (monday: string): RecapItem | null => {
    const totals = weekTotals(weeks.get(monday) ?? []);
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
