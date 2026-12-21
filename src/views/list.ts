// Every screen in the app and the states worth designing for. Each one is the real
// screen on sample data, so this list can't drift from the app; a new screen gets a line here.
import type { Demo, UIState } from "../store";
import type { PeakData } from "../types";
import { EASY_RUN, LIVE, LIVE_START, NEW_LETTER, NEW_USER, NOTHING_MOVED, SAMPLE, UNPLANNED, WENT_UP, km5, reach, todayIs, withTests } from "./sample";
import { emptyPeakData } from "../defaults";

/** A step to reach a state the store doesn't hold: a button's text to press, or [selector, value] to fill in. */
export type Step = string | [selector: string, value: string];
export type View = { id: string; title: string; note: string; from?: string; demo: Demo; steps?: Step[]; old?: boolean }; // old = not restyled yet
export type Group = { name: string; note: string; views: View[] };

const on = (ui: Partial<UIState> = {}, data: PeakData = SAMPLE, activeSession?: Demo["activeSession"]): Demo => ({ data, ui, activeSession });
const PASS = km5(1531), MISS = km5(1565), FIRST = reach(34);
const result = (r: typeof PASS): Demo => on({ tab: "plan", testLeaf: r.leafId, testResultId: r.id }, withTests(SAMPLE, r));
const strengthSession = SAMPLE.sessions.find((x) => x.title === "Push Day")!.id;
const runSession = SAMPLE.sessions.find((x) => x.title === "Long run")!.id;
const FRESH = emptyPeakData();
const BUILD: Step[] = ["Male", ['input[placeholder="178"]', "178"], ['input[type="date"]', "1995-06-01"], "Continue"];

export const GROUPS: Group[] = [
  {
    name: "The four tabs", note: "Where you land and read. Logging is never a tab.",
    views: [
      { id: "today", title: "Today", note: "Today's objectives, the week, the main goal, then everything you've logged.", demo: on() },
      { id: "plan", title: "Plan", note: "The main goal as a ladder toward your ceiling, other goals, and the week you repeat.", demo: on({ tab: "plan" }) },
      { id: "stats", title: "Stats", note: "Your overall letter beside the figure, then a grade for each of six stats. Composition and recovery sit below, ungraded.", demo: on({ tab: "stats" }) },
      { id: "coach", title: "Coach", note: "The one thing holding you back, the evidence for it, and the quickest ways up.", demo: on({ tab: "coach" }) },
    ],
  },
  {
    name: "Today through the day", note: "The same screen in each of its other states.",
    views: [
      { id: "today-run", title: "A run day", note: "One planned run. Peak doesn't record runs yet, so the button logs it.", demo: on({}, todayIs(SAMPLE, EASY_RUN)) },
      { id: "today-live", title: "Mid-workout", note: "Objectives tick themselves as sets are logged.", from: "Minimize a workout", demo: on({}, SAMPLE, LIVE) },
      { id: "today-done", title: "Finished", note: "What was met, what wasn't, and a way back to what moved.", demo: on({}, WENT_UP) },
      { id: "today-rest", title: "Rest day", note: "Costs nothing and asks for nothing.", demo: on({}, todayIs(SAMPLE, [])) },
      { id: "today-new", title: "First day", note: "No plan and nothing logged yet.", demo: on({}, NEW_USER) },
    ],
  },
  {
    name: "One stat", note: "A grade turned into a goal: what the next one takes, in real numbers for your build.",
    views: [
      { id: "stat-stamina", title: "Stamina", note: "The line toward the next grade with a date from your real pace, then what every grade takes.", from: "Tap a stat on Stats", demo: on({ tab: "plan", statOpen: "stamina" }) },
      { id: "stat-strength", title: "Strength", note: "The same page plus the body: replayable figure, what improved, lift curves and every muscle.", from: "Tap Strength on Stats", demo: on({ tab: "plan", statOpen: "strength" }) },
      { id: "stat-mobility", title: "Not tested yet", note: "No grade, but the targets are already there.", from: "Tap a stat without a grade", demo: on({ tab: "plan", statOpen: "mobility" }) },
      { id: "recovery", title: "Recovery", old: true, note: "How fresh each muscle is, from what you logged.", from: "Recovery, at the end of Stats", demo: on({ tab: "plan", recoveryOpen: true }) },
      { id: "composition", title: "Weight and body fat", note: "Shown on Stats, never graded.", from: "Update, under Composition", demo: on({ tab: "stats", benchOpen: true, benchLeaf: "body_composition.ffmi" }) },
    ],
  },
  {
    name: "Grade tests", note: "Training brings you to the line; a test settles it. A miss costs nothing.",
    views: [
      { id: "test-before", title: "Before a test", note: "The result to beat, where you stand and how to do it.", from: "Take the test, on Stats or a stat", demo: on({ tab: "plan", testLeaf: "aerobic.5k" }) },
      { id: "test-early", title: "Too early", note: "More than three points short, so the page says to keep training.", from: "Test, on Coach or a goal", demo: on({ tab: "plan", testLeaf: "strength.bench_1rm" }) },
      { id: "test-new", title: "First time", note: "Nothing to pass or miss; any result gives a grade.", from: "Take the first test", demo: on({ tab: "plan", testLeaf: "mobility.spine" }) },
      { id: "result", title: "Enter a result", note: "Reps, a clock, a distance or a load, depending on the test.", from: "Enter your result", demo: on({ tab: "plan", testLeaf: "aerobic.5k", benchOpen: true, benchLeaf: "aerobic.5k" }) },
      { id: "test-letter", title: "A new grade", note: "The one big moment in the app. Tap to go on.", from: "Pass a test", demo: result(PASS) },
      { id: "test-passed", title: "Passed", note: "The change, the margin, and what the next grade takes.", from: "Tap the letter", demo: result(PASS), steps: ["5\u00a0km test passed"] },
      { id: "test-missed", title: "Missed", note: "How far short, and the points it still earned.", from: "Miss a test", demo: result(MISS) },
      { id: "test-first", title: "First result", note: "Where a test starts.", from: "Log a first result", demo: result(FIRST) },
    ],
  },
  {
    name: "Working out", note: "From choosing a workout to seeing what it did.",
    views: [
      { id: "start", title: "Start a workout", old: true, note: "Today's plan, an empty workout, or a routine.", from: "Other workout, on Today", demo: on({ startOpen: true }) },
      { id: "live-start", title: "Workout, first set", note: "The set table with one objective per exercise.", from: "Start workout, on Today", demo: on({ activeOpen: true }, SAMPLE, LIVE_START) },
      { id: "live", title: "Workout, resting", note: "Two sets in: an objective met and the rest timer pinned to the bottom.", from: "Tick a set", demo: on({ activeOpen: true }, SAMPLE, LIVE) },
      { id: "picker", title: "Add an exercise", old: true, note: "Search, or browse by category and muscle.", from: "Add exercise, in a workout", demo: on({ activeOpen: true }, SAMPLE, LIVE_START), steps: ["Add exercise"] },
      { id: "finish-up", title: "A stat went up", note: "The change leads, then the objectives.", from: "Finish a workout", demo: on({ finishedId: WENT_UP.lastId }, WENT_UP) },
      { id: "finish-quiet", title: "Nothing moved", note: "The common case, said plainly.", from: "Finish a workout", demo: on({ finishedId: NOTHING_MOVED.lastId }, NOTHING_MOVED) },
      { id: "finish-letter", title: "A new grade from training", note: "A logged run or set can earn a letter too.", from: "Finish a workout", demo: on({ finishedId: NEW_LETTER.lastId }, NEW_LETTER) },
      { id: "finish-extra", title: "Not on the plan", note: "Still counts toward your grades.", from: "Finish an extra workout", demo: on({ finishedId: UNPLANNED.lastId }, UNPLANNED) },
    ],
  },
  {
    name: "Logging and history", note: "Adding what you did, and looking back at it.",
    views: [
      { id: "log-gym", title: "Log a gym session", note: "For a workout you didn't track live.", from: "+ on Today", demo: on({ logOpen: true }) },
      { id: "log-run", title: "Log a run", note: "Opens filled in from the plan.", from: "Log it, on Today", demo: on({ logOpen: true, logPreset: { type: "Cardio", title: "Easy run" } }) },
      { id: "session", title: "A gym session", note: "What it moved, every set, and the muscles it loaded.", from: "Tap a session on Today", demo: on({ sessionDetailId: strengthSession }) },
      { id: "session-run", title: "A run", note: "The same page for cardio, against your earlier runs.", from: "Tap a run on Today", demo: on({ sessionDetailId: runSession }) },
      { id: "session-edit", title: "Edit a session", old: true, note: "Fix a set, the title or the notes.", from: "Edit session, in a session's menu", demo: on({ sessionDetailId: strengthSession, sessionEditId: strengthSession }) },
      { id: "exercise", title: "One exercise", old: true, note: "Its history, projection and where you rank for your build.", from: "Tap an exercise in a session", demo: on({ exDetail: { kind: "strength", exerciseId: "barbell-bench-press" } }) },
    ],
  },
  {
    name: "Planning", note: "Goals, the week and the routines in it.",
    views: [
      { id: "goal", title: "One goal", note: "The current score, the target gate and when you're likely to reach it.", from: "Tap a goal on Plan or Today", demo: on({ tab: "plan", goalDetailId: SAMPLE.goals[0].id }) },
      { id: "goal-new", title: "New goal", note: "Pick what to get better at and how far.", from: "New goal, on Plan", demo: on({ tab: "plan", goalOpen: true }) },
      { id: "week", title: "Edit your week", old: true, note: "What happens on each day, with templates to start from.", from: "Edit, on Plan", demo: on({ tab: "plan", planEditorOpen: true }) },
      { id: "routine", title: "Build a routine", old: true, note: "Exercises, sets and rep ranges.", from: "New routine, on Start a workout", demo: on({ tab: "plan", routineEditorOpen: true }) },
    ],
  },
  {
    name: "First run", note: "From opening the app to the first grade.",
    views: [
      { id: "welcome", title: "Welcome", old: true, note: "What Peak does.", demo: on({}, FRESH) },
      { id: "health", title: "Health data", old: true, note: "Connect it or type things in.", from: "Begin", demo: on({}, FRESH), steps: ["Begin"] },
      { id: "build", title: "Your build", old: true, note: "Sex, height and birth date set who you're compared with.", from: "Continue", demo: on({}, FRESH), steps: ["Begin", "Enter manually", "Continue"] },
      { id: "body", title: "Weight", old: true, note: "Optional.", from: "Continue", demo: on({}, FRESH), steps: ["Begin", "Enter manually", "Continue", ...BUILD] },
      { id: "baseline", title: "First tests", old: true, note: "Do any, or skip them all.", from: "Continue", demo: on({}, FRESH), steps: ["Begin", "Enter manually", "Continue", ...BUILD, "Continue"] },
      { id: "stats-new", title: "Stats before any grade", note: "Three quick tests lead to an overall letter.", from: "Finish the first run", demo: on({ tab: "stats" }, NEW_USER) },
      { id: "plan-new", title: "Plan, empty", note: "No goal and no week yet.", demo: on({ tab: "plan" }, NEW_USER) },
      { id: "coach-new", title: "Coach, empty", note: "Nothing to go on yet, and it says so.", demo: on({ tab: "coach" }, NEW_USER) },
    ],
  },
];
