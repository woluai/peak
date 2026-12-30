import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { load, loadSync, save, watch, loadSyncAt, loadAt, saveAt, removeAt, watchAt, ACTIVE_RUN_KEY, ACTIVE_SESSION_KEY } from "./storage";
import { recorder as phone, type Recorder, type Seen } from "./gps";
import { wolu as account, type Usage, type Who, type Wolu } from "./wolu";
import { emptyTrash, saveRun, trashRun, type Runs } from "./data/runs";
import { TOP_SPEED, encodeTrack, goalIn, statsOf, type TrackPoint } from "./engine/run";
import { activityNoun } from "./engine/sessionDetail";
import { KM_PER_MI } from "./units";
import { ROUTINE_BY_ID } from "./data/routines";
import { uid } from "./utils/id";
import { nowISO, localDayKey } from "./utils/date";
import { registerExercises } from "./data/exerciseCatalog";
import { buildOn, reconcile, snapshotBuild, withBody } from "./data/migration";
import { convertDraft, fromRoutine, routineFrom, toCardio, toEntries, toRecords, type LiveExercise, type LogCardioInput, type LogEntryInput } from "./engine/workoutDraft";
import {
  recomputeAll,
  getHeadlineAndDimensions,
  getMethodologyNotes,
  scoreBenchmark,
  cohortTuple,
  cohortKeyString,
  compositionSnapshotFrom,
  ageYearsFrom,
  liftRanks,
  type DimensionRollup,
  type LiftRank,
} from "./engine";
import { awardFor, planItemText, reAward, replayLifts, withAwards, type StatId } from "./engine/game";
import type {
  CardioActivity,
  CoachMemory,
  PeakData,
  BuildSnapshot,
  CompositionSnapshot,
  RawMeasurement,
  LeafId,
  DimensionId,
  Sex,
  UnitSystem,
  WorkoutType,
  Session,
  ExerciseDef,
  Headline,
  Measurement,
  Settings,
  GoalV3,
  CompMethod,
  Food,
  FoodEntry,
  FoodPlan,
  MealId,
  MethodologyNote,
  RoutineDef,
  RoutineExercise,
  RunStats,
  WeeklyPlan,
  WeeklyPlanItem,
} from "./types";
import type { ExerciseDetailSpec } from "./engine/exerciseDetail";
import { missedLately } from "./engine/weeklyPlan";
import type { Post } from "./engine/feed";
import { asKept, type Message } from "./screens/coachReplies";

export type { LiveExercise, LiveSet, LogCardioInput, LogEntryInput, LogSetInput } from "./engine/workoutDraft";

// ── Ephemeral view state (not persisted) ─────────────────────────────────────
export type Tab = "home" | "today" | "coach" | "you";

export type UIState = {
  tab: Tab;
  youTab: "stats" | "workouts" | "exercises";
  todayOn: "train" | "food";         // which of its two tiles the Today tab is on
  planOpen: { id: string; day: string } | null;  // a planned session and its date, looked over before it starts (null = closed)
  coachSeen: boolean;                // opened since the app started, so no dot
  coachChat: Message[];              // the whole chat; its answer in progress and its pictures are only here, the rest is kept in PeakData
  selDimension: DimensionId | null;
  selLeaf: LeafId | null;
  selMuscle: string | null;          // SVG muscle key, for the body map
  logOpen: boolean;
  logPreset: { type: WorkoutType; title: string; day?: string } | null;  // what the past-workout form opens on
  finishedId: string | null;         // the session whose results page is showing
  statOpen: StatId | null;           // the full-page stat (null = closed)
  statMuscles: boolean;              // open the Strength page at its muscles (cleared once it has)
  testLeaf: LeafId | null;           // the rank-test page: which test (null = closed)
  testResultId: string | null;       // on that page, the result just logged
  benchOpen: boolean;
  benchLeaf: LeafId | null;          // which benchmark the bench sheet is capturing
  goalOpen: DimensionId | null;      // the new-goal sheet, at this area (null = closed)
  startOpen: boolean;                // the "start a workout" chooser
  activeOpen: boolean;               // the full-screen live Gym session
  runOpen: boolean;                  // the run screen, before a run and during it
  runPlan: RunPlan | null;           // what it opens on, from the plan
  runsOpen: boolean;                 // best times, and everywhere you've run
  mapId: string | null;              // a run's map over its page (null = closed)
  mapPlay: boolean;                  // it opens already replaying
  routineEditorOpen: boolean;        // the routine builder
  routineEditId: string | null;      // null = building a new routine
  routineSeed: RoutineSeed | null;   // …and what it starts with, when it comes from a workout
  planEditorOpen: boolean;           // the weekly-routine plan editor
  exDetail: ExerciseDetailSpec | null;  // the full-screen exercise/effort detail (null = closed)
  sessionDetailId: string | null;    // the full-page logged-session detail (null = closed)
  goalDetailId: string | null;       // the full-page goal detail (null = closed)
  sessionEditId: string | null;      // the full-page logged-session editor (null = closed)
  standards: string[];               // the standards, as pages opened one from another: "all", "how", "body", or an exercise's id
  recoveryOpen: boolean;             // the full-page muscle recovery / readiness view
  libraryOpen: boolean;              // every exercise, to look one up
  historyOpen: boolean;              // the calendar and totals over everything logged
  muscles: { by: "workout" | "week" | "month"; id?: string } | null;  // the sets each muscle got, opened at one of them (null = closed)
  bodyOpen: boolean;                 // body weight and measurements over time
  measureOpen: boolean;              // the form to add some, over whatever asked for it
  foodDay: string | null;            // the day Food is on; null is today, whichever day that is
  foodAdd: MealId | null;            // adding to this meal (null = closed)
  foodEdit: string | null;           // the logged food whose amount is open
  foodPhoto: string | null;          // the picture being turned into foods, "" until one is chosen
  foodPast: boolean;                 // average days, and their vitamins
  foodTargets: boolean;              // what a day should come to
  settingsOpen: boolean;
  importOpen: boolean;               // over the settings: a file from Hevy…
  importFile: string | null;         // …and its text, once one is chosen
  restoring: PeakData | null;        // a backup that's been read but not agreed to yet
};

const INITIAL_UI: UIState = {
  tab: "home",
  youTab: "stats",
  todayOn: "train",
  planOpen: null,
  coachSeen: false,
  coachChat: [],
  selDimension: null,
  selLeaf: null,
  selMuscle: null,
  logOpen: false,
  logPreset: null,
  finishedId: null,
  statOpen: null,
  statMuscles: false,
  testLeaf: null,
  testResultId: null,
  benchOpen: false,
  benchLeaf: null,
  goalOpen: null,
  startOpen: false,
  activeOpen: false,
  runOpen: false,
  runPlan: null,
  runsOpen: false,
  mapId: null,
  mapPlay: false,
  routineEditorOpen: false,
  routineEditId: null,
  routineSeed: null,
  planEditorOpen: false,
  exDetail: null,
  sessionDetailId: null,
  goalDetailId: null,
  sessionEditId: null,
  standards: [],
  recoveryOpen: false,
  libraryOpen: false,
  historyOpen: false,
  muscles: null,
  bodyOpen: false,
  measureOpen: false,
  foodDay: null,
  foodAdd: null,
  foodEdit: null,
  foodPhoto: null,
  foodPast: false,
  foodTargets: false,
  settingsOpen: false,
  importOpen: false,
  importFile: null,
  restoring: null,
};

// ── The live workout ──────────────────────────────────────────────────────────
// Not scored data: it has its own storage key and becomes a Session when it's finished.
export type ActiveSession = {
  startedAt: string;         // ISO-8601 — drives the elapsed timer + duration
  title: string;
  routineId?: string;        // FK → RoutineDef.id when seeded from a routine
  notes?: string;
  exercises: LiveExercise[];
  last?: { exId: string; at: number };  // the set ticked last: which exercise and when, epoch ms
  restEndsAt?: number | null;  // epoch ms; kept here so it survives minimizing and reloads
  restSec?: number;            // how long that rest is in all, for the bar that empties
  timing?: { exId: string; setId: string; from: number; target: number } | null;  // a set on the clock: epoch ms it starts (a few seconds ahead, for the lead-in) and the seconds to aim for, 0 for none
};

/** What a run is for: a name, and how far or how long. */
export type RunPlan = { title?: string; activity?: CardioActivity; m?: number; sec?: number };
/** The run being recorded. Where it has gone is the recorder's (gps.ts). */
export type ActiveRun = RunPlan & { activity: CardioActivity; startedAt: string };

// ── Action inputs ─────────────────────────────────────────────────────────────
export type OnboardInput = {
  sex: Sex;
  heightCm: number;
  birthDate: string;                 // ISO yyyy-mm-dd
  bodyweightKg?: number | null;
  bodyFatPct?: number | null;        // percent (e.g. 15)
  compMethod?: CompMethod;
  benchmarks: { leafId: LeafId; raw: RawMeasurement }[];
};

/** A workout to log, or what an edit makes of one. */
export type SessionInput = {
  type: WorkoutType;
  title?: string;
  activity?: CardioActivity;
  entries?: LogEntryInput[];
  cardio?: LogCardioInput[];
  durationMin?: number;
  notes?: string;
  programId?: string;          // FK → RoutineDef.id when committed from a routine
  at?: string;                 // ISO-8601, when it ended; now when left out
  id?: string;                 // for a recorded run, whose route is already kept under it
  run?: RunStats;
};
export type GoalInput = Pick<GoalV3, "name" | "dimension" | "target">;
export type RoutineDraft = { id?: string; name: string; focus?: string; folder?: string; exercises: RoutineExercise[] };
export type RoutineSeed = Pick<RoutineDraft, "name" | "exercises">;
export type Undo = { text: string; data?: PeakData; chat?: true; active?: ActiveSession | null; back?: () => void };

export type Derived = {
  headline: Headline;
  dimensions: DimensionRollup[];
  methodology: MethodologyNote[];
  lifts: Record<string, LiftRank>;   // every ranked lift you've done, by exercise
};

export type PeakStore = UIState & {
  data: PeakData;
  hydrated: boolean;
  derived: Derived;
  coachNews: boolean;                // the coach noticed something you haven't opened yet
  following: Post[];                 // people you follow; empty until accounts exist
  activeSession: ActiveSession | null;
  liveBar: boolean;                  // a workout or a run is going, minimized to a bar above the tabs
  undo: Undo | null;                 // the last change that can be taken back
  undoLast: () => void;
  clearUndo: () => void;
  offerUndo: (text: string, back: () => void) => void;  // for a change the store doesn't hold, such as a form closed unsaved
  saveFailed: boolean;               // the last save didn't fit in storage
  set: (patch: Partial<UIState> | ((now: UIState) => Partial<UIState>)) => void;
  go: (tab: Tab) => void;
  selectDimension: (id: DimensionId | null) => void;
  selectLeaf: (id: LeafId | null) => void;
  selectMuscle: (id: string | null) => void;
  completeOnboarding: (input: OnboardInput) => void;
  addBenchmark: (leafId: LeafId, raw: RawMeasurement) => void;
  openTest: (leafId: LeafId) => void;
  logSession: (input: SessionInput) => void;
  updateSession: (id: string, input: SessionInput) => void;
  removeSession: (id: string) => void;
  addGoal: (g: GoalInput) => void;
  removeGoal: (id: string) => void;
  setEligibility: (leafId: LeafId, eligible: boolean) => void;
  setUnitSystem: (sys: UnitSystem) => void;
  setSettings: (patch: Partial<Settings>) => void;
  setBar: (exerciseId: string, kg: number) => void;
  saveMeasurement: (m: Measurement) => void;
  removeMeasurement: (id: string) => void;
  saveExercise: (ex: ExerciseDef) => void;
  archiveExercise: (id: string) => void;
  // ── Food ──
  /** Puts foods down and gives back their ids. One that isn't built in is kept with them, so it can be found again. */
  addFood: (entries: Omit<FoodEntry, "id">[], opts?: { keep?: Food[]; undo?: string }) => string[];
  updateFood: (id: string, next: Omit<FoodEntry, "id">) => void;
  removeFood: (id: string, undo?: boolean) => void;
  saveOwnFood: (food: Food) => void;
  removeOwnFood: (id: string) => void;
  setFoodPlan: (patch: Partial<FoodPlan>) => void;
  setCoachMemory: (next: CoachMemory) => void;
  replaceData: (next: PeakData & { runs?: Runs }, text: string) => void;  // a restore or an import, which Undo takes back
  // ── The run ──
  recorder: Recorder | null;         // null where Peak can't record one
  wolu: Wolu | null;                 // null where Peak can't sign in
  who: Who | null | undefined;       // who's signed in to Wolu; undefined until the keychain has answered
  setWho: (who: Who | null) => void;
  name: string | undefined;          // what you typed on You, or else the Wolu account's
  activeRun: ActiveRun | null;
  openRun: (plan?: RunPlan) => void;
  beginRun: (run: Omit<ActiveRun, "startedAt">) => void;
  /** False when it couldn't be kept; it's still being held then. */
  finishRun: (input: { title: string; notes: string; points: TrackPoint[]; sec: number }) => Promise<boolean>;
  discardRun: () => void;
  // ── The live workout ──
  /** Empty, from a routine, or like a workout you've logged before. */
  startSession: (opts?: { routineId?: string; title?: string; from?: Session }) => void;
  editActive: (fn: (a: ActiveSession) => ActiveSession) => void;
  restFor: (exerciseId: string) => number;
  setRestFor: (exerciseId: string, sec: number) => void;
  finishSession: (input: Pick<SessionInput, "title" | "notes" | "at" | "durationMin">) => void;
  discardSession: () => void;
  removeRoutine: (id: string) => void;
  saveRoutine: (draft: RoutineDraft) => void;
  openRoutineEditor: (id: string | null, seed?: RoutineSeed) => void;
  closeRoutineEditor: () => void;
  // ── Weekly routine plan ──
  openPlanEditor: () => void;
  closePlanEditor: () => void;
  saveWeeklyPlan: (days: WeeklyPlanItem[][]) => void;
  clearWeeklyPlan: () => void;
  toggleDayDone: (dateKey: string) => void;
  startItem: (item: WeeklyPlanItem, day?: string) => void;
  setName: (name: string) => void;
};

const Ctx = createContext<PeakStore | null>(null);

/** Fixed sample state for the design doc: nothing is read from or written to storage. */
export type Demo = { data: PeakData; ui?: Partial<UIState>; activeSession?: ActiveSession; following?: Post[]; run?: { active: ActiveRun | null; seen: Seen }; who?: Who; usage?: Usage };

const fromStorage = (d: PeakData | null) => {
  registerExercises(d?.customExercises ?? []);
  const at = nowISO(), log = withAwards(reconcile(d)), { biometric } = log;
  // You're compared with people of your age today, not the age you signed up at.
  const aged = biometric ? { ...log, biometric: { ...biometric, build: snapshotBuild(biometric.build, null, at) } } : log;
  return recomputeAll(replayLifts(aged, at), at);
};

const still = async () => {};
/** The recorder in the design doc: one moment, held. */
const held = (seen: Seen): Recorder => ({ native: true, poll: async () => seen, watch: still, unwatch: still, start: still, pause: still, resume: still, clear: still });

const PLATE = JSON.stringify({ foods: [
  { name: "Chicken drumstick, roasted", g: 80, kcal: 165, protein: 21, carbs: 0, fat: 8.5, fiber: 0 },
  { name: "Rice, white, cooked", g: 150, kcal: 195, protein: 4, carbs: 42, fat: 0.5, fiber: 0.6 },
  { name: "Broccoli, roasted", g: 60, kcal: 40, protein: 1.8, carbs: 4.3, fat: 2, fiber: 2 },
] });
/** The Wolu account in the design doc: a password always works, as Alex, nobody comes back from the browser or scans the code, and it has one answer for a question and one for a photo. */
const pretend = (who: Who | null, usage: Usage | null): Wolu => {
  let now = who;
  const get = async () => now, enter = async () => (now = { email: "alex@example.com", name: "Alex Rivera" });
  return { account: get, check: get, usage: async () => usage, models: async () => (await import("./views/models")).LISTING, ask: async (_model, _fallback, messages) => typeof messages[messages.length - 1].content !== "string" ? PLATE : `Protein is what's short today. Eggs or Greek yogurt tonight would cover it.\n[food ${localDayKey()}]`, logIn: enter, signUp: enter, resend: async () => {}, browser: () => new Promise(() => {}), qr: (onStep) => { onStep("https://wolu.ai/qr/3f0c8a52-9d1e-4b7a-8c26-5e4f7a90b1d3"); return new Promise(() => {}); }, stop: async () => {}, signOut: async () => { now = null; } };
};

/** "Morning workout": what a workout is called until you name it. */
export const usualTitle = (type: WorkoutType, at: number): string => {
  const h = new Date(at).getHours();
  return `${h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"} ${type === "Gym" ? "workout" : type.toLowerCase()}`;
};
const newestFirst = (sessions: Session[]) => [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export function PeakProvider({ children, demo }: { children: ReactNode; demo?: Demo }) {
  // Recompute on load so derived scores always reflect the CURRENT shipped reference
  // data (distributions/weights can change between app versions; §5.7 recompute).
  const [data, setData] = useState<PeakData>(() => fromStorage(demo ? demo.data : loadSync<PeakData>()));
  const [ui, setUI] = useState<UIState>(() => ({ ...INITIAL_UI, coachChat: data.coachChat, ...demo?.ui }));
  const [hydrated, setHydrated] = useState<boolean>(() => loadSync<PeakData>() !== null || typeof window === "undefined");
  // Live Gym session — persisted under its own key so a reload mid-workout is safe.
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(() => (demo ? demo.activeSession ?? null : loadSyncAt<ActiveSession>(ACTIVE_SESSION_KEY)));
  const [activeHydrated, setActiveHydrated] = useState<boolean>(() => loadSyncAt<ActiveSession>(ACTIVE_SESSION_KEY) !== null || typeof window === "undefined");
  const [activeRun, setActiveRun] = useState<ActiveRun | null>(() => (demo ? demo.run?.active ?? null : loadSyncAt<ActiveRun>(ACTIVE_RUN_KEY)));
  const recorder = useMemo(() => (demo ? held(demo.run?.seen ?? { access: "ok", here: null, rows: [] }) : phone), []);
  const wolu = useMemo(() => (demo ? pretend(demo.who ?? null, demo.usage ?? null) : account), []);
  const [who, setWho] = useState<Who | null>();
  useEffect(() => { wolu?.account().catch(() => null).then((w) => setWho((now) => (now === undefined ? w : now))); }, [wolu]);
  const runRef = useRef(activeRun); runRef.current = activeRun;
  const [undo, setUndo] = useState<Undo | null>(null);
  const [failed, setFailed] = useState({ data: false, active: false });
  const dataRef = useRef(data); dataRef.current = data;
  const hydratedRef = useRef(hydrated); hydratedRef.current = hydrated;
  const activeRef = useRef(activeSession); activeRef.current = activeSession;
  const activeHydratedRef = useRef(activeHydrated); activeHydratedRef.current = activeHydrated;

  // What storage holds. Only this tab's own changes are written, so one left open on an older log
  // can't put it back over a workout saved in another.
  const saved = useRef(data), savedActive = useRef(activeSession);
  const report = (what: "data" | "active", ok: boolean) => setFailed((f) => (f[what] === !ok ? f : { ...f, [what]: !ok }));
  const keep = async (d: PeakData) => {
    const ok = await save(d);
    if (ok) saved.current = d;
    report("data", ok);
  };
  const keepActive = async (a: ActiveSession | null) => {
    const ok = a ? await saveAt(ACTIVE_SESSION_KEY, a) : (await removeAt(ACTIVE_SESSION_KEY), true);
    if (ok) savedActive.current = a;
    report("active", ok);
  };
  const chatKept = useRef(ui.coachChat.filter((m) => !m.busy)); // as it is in `data`, give or take what's attached
  /** Puts the chat of `d` on screen, unless it's there already: the one there may hold pictures. */
  const showChat = (d: PeakData) => {
    if (JSON.stringify(asKept(chatKept.current)) === JSON.stringify(d.coachChat)) return;
    chatKept.current = d.coachChat;
    setUI((s) => ({ ...s, coachChat: d.coachChat }));
  };
  const take = (d: PeakData | null) => { if (d) { const next = fromStorage(d); setData((saved.current = dataRef.current = next)); showChat(next); } };
  const takeActive = (a: ActiveSession | null) => setActiveSession((savedActive.current = activeRef.current = a));

  useEffect(() => {
    if (demo) return;
    const off = [watch<PeakData>((d) => { setUndo(null); take(d); }), watchAt<ActiveSession>(ACTIVE_SESSION_KEY, takeActive)];
    return () => off.forEach((stop) => stop());
  }, []);

  useEffect(() => {
    if (demo || hydrated) return;
    let alive = true;
    load<PeakData>().then((d) => { if (alive) { take(d); setHydrated(true); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!hydrated || demo || data === saved.current) return;
    const id = setTimeout(() => void keep(data), 250);
    return () => clearTimeout(id);
  }, [data, hydrated]);

  // The chat is kept as it's said. An answer that's still being written changes with every word, so it waits until it's whole.
  useEffect(() => {
    const said = ui.coachChat.filter((m) => !m.busy), was = chatKept.current;
    if (said.length === was.length && said.every((m, i) => m === was[i])) return;
    chatKept.current = said;
    setData((d) => ({ ...d, coachChat: asKept(said) }));
  }, [ui.coachChat]);

  // Async-hydrate + debounced-persist the live session (native backend path).
  useEffect(() => {
    if (demo || activeHydrated) return;
    let alive = true;
    loadAt<ActiveSession>(ACTIVE_SESSION_KEY).then((a) => { if (alive) { if (a) takeActive(a); setActiveHydrated(true); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!demo) void loadAt<ActiveRun>(ACTIVE_RUN_KEY).then((r) => { if (r && !runRef.current) setActiveRun(r); });
  }, []);
  // Routes of workouts deleted before this start.
  useEffect(() => { if (hydrated && !demo) void emptyTrash(new Set(dataRef.current.sessions.map((x) => x.id))); }, [hydrated]);

  useEffect(() => {
    if (!activeHydrated || demo || activeSession === savedActive.current) return;
    const id = setTimeout(() => void keepActive(activeSession), 250);
    return () => clearTimeout(id);
  }, [activeSession, activeHydrated]);

  useEffect(() => {
    if (demo) return;
    const flush = () => {
      if (hydratedRef.current && dataRef.current !== saved.current) void keep(dataRef.current);
      if (activeHydratedRef.current && activeRef.current !== savedActive.current) void keepActive(activeRef.current);
    };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Recompute scores from the raw store after every data mutation.
  const derived = useMemo<Derived>(() => {
    const hd = getHeadlineAndDimensions(data);
    return { headline: hd.headline, dimensions: hd.dimensions, methodology: getMethodologyNotes(data), lifts: liftRanks(data, nowISO()) };
  }, [data]);

  const store = useMemo<PeakStore>(() => {
    const set: PeakStore["set"] = (patch) => setUI((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
    // Any other change ends the chance to undo: going back would drop it too.
    const update = (fn: (d: PeakData) => PeakData) => { setUndo(null); setData((d) => recomputeAll(fn(d), nowISO())); };
    const undoable = (text: string, fn: (d: PeakData) => PeakData) => { const was = dataRef.current; update(fn); setUndo({ text, data: was }); };
    // Food moves no score, so nothing is worked out again.
    const eating = (fn: (d: PeakData) => PeakData, undo?: string) => { const was = dataRef.current; setData(fn); setUndo(undo ? { text: undo, data: was } : null); };
    const editActive = (fn: (a: ActiveSession) => ActiveSession) => setActiveSession((a) => (a ? fn(a) : a));
    const restFor = (exerciseId: string): number => dataRef.current.restPreferences?.[exerciseId] ?? dataRef.current.settings.restSec;

    const logSession = (input: SessionInput) => {
      if (!dataRef.current.biometric) return;
      const id = input.id ?? uid("session");
      const at = input.at ?? nowISO();
      const localDay = localDayKey(new Date(at));
      update((d) => {
        if (!d.biometric) return d;
        const session: Session = {
          id,
          seq: d.sessions.reduce((n, x) => Math.max(n, x.seq), 0) + 1,
          createdAt: at,
          localDay,
          type: input.type,
          title: input.title?.trim() || usualTitle(input.type, Date.parse(at) - (input.durationMin ?? 0) * 60_000),
          build: buildOn(d, at),
          composition: d.biometric.latestComposition,
          programId: input.programId,
          entries: toRecords(input.entries ?? []),
          cardio: toCardio(input.cardio),
          durationMin: input.durationMin,
          notes: input.notes?.trim() || undefined,
          activity: input.activity,
          ...(input.run ? { run: input.run } : {}),
        };
        const award = awardFor(session, d.sessions.filter((x) => x.createdAt <= at), d);
        return { ...d, sessions: newestFirst([{ ...session, award }, ...d.sessions]) };
      });
      // What it moved is news today; an older one just opens.
      set({ logOpen: false, logPreset: null, ...(localDay === localDayKey() ? { tab: "today", todayOn: "train", finishedId: id } : { sessionDetailId: id }) });
    };

    const startSession: PeakStore["startSession"] = (opts) => {
      if (activeRef.current) return set({ startOpen: false, sessionDetailId: null, activeOpen: true }); // never over one that's running
      const routine = opts?.routineId ? ROUTINE_BY_ID[opts.routineId] ?? dataRef.current.routines.find((x) => x.id === opts.routineId) : undefined;
      const plan = routine?.exercises ?? (opts?.from ? routineFrom(opts.from.entries, restFor) : []);
      setUndo(null); // undoing a discard now would throw this one away
      setActiveSession({
        startedAt: nowISO(),
        title: opts?.title?.trim() || routine?.name || opts?.from?.title || "",
        routineId: routine?.id ?? opts?.from?.programId,
        exercises: plan.map((r) => fromRoutine(r, r.restSec ?? restFor(r.exerciseId))),
      });
      set({ startOpen: false, sessionDetailId: null, activeOpen: true });
    };

    const saveMeasurement = (m: Measurement) =>
      update((d) => withBody({ ...d, measurements: [m, ...d.measurements.filter((x) => x.id !== m.id)].sort((a, b) => b.at.localeCompare(a.at)) }));

    const openRun = (plan?: RunPlan) => set({ startOpen: false, runOpen: true, runPlan: plan ?? null });
    const setRun = (run: ActiveRun | null) => {
      runRef.current = run;
      setActiveRun(run);
      if (!demo) void (run ? saveAt(ACTIVE_RUN_KEY, run) : removeAt(ACTIVE_RUN_KEY));
    };

    // Start one planned session: a gym day opens the live workout, a run or a walk the run screen, and
    // anything else the log, on its own day. One that's already going is never overwritten; it is resumed instead.
    const startItem = (item: WeeklyPlanItem, day?: string) => {
      const { title = "", detail = "" } = planItemText(item, dataRef.current.routines), noun = activityNoun(title);
      if (activeRef.current) set({ activeOpen: true });
      else if (runRef.current) openRun();
      else if (item.type === "Cardio" && recorder && (noun === "run" || noun === "walk")) openRun({ title, activity: noun, ...goalIn(`${title} ${detail}`) });
      else if (item.type === "Gym") startSession({ routineId: item.routineId, title: item.routineId ? undefined : item.title });
      else set({ logOpen: true, logPreset: { type: item.type, title: item.title, day } });
    };

    return {
      ...ui,
      data,
      hydrated,
      derived,
      coachNews: !ui.coachSeen && ui.tab !== "coach" && !!missedLately(data, new Date()),
      following: demo?.following ?? [],
      activeSession,
      liveBar: (!!activeSession && !ui.activeOpen) || (!!activeRun && !ui.runOpen),
      recorder,
      wolu,
      who,
      setWho,
      name: data.name ?? who?.name ?? undefined,
      activeRun,
      openRun,
      beginRun: (run) => {
        const sys = dataRef.current.unitSystem, { runVoice, autoPause } = dataRef.current.settings;
        setUndo(null);
        setRun({ ...run, startedAt: nowISO() });
        void recorder?.start({ top: TOP_SPEED[run.activity] ?? 9, unit: sys === "imperial" ? KM_PER_MI * 1000 : 1000, word: sys === "imperial" ? "mile" : "kilometer", voice: runVoice, autoPause });
      },
      finishRun: async ({ title, notes, points, sec }) => {
        const run = runRef.current, end = points[points.length - 1];
        if (!run || !end) return false;
        const id = uid("session");
        // The route first: the phone lets go of its copy only once this one is safe.
        if (!demo && !(await saveRun(id, { track: encodeTrack(points) }))) return false;
        logSession({
          id, type: "Cardio", activity: run.activity, title, notes, at: new Date(end.t).toISOString(), durationMin: Math.max(1, Math.round(sec / 60)),
          cardio: [{ distanceKm: end.d / 1000, durationMin: sec / 60, avgHr: null }], run: statsOf(points, sec),
        });
        setRun(null);
        set({ runOpen: false });
        void recorder?.clear();
        return true;
      },
      discardRun: () => { setRun(null); set({ runOpen: false }); void recorder?.clear(); },
      undo,
      undoLast: () => {
        if (undo?.data) {
          const { coachChat, coachMemory } = dataRef.current, back = undo.chat ? undo.data : { ...undo.data, coachChat, coachMemory }; // what's been said since stays said
          registerExercises(back.customExercises);
          setData(back);
          showChat(back);
        }
        if (undo && "active" in undo) setActiveSession(undo.active ?? null);
        undo?.back?.();
        setUndo(null);
      },
      clearUndo: () => setUndo(null),
      offerUndo: (text, back) => setUndo({ text, back }),
      saveFailed: failed.data || failed.active,
      set,
      go: (tab) => set(tab === "coach" ? { tab, coachSeen: true } : { tab }),
      selectDimension: (id) => set({ selDimension: id }),
      selectLeaf: (id) => set({ selLeaf: id }),
      selectMuscle: (id) => set({ selMuscle: id }),

      completeOnboarding: (input) => {
        const at = nowISO();
        const build: BuildSnapshot = {
          sex: input.sex,
          heightCm: input.heightCm,
          birthDate: input.birthDate,
          ageYears: ageYearsFrom(input.birthDate, at),
          bodyweightKg: input.bodyweightKg ?? null,
          bodyFatPct: input.bodyFatPct ?? null,
          ffmi: null,
          capturedAt: at,
          source: "user-stated",
        };
        const comp: CompositionSnapshot | null =
          input.bodyweightKg != null
            ? compositionSnapshotFrom(input.bodyweightKg, input.bodyFatPct ?? null, build, {
                asOf: at,
                method: input.bodyFatPct != null ? (input.compMethod ?? "bia") : "none",
              })
            : null;
        const tuple = cohortTuple(build);
        const benchmarkResults = input.benchmarks.map((b) => scoreBenchmark(b.leafId, b.raw, build, at));
        update((d) => ({
          ...d,
          onboarded: true,
          biometric: {
            build,
            latestComposition: comp,
            healthSources: { healthKit: false, googleFit: false },
            cohort: tuple,
            cohortKey: cohortKeyString(build),
          },
          measurements: input.bodyweightKg != null ? [{ id: uid("body"), at, values: { weight: input.bodyweightKg, ...(input.bodyFatPct != null ? { fat: input.bodyFatPct } : {}) } }] : [],
          benchmarkResults: [...d.benchmarkResults, ...benchmarkResults],
        }));
        set({ tab: "you", youTab: "stats" }); // the first ranks
      },

      addBenchmark: (leafId, raw) => {
        const build = dataRef.current.biometric?.build;
        if (!build) return;
        const result = scoreBenchmark(leafId, raw, build, nowISO());
        update((d) => ({ ...d, benchmarkResults: [...d.benchmarkResults, result] }));
        set({ benchOpen: false, benchLeaf: null, testLeaf: leafId, testResultId: result.id });
      },
      openTest: (leafId) => set({ testLeaf: leafId, testResultId: null }),

      logSession,

      // Rewrite a logged session in place: its identity and what the plan asked of it stand.
      updateSession: (id, input) => {
        update((d) => {
          const prev = d.sessions.find((x) => x.id === id);
          if (!prev) return d;
          const at = input.at ?? prev.createdAt;
          const entries = toRecords(input.entries ?? []);
          const next: Session = {
            ...prev,
            type: input.type,
            title: input.title?.trim() || usualTitle(input.type, Date.parse(at) - (input.durationMin ?? 0) * 60_000),
            createdAt: at,
            localDay: localDayKey(new Date(at)),
            entries,
            award: reAward(prev.award, entries),
            cardio: prev.run ? prev.cardio : toCardio(input.cardio), // what was recorded isn't typed over
            activity: input.activity ?? prev.activity,
            durationMin: prev.run ? prev.durationMin : input.durationMin,
            notes: input.notes?.trim() || undefined,
          };
          return { ...d, sessions: newestFirst(d.sessions.map((x) => (x === prev ? next : x))) };
        });
        set({ sessionEditId: null });
      },

      // Delete a logged session and close any view pointing at it.
      removeSession: (id) => {
        if (!demo && dataRef.current.sessions.find((x) => x.id === id)?.run) void trashRun(id);
        undoable("Workout deleted", (d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== id) }));
        set({ sessionDetailId: null, sessionEditId: null, finishedId: null });
      },

      // ── The live workout ───────────────────────────────────────────────────
      startSession,
      startItem,
      editActive,
      restFor,
      setRestFor: (exerciseId, sec) => update((d) => ({ ...d, restPreferences: { ...d.restPreferences, [exerciseId]: sec } })),

      finishSession: (input) => {
        if (!activeSession) return;
        const entries = toEntries(activeSession.exercises, dataRef.current.unitSystem, true);
        if (entries.length === 0) return;  // nothing to keep (the screen guards this)
        logSession({ type: "Gym", entries, programId: activeSession.routineId, ...input });
        setActiveSession(null);
        set({ activeOpen: false, startOpen: false });
      },

      discardSession: () => {
        setUndo({ text: "Workout discarded", active: activeSession });
        setActiveSession(null);
        set({ activeOpen: false });
      },

      // The account's own name isn't kept, so it follows the account and goes when you sign out.
      setName: (name) => update((d) => ({ ...d, name: name.trim() === who?.name ? undefined : name.trim() || undefined })),
      setSettings: (patch) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
      setBar: (exerciseId, kg) => update((d) => ({ ...d, barKg: { ...d.barKg, [exerciseId]: kg } })),

      saveMeasurement,
      removeMeasurement: (id) => undoable("Entry deleted", (d) => withBody({ ...d, measurements: d.measurements.filter((x) => x.id !== id) })),

      saveExercise: (ex) => {
        registerExercises([ex]);
        update((d) => ({ ...d, customExercises: [...d.customExercises.filter((x) => x.id !== ex.id), ex] }));
      },
      archiveExercise: (id) => {
        const own = dataRef.current.customExercises.map((x) => (x.id === id ? { ...x, archived: true } : x));
        undoable("Exercise deleted", (d) => ({ ...d, customExercises: own }));
        registerExercises(own);
        set({ exDetail: null });
      },

      addFood: (entries, { keep = [], undo } = {}) => {
        const added = entries.map((e) => ({ ...e, id: uid("ate") }));
        eating((d) => ({ ...d, foodLog: [...d.foodLog, ...added], foods: [...d.foods, ...keep.filter((k) => !d.foods.some((f) => f.id === k.id))] }), undo);
        return added.map((e) => e.id);
      },
      updateFood: (id, next) => eating((d) => ({ ...d, foodLog: d.foodLog.map((e) => (e.id === id ? { ...next, id } : e)) })),
      removeFood: (id, undo) => eating((d) => ({ ...d, foodLog: d.foodLog.filter((e) => e.id !== id) }), undo ? "Food removed" : undefined),
      saveOwnFood: (food) => eating((d) => ({ ...d, foods: [...d.foods.filter((f) => f.id !== food.id), food] })),
      removeOwnFood: (id) => eating((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) }), "Food deleted"),
      setFoodPlan: (patch) => eating((d) => ({ ...d, foodPlan: { ...d.foodPlan, ...patch } })),

      setCoachMemory: (next) => setData((d) => (next.upto < (d.coachMemory?.upto ?? 0) ? d : { ...d, coachMemory: next })),
      replaceData: ({ runs, ...next }, text) => {
        const was = dataRef.current;
        if (!demo) void (async () => { for (const [id, file] of Object.entries(runs ?? {})) if (typeof file?.track === "string" && !(await saveRun(id, file))) report("data", false); })();
        const now = fromStorage(next);
        setData(now);
        showChat(now);
        setUndo({ text, data: was, chat: true });
      },

      removeRoutine: (id) => undoable("Routine deleted", (d) => ({ ...d, routines: d.routines.filter((r) => r.id !== id) })),

      // Create or replace a user routine.
      saveRoutine: (draft) =>
        undoable(`${draft.name.trim() || "Routine"} saved`, (d) => {
          const id = draft.id ?? uid("routine");
          const existing = d.routines.find((r) => r.id === id);
          const routine: RoutineDef = {
            id,
            name: draft.name.trim() || "My Routine",
            focus: draft.focus?.trim() || undefined,
            folder: draft.folder?.trim() || undefined,
            exercises: draft.exercises,
            builtIn: false,
            createdAt: existing?.createdAt ?? nowISO(),
          };
          const routines = existing
            ? d.routines.map((r) => (r.id === id ? routine : r))
            : [routine, ...d.routines];
          return { ...d, routines };
        }),

      openRoutineEditor: (id, seed) => set({ routineEditorOpen: true, routineEditId: id, routineSeed: seed ?? null }),
      closeRoutineEditor: () => set({ routineEditorOpen: false, routineEditId: null, routineSeed: null }),

      // ── Weekly routine plan ────────────────────────────────────────────────
      openPlanEditor: () => set({ startOpen: false, planEditorOpen: true }),
      closePlanEditor: () => set({ planEditorOpen: false }),

      // Replace the whole 7-day plan (the editor saves all days at once). Fresh
      // ids are minted for any item that lacks one (e.g. from a template).
      saveWeeklyPlan: (days) => {
        update((d) => {
          const at = nowISO();
          const normDays = days.map((day) => day.map((it) => ({ ...it, id: it.id || uid("pitem") })));
          const isEmpty = normDays.every((day) => day.length === 0);
          if (isEmpty) return { ...d, weeklyPlan: null }; // an empty plan = no plan
          const prev = d.weeklyPlan;
          const plan: WeeklyPlan = {
            days: normDays,
            completions: prev?.completions ?? [],
            createdAt: prev?.createdAt ?? at,
            updatedAt: at,
          };
          return { ...d, weeklyPlan: plan };
        });
        set({ planEditorOpen: false });
      },

      clearWeeklyPlan: () => update((d) => ({ ...d, weeklyPlan: null })),

      // Toggle a manual completion tick for a calendar day. A day with a real
      // logged Session always reads done regardless — this only adds/removes the
      // explicit tick for days the user did without logging here.
      toggleDayDone: (dateKey) =>
        update((d) => {
          if (!d.weeklyPlan) return d;
          const has = d.weeklyPlan.completions.includes(dateKey);
          const completions = has
            ? d.weeklyPlan.completions.filter((k) => k !== dateKey)
            : [...d.weeklyPlan.completions, dateKey];
          return { ...d, weeklyPlan: { ...d.weeklyPlan, completions } };
        }),

      addGoal: (g) => {
        const at = nowISO();
        const goal: GoalV3 = {
          ...g,
          id: uid("goal"),
          name: g.name.trim(),
          createdAt: at,
          provenance: { source: "user-stated", confidence: null, asOf: at, authoredBy: "user" },
          projectionModel: "proj/1",
          state: "active",
        };
        update((d) => ({ ...d, goals: [...d.goals, goal] }));
        set({ goalOpen: null });
      },

      removeGoal: (id) => update((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) })),

      setEligibility: (leafId, eligible) =>
        update((d) => ({ ...d, eligibility: { ...d.eligibility, [leafId]: eligible } })),

      setUnitSystem: (sys) => {
        const prev = dataRef.current.unitSystem;
        // The live workout holds typed weights, so they're re-expressed: 100 kg must not turn into 100 lb.
        if (prev !== sys) editActive((a) => ({ ...a, exercises: convertDraft(a.exercises, prev, sys) }));
        update((d) => ({ ...d, unitSystem: sys }));
      },
    };
  }, [ui, data, hydrated, derived, who, activeSession, activeRun, undo, failed]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function usePeak(): PeakStore {
  const s = useContext(Ctx);
  if (!s) throw new Error("usePeak must be used within PeakProvider");
  return s;
}
