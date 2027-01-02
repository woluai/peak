// Invented sample data for the design doc (views.html) only: ten weeks of a man of 31
// training for a marathon and a stronger upper body. The app itself never loads this.
import { emptyPeakData } from "../defaults";
import { recomputeAll, scoreBenchmark, cohortTuple, cohortKeyString, compositionSnapshotFrom, mondayIndex } from "../engine";
import { withAwards } from "../engine/game";
import { buildFeed, type Post, type SessionItem } from "../engine/feed";
import { fromRoutine, swapRest, toRecords } from "../engine/workoutDraft";
import { eat } from "../engine/food";
import { localDayKey } from "../utils/date";
import { mockMap } from "./mockMap";
import type { ActiveSession } from "../store";
import type { BuildSnapshot, Food, FoodEntry, GoalV3, LeafId, MealId, Measurement, PeakData, RawMeasurement, RoutineDef, RunMap, Session, WeeklyPlan, WeeklyPlanItem } from "../types";

const now = new Date();
const WEEKS = 9;
const build: BuildSnapshot = { sex: "male", heightCm: 178, birthDate: "1995-06-01", ageYears: 31, bodyweightKg: 78, bodyFatPct: 17, ffmi: null, capturedAt: now.toISOString(), source: "user-stated" };

/** Monday-based day of a week, `w` weeks before this one. */
const on = (w: number, dow: number, h = 18) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayIndex(now) - 7 * w + dow, h, 5);

let n = 0;
const id = (p: string) => `${p}${++n}`;
type Lift = [exerciseId: string, kg: number | null, reps: number[], rpe?: number];
const session = (at: Date, o: Partial<Session>, lifts: Lift[] = []): Session => ({
  id: id("s"), seq: n, createdAt: at.toISOString(), localDay: localDayKey(at), type: "Gym", title: "", build, composition: null, ...o,
  entries: lifts.map(([exerciseId, kg, reps, rpe]) => ({
    id: id("e"), exerciseId,
    sets: reps.map((r, seq) => ({ id: id("x"), seq, weight: kg == null ? null : { value: kg, unit: "kg" }, reps: r, rpe: rpe ?? 8, restSec: null, targetHit: null })),
  })),
});
const PARKS: Parameters<typeof mockMap>[2] = [[[7, 1], [10, 3]], [[1, 2], [2, 4]], [[4, 6], [6, 7]]];
const MAPS: Record<string, RunMap> = {
  "Easy run": mockMap(1, [[4, 5], [4, 3], [6, 3], [6, 2], [10, 2], [10, 4], [7, 4], [7, 5], [5, 5]], PARKS),
  "Intervals": mockMap(1, [[3, 4], [7, 4], [7, 2], [10, 2], [10, 3], [8, 3]], PARKS),
  "Long run": mockMap(1, [[4, 5], [2, 5], [2, 3], [4, 3], [4, 2], [6, 2], [6, 3], [9, 3], [9, 2], [10, 2], [10, 5], [8, 5], [8, 6], [6, 6]], PARKS),
};
const run = (at: Date, title: string, km: number, min: number, hr: number, map = MAPS[title]) =>
  session(at, { type: "Cardio", title, activity: "run", map, durationMin: Math.round(min), cardio: [{ id: id("c"), seq: 0, distance: { value: km, unit: "km" }, duration: { value: min, unit: "min" }, avgHr: { value: hr, unit: "bpm" }, targetHit: null }] });

const push = (p: number): Lift[] => [
  ["barbell-bench-press", 62.5 + 2.5 * Math.floor(p * 0.7), [7, 6, 6, 5]], ["incline-dumbbell-press", 20 + 2 * Math.floor(p / 4), [10, 9, 8]],
  ["dumbbell-shoulder-press", 16 + 2 * Math.floor(p / 5), [10, 9, 9]], ["triceps-pushdown", 25, [12, 12, 11]],
];
const pull = (p: number): Lift[] => {
  const top = 5 + Math.floor(p / 4);
  return [["pullup", null, [top, top - 1, top - 1, top - 2]], ["barbell-row", 50 + 2.5 * Math.floor(p / 2), [9, 8, 8]], ["lat-pulldown", 50 + 2.5 * Math.floor(p / 3), [10, 9, 9]], ["barbell-curl", 25, [10, 10, 9]]];
};
const legs = (p: number): Lift[] => [
  ["barbell-back-squat", 70 + 2.5 * p, [7, 6, 6, 5]], ["romanian-deadlift", 60 + 2.5 * Math.floor(p / 2), [10, 9, 9]], ["leg-press", 110 + 5 * Math.floor(p / 2), [12, 12, 10]], ["seated-calf-raise", 30, [15, 14, 14]],
];

function history(): Session[] {
  const out: Session[] = [];
  for (let w = WEEKS; w >= 0; w--) {
    const p = WEEKS - w;
    const easy = 5 + 0.1 * (p % 4);
    const add = (dow: number, make: (at: Date) => Session) => { const at = on(w, dow, dow === 6 ? 9 : 18); if (at < now && localDayKey(at) !== localDayKey(now)) out.push(make(at)); };
    add(0, (at) => session(at, { title: "Pull Day", programId: "routine.pull", durationMin: 48 + (p % 3) }, pull(p)));
    add(1, (at) => run(at, "Easy run", easy, easy * (5.95 - 0.075 * p), 149 - p));
    if (w !== 4) add(3, (at) => session(at, { title: "Leg Day", programId: "routine.legs", durationMin: 52 }, legs(p)));
    if (w > 2) add(4, (at) => run(new Date(at.getTime() - 11 * 3_600_000), "Intervals", 7 + 0.2 * (p % 3), (7 + 0.2 * (p % 3)) * 5.7, 168)); // missed the last two weeks
    add(4, (at) => session(at, { title: "Push Day", programId: "routine.push", durationMin: 45 + (p % 4) }, push(p)));
    if (w !== 6) add(6, (at) => run(at, "Long run", 7 + 0.6 * p, (7 + 0.6 * p) * 6.3, 151));
  }
  return out.reverse(); // newest first, like the app
}

const test = (leafId: LeafId, raw: RawMeasurement, at: Date) => scoreBenchmark(leafId, raw, build, at.toISOString());
export const km5 = (sec: number, at = now) => test("aerobic.5k", { kind: "time_for_distance", distance: { value: 5, unit: "km" }, duration: { value: sec, unit: "sec" } }, at);
export const reach = (cm: number, at = now) => test("mobility.spine", { kind: "reach_distance", distance: { value: cm / 100, unit: "m" } }, at);
const jump = (cm: number, at: Date) => test("power.vertical_jump", { kind: "jump_height", height: { value: cm / 100, unit: "m" } }, at);
const m400 = (sec: number, at: Date) => test("anaerobic.400m", { kind: "sprint_time", distance: { value: 400, unit: "m" }, duration: { value: sec, unit: "sec" } }, at);
const pushups = (reps: number, at: Date) => test("muscular_endurance.pushups_max", { kind: "rep_max", reps }, at);

const it = (type: WeeklyPlanItem["type"], title: string, routineId?: string, detail?: string): WeeklyPlanItem[] => [{ id: id("i"), type, title, routineId, detail }];
const start = on(WEEKS, 0, 8).toISOString();
const week = (days: WeeklyPlanItem[][]): WeeklyPlan => ({ days, completions: [], createdAt: start, updatedAt: start });
const DAYS = [it("Gym", "Pull Day", "routine.pull"), it("Cardio", "Easy run", undefined, "about 30 min"), [], it("Gym", "Leg Day", "routine.legs"), [...it("Cardio", "Intervals", undefined, "5 × 800 m, about 42 min"), ...it("Gym", "Push Day", "routine.push")], [], it("Cardio", "Long run", undefined, "13 km, about 1 h 25")];
/** The same week with something else on today. */
export const todayIs = (d: PeakData, items: WeeklyPlanItem[]): PeakData => ({ ...d, weeklyPlan: week(DAYS.map((x, i) => (i === mondayIndex(now) ? items : x))) });
export const PUSH_DAY = it("Gym", "Push Day", "routine.push");
export const EASY_RUN = it("Cardio", "Easy run", undefined, "about 30 min");

const goal = (name: string, dimension: GoalV3["dimension"], target: GoalV3["target"]): GoalV3 => ({
  id: id("g"), name, dimension, createdAt: start, target, provenance: { source: "user-stated", confidence: null, asOf: start, authoredBy: "user" }, projectionModel: "proj/1", state: "active",
});

const settle = (d: PeakData) => recomputeAll(withAwards(d), now.toISOString());
/** Recomputed week by week, the way a real history builds up its trends. */
const lived = (d: PeakData): PeakData => {
  let scores = d.leafScores;
  for (let w = WEEKS; w > 0; w--) {
    const at = on(w - 1, 0, 0).toISOString();
    scores = recomputeAll({ ...d, leafScores: scores, sessions: d.sessions.filter((x) => x.createdAt < at), benchmarkResults: d.benchmarkResults.filter((x) => x.performedAt < at) }, at).leafScores;
  }
  return settle({ ...d, leafScores: scores });
};

export const NEW_USER: PeakData = {
  ...emptyPeakData(), onboarded: true,
  biometric: { build, latestComposition: null, healthSources: { healthKit: false, googleFit: false }, cohort: cohortTuple(build), cohortKey: cohortKeyString(build) },
};

/** Every kind of set in one routine: warm-ups, a superset, a drop set, a hold and a note. */
const HEAVY: RoutineDef = {
  id: "r.heavy", name: "Upper, heavy", folder: "Winter block", exercises: [
    { exerciseId: "barbell-bench-press", sets: 3, repLow: 4, repHigh: 6, restSec: 150, note: "Pause on the chest.", plan: [{ kind: "warmup", kg: 40, repHigh: 8 }, { kind: "warmup", kg: 60, repHigh: 5 }, { repLow: 4, repHigh: 6 }, { repLow: 4, repHigh: 6 }, { kind: "drop", repHigh: 12 }] },
    { exerciseId: "barbell-row", sets: 3, repLow: 6, repHigh: 8, restSec: 90, superset: 1 },
    { exerciseId: "face-pull", sets: 3, repLow: 12, repHigh: 15, restSec: 90, superset: 1 },
    { exerciseId: "plank", sets: 2, restSec: 60, plan: [{ sec: 75 }, { sec: 75 }] },
  ],
};
const ROUTINES: RoutineDef[] = [
  { id: "r.hotel", name: "Hotel gym", exercises: [["dumbbell-bench-press", 3], ["goblet-squat", 3], ["dumbbell-row", 3]].map(([exerciseId, sets]) => ({ exerciseId: exerciseId as string, sets: sets as number, repLow: 8, repHigh: 12 })) },
  HEAVY,
  { id: "r.legs", name: "Legs, heavy", folder: "Winter block", exercises: [["barbell-back-squat", 5], ["romanian-deadlift", 3], ["leg-curl", 3], ["seated-calf-raise", 4]].map(([exerciseId, sets]) => ({ exerciseId: exerciseId as string, sets: sets as number, repLow: 5, repHigh: 8 })) },
];
/** Weighed most Mondays, and a tape round the waist and arms once a month. */
const MEASURED: Measurement[] = Array.from({ length: WEEKS + 1 }, (_, w): Measurement => ({
  id: id("m"), at: on(w, 0, 7).toISOString(),
  values: { weight: Math.round((78 - 0.22 * w + [0, -0.2, 0.1, 0.4, -0.3][w % 5]) * 10) / 10, ...(w % 4 === 0 ? { fat: 17 + w / 4 * 0.5, waist: 83 + w / 4 * 0.5, armRight: 35.5 - w / 4 * 0.5, chest: 101 - w / 4 * 0.5 } : {}) },
})).filter((m) => m.at < now.toISOString());

// ── Food ─────────────────────────────────────────────────────────────────────
/** Built-in foods by their id in foods.txt, with what 100 g holds, and one of the runner's own. */
const FOODS = Object.fromEntries(([
  ["2708383", "Oatmeal, regular or quick, made with milk, no added fat", "1 cup, cooked", 240, 116, 5.56, 16.2, 3.25], ["2709224", "Banana, raw", "1 banana", 126, 97, 0.74, 22.7, 0.28],
  ["2710386", "Coffee, Latte", "1 small", 360, 43, 2.81, 4.35, 1.61], ["2707154", "Egg, whole, boiled or poached", "1 egg", 50, 143, 12.4, 0.96, 9.96], ["2707709", "Bread, whole wheat", "1 medium or regular slice", 36, 254, 12.3, 43.1, 3.55],
  ["2705968", "Chicken breast, grilled without sauce, skin not eaten", "1 medium breast", 120, 176, 29.6, 0, 5.45], ["2708408", "Rice, white, cooked, no added fat", "1 cup, cooked", 158, 129, 2.67, 28, 0.28],
  ["2709645", "Broccoli, fresh, cooked, no added fat", "1 cup", 155, 41, 2.67, 6.51, 0.35], ["2710186", "Olive oil", "1 tablespoon", 14, 900, 0, 0, 100], ["2706285", "Fish, salmon", "1 small/regular fillet", 140, 274, 25.4, 0.01, 18.4],
  ["2709385", "Potato, boiled", "1 medium", 170, 126, 1.87, 20.4, 4.25], ["2708357", "Pasta, cooked", "1 cup, cooked", 140, 157, 5.76, 30.7, 0.92], ["2708616", "Pizza, cheese, from restaurant or fast food, medium crust", "1 piece, medium pizza", 86, 266, 11.4, 33.3, 9.69],
  ["2705424", "Yogurt, Greek, nonfat milk, plain", "1 6 oz container", 170, 59, 10.3, 3.64, 0.37], ["2707485", "Almonds", "1 serving", 28, 598, 21, 21, 52.5], ["2709215", "Apple, raw", "1 medium", 200, 61, 0.17, 14.8, 0.15],
  ["own_bar", "Oat bar", "1 serving", 45, 420, 20, 48, 15],
] as const).map(([fid, name, label, g, kcal, protein, carbs, fat]): [string, Food] => [fid, { id: fid, name, per100: { kcal, protein, carbs, fat }, portions: [[label, g]] }]));
const DAY_OF_FOOD: Record<MealId, [fid: string, n: number][]>[] = [
  { breakfast: [["2708383", 1.5], ["2709224", 1], ["2710386", 1]], lunch: [["2705968", 1.5], ["2708408", 1.5], ["2709645", 1]], dinner: [["2706285", 1.5], ["2709385", 2], ["2710186", 1]], snacks: [["2705424", 1], ["2707485", 1], ["2709215", 1]] },
  { breakfast: [["2707154", 3], ["2707709", 2], ["2710386", 1]], lunch: [["2708357", 2.5], ["2705968", 1], ["2710186", 1]], dinner: [["2705968", 1.5], ["2708408", 2], ["2709645", 1]], snacks: [["own_bar", 1], ["2709224", 1], ["2705424", 1]] },
  { breakfast: [["2708383", 1.5], ["2709224", 1], ["2710386", 1]], lunch: [["2705968", 1.5], ["2708408", 1.5], ["2709645", 1]], dinner: [["2708616", 5]], snacks: [["2709215", 1], ["own_bar", 1]] },
];
const ateOn = (daysAgo: number, only?: MealId[]): FoodEntry[] => {
  const day = localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo));
  return (Object.entries(DAY_OF_FOOD[daysAgo % 3]) as [MealId, [string, number][]][]).filter(([meal]) => !only || only.includes(meal))
    .flatMap(([meal, foods]) => foods.map(([fid, n]) => { const f = FOODS[fid], [label, g] = f.portions[0]; return { ...eat(f, { g: g * n, portion: [n, label] }, day, meal), id: id("ate") }; }));
};
/** Most of the last month, and today up to lunch. */
const EATEN: FoodEntry[] = [...Array.from({ length: 30 }, (_, i) => 30 - i).filter((d) => d % 11 !== 4).flatMap((d) => ateOn(d)), ...ateOn(0, ["breakfast", "lunch"])];

export const SAMPLE: PeakData = lived({
  ...NEW_USER, name: "Alex Rivera",
  biometric: { ...NEW_USER.biometric!, latestComposition: compositionSnapshotFrom(78, 17, build, { asOf: now.toISOString(), method: "bia" }) },
  sessions: history(),
  benchmarkResults: [pushups(27, on(8, 5, 11)), jump(33, on(7, 2)), m400(113, on(6, 2)), pushups(34, on(2, 5, 11))],
  weeklyPlan: week(DAYS), routines: ROUTINES, measurements: MEASURED, foods: [FOODS.own_bar], foodLog: EATEN,
  goals: [goal("5 km in 24:00", "aerobic", { nodeId: "aerobic.5k", targetPercentileRaw: 0.7135 }), goal("Bench press 100 kg", "strength", { nodeId: "strength.bench_1rm", targetQuantity: { value: 100, unit: "kg" } })],
});

const bodyGoal = (kg: number) => goal("", "body_composition", { nodeId: "weight", targetQuantity: { value: kg, unit: "kg" } });
export const GAINING: PeakData = { ...SAMPLE, goals: [bodyGoal(80), ...SAMPLE.goals] };
export const CUTTING: PeakData = { ...SAMPLE, goals: [bodyGoal(74), ...SAMPLE.goals], measurements: MEASURED.map((m) => ({ ...m, values: { ...m.values, weight: Math.round((78 + 0.9 * (78 - m.values.weight!)) * 10) / 10 } })) };

export const NO_FAT: PeakData = { ...GAINING, biometric: { ...GAINING.biometric!, build: { ...build, bodyFatPct: null } }, measurements: MEASURED.map(({ values: { fat: _, ...values }, ...m }) => ({ ...m, values })) };

/** Today's session added on top, as if it had just been finished. */
const finished = (d: PeakData, last: Session): PeakData & { lastId: string } => ({ ...settle({ ...d, sessions: [last, ...d.sessions] }), lastId: last.id });
const pushToday = (lifts: Lift[], o: Partial<Session> = {}) => session(now, { title: "Push Day", programId: "routine.push", durationMin: 47, ...o }, lifts);
const HARD: Lift[] = [["barbell-bench-press", 77.5, [8, 7, 7, 6]], ["incline-dumbbell-press", 24, [11, 10, 8]], ["dumbbell-shoulder-press", 18, [10, 9, 9]], ["triceps-pushdown", 25, [12, 12, 12]]];
const LIGHT: Lift[] = [["barbell-bench-press", 60, [8, 8, 8]], ["incline-dumbbell-press", 20, [10, 9, 8]], ["dumbbell-shoulder-press", 18, [9, 9, 8]]];
export const WENT_UP = finished(SAMPLE, pushToday(HARD));
/** Strength was over its line last night already, so today only a lift's own letter moves. */
const OVER_THE_LINE = finished(SAMPLE, session(new Date(now.getTime() - 20 * 3_600_000), { title: "Bench", durationMin: 20 }, [["barbell-bench-press", 85, [7, 6, 5]]]));
export const LIFT_LETTER = finished(OVER_THE_LINE, pushToday([["barbell-bench-press", 80, [7, 6, 6, 5]], ["incline-dumbbell-press", 30, [10, 9, 8]], ...HARD.slice(2)]));
export const NOTHING_MOVED = finished(SAMPLE, pushToday(LIGHT, { durationMin: 34 }));
export const NEW_LETTER = finished(todayIs(SAMPLE, EASY_RUN), run(now, "Easy run", 5, 25.4, 158));
export const UNPLANNED = finished(todayIs(SAMPLE, []), pushToday(LIGHT, { title: "Quick push", programId: undefined, durationMin: 25 }));
export const withTests = (d: PeakData, ...results: ReturnType<typeof km5>[]): PeakData => settle({ ...d, benchmarkResults: [...d.benchmarkResults, ...results] });
/** A live Push Day: just started, and two sets in with the rest running. */
const live = (done: number, restSec = 0): ActiveSession => ({
  startedAt: new Date(now.getTime() - (done ? 8.5 : 0.2) * 60_000).toISOString(), title: "Push Day", routineId: "routine.push", restEndsAt: restSec ? now.getTime() + restSec * 1000 : null, restSec: 90,
  exercises: ([["barbell-bench-press", 4, 5, 8], ["incline-dumbbell-press", 3, 8, 12], ["dumbbell-shoulder-press", 3, 8, 12], ["triceps-pushdown", 3, 10, 15]] as const).map(([exerciseId, sets, low, high], i) => ({
    id: id("l"), exerciseId, restSec: 90,
    sets: Array.from({ length: sets }, (_, k) => ({ id: id("ls"), weight: i === 0 && k < done ? "75" : "", reps: i === 0 && k < done ? ["8", "7"][k] : "", rpe: i === 0 && k < done ? ["8", "8.5"][k] : "", done: i === 0 && k < done, targetRepLow: low, targetReps: high })),
  })),
});
export const LIVE_START = live(0);
export const LIVE = live(2, 72);
/** The bench was taken, so its last two sets are on dumbbells. */
export const SWITCHED: ActiveSession = { ...LIVE, exercises: swapRest(LIVE.exercises, LIVE.exercises[0].id, "dumbbell-bench-press", 90, { weight: "", reps: "" }) };
const heavy = HEAVY.exercises.map((r) => fromRoutine(r, r.restSec!));
/** The heavy day under way. `HOLD` has the plank on the clock; `LAST_SET` is one set from done. */
const heavyLive = (over: Partial<ActiveSession> = {}, done = 0): ActiveSession => ({
  startedAt: new Date(now.getTime() - (4 + done * 2.6) * 60_000).toISOString(), title: "Upper, heavy", routineId: HEAVY.id, restSec: 150, ...over,
  exercises: heavy.map((e, i) => ({ ...e, sets: e.sets.map((st, k) => {
    const at = heavy.slice(0, i).reduce((n, x) => n + x.sets.length, 0) + k;
    return at < done ? { ...st, weight: st.kind === "warmup" ? ["40", "60"][k] : ["80", "60", "20", ""][i], reps: st.kind === "warmup" ? ["8", "5"][k] : ["6", "8", "14", ""][i], time: i === 3 ? "1:15" : undefined, done: true } : st;
  }) })),
});
export const HEAVY_LIVE = heavyLive({}, 3);
export const LAST_SET = heavyLive({}, 12);
export const HOLD = heavyLive({ timing: { exId: heavy[3].id, setId: heavy[3].sets[1].id, from: now.getTime() - 52_000, target: 75 } }, 12);
export const HEAVY_DONE = finished(SAMPLE, {
  ...session(now, { title: "Upper, heavy", programId: HEAVY.id, durationMin: 58, notes: "Slept badly, but the bar moved well. Try 82.5 next week." }),
  entries: toRecords([
    { exerciseId: "barbell-bench-press", note: "Pause on the chest.", sets: [{ kind: "warmup", weightKg: 40, reps: 8 }, { kind: "warmup", weightKg: 60, reps: 5 }, { weightKg: 80, reps: 6, rpe: 8 }, { weightKg: 80, reps: 5, rpe: 9 }, { kind: "drop", weightKg: 60, reps: 12, rpe: 9.5 }] },
    { exerciseId: "barbell-row", superset: 1, sets: [{ weightKg: 62.5, reps: 8, rpe: 8 }, { weightKg: 62.5, reps: 8, rpe: 8 }, { weightKg: 62.5, reps: 7, rpe: 9 }] },
    { exerciseId: "face-pull", superset: 1, sets: [{ weightKg: 20, reps: 15 }, { weightKg: 20, reps: 14 }, { weightKg: 20, reps: 12 }] },
    { exerciseId: "plank", sets: [{ reps: 0, durationSec: 80 }, { reps: 0, durationSec: 75 }] },
  ]),
});

/** People to follow, invented like everything here. Each post is a real feed entry built from made-up sessions. */
const latest = (sessions: Session[]): SessionItem => buildFeed({ ...NEW_USER, sessions: [...sessions].reverse() }, now).find((x): x is SessionItem => x.kind === "session")!;
const ago = (days: number, h = 8) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, h, 10);
const MAYA_MAP = mockMap(4, [[3, 4], [3, 2], [5, 2], [5, 1], [8, 1], [8, 2], [10, 2], [10, 5], [9, 5], [9, 6], [6, 6], [6, 4], [4, 4]], [[[1, 1], [3, 3]], [[6, 2], [8, 4]], [[10, 5], [12, 7]]]);
export const FOLLOWING: Post[] = [
  { id: "p1", name: "Maya Chen", caption: "Cold, flat, quiet. Legs were fine until 18.", likes: 14, likedBy: ["Priya", "Theo", "Jordan"], comments: 3,
    item: latest([run(ago(21), "Long run", 16, 86, 148), run(ago(14), "Long run", 17.5, 94, 150), run(ago(7), "Long run", 19, 102, 149), run(ago(0), "Long run", 21.1, 112, 151, MAYA_MAP)]) },
  { id: "p2", name: "Jordan Blake", likes: 9, likedBy: ["Maya", "Sam", "Priya"], comments: 1,
    item: latest([session(ago(8, 17), { title: "Push day", durationMin: 50 }, [["barbell-bench-press", 85, [6, 6, 5]]]), session(ago(1, 17), { title: "Push day", durationMin: 52 }, [["barbell-bench-press", 90, [6, 6, 6]], ["incline-dumbbell-press", 30, [10, 10, 10]], ["triceps-pushdown", 32.5, [12, 12, 12]]])]) },
  { id: "p3", name: "Sam Okafor", caption: "First ride since the knee.", likes: 22, likedBy: ["Theo", "Maya", "Lena"], comments: 6,
    item: latest([session(ago(30), { type: "Cardio", title: "Ride", activity: "ride", durationMin: 60, cardio: [{ id: id("c"), seq: 0, distance: { value: 24, unit: "km" }, duration: { value: 60, unit: "min" }, avgHr: null, targetHit: null }] }), session(ago(2), { type: "Cardio", title: "Easy ride", activity: "ride", durationMin: 48, cardio: [{ id: id("c"), seq: 0, distance: { value: 18.2, unit: "km" }, duration: { value: 48, unit: "min" }, avgHr: null, targetHit: null }] })]) },
];

// ── Files from Hevy ──────────────────────────────────────────────────────────
const HEVY_DAYS: [string, string[]][] = [
  ["Upper", ["Bench Press (Barbell)", "Bent Over Row (Barbell)", "Overhead Press (Dumbbell)", "Lat Pulldown (Cable)", "Bicep Curl (Dumbbell)", "Triceps Rope Pushdown"]],
  ["Lower", ["Squat (Barbell)", "Romanian Deadlift (Dumbbell)", "Leg Press Horizontal (Machine)", "Seated Leg Curl (Machine)", "Standing Calf Raise (Machine)", "Hip Adduction (Machine)"]],
];
/** Two workouts a week for the 40 weeks before the sample's own log begins. */
export const HEVY_FILE = ["title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe",
  ...Array.from({ length: 80 }, (_, i) => {
    const d = new Date(now.getTime() - (110 + i * 3.5) * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const [title, lifts] = HEVY_DAYS[i % 2];
    return lifts.flatMap((x) => [0, 1, 2].map((j) => `"${title}","${d}, 18:00","${d}, 19:05","","${x}",,"",${j},"normal",${60 - (i >> 2)},${10 - j},,,`));
  }).flat()].join("\n");
export const HEVY_BODY = `date,weight_kg,fat_percent,waist_cm\n${Array.from({ length: 12 }, (_, i) => `"${i + 1} Mar 2026, 07:00",${(82 - i / 8).toFixed(1)},${i % 4 ? "" : 19},${i % 6 ? "" : 86}`).join("\n")}`;
