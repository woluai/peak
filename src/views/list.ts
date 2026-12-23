// Every screen in the app and the states worth designing for. Each one is the real
// screen on sample data, so this list can't drift from the app; a new screen gets a line here.
import type { Demo, UIState } from "../store";
import type { PeakData } from "../types";
import { EASY_RUN, FOLLOWING, LIVE, LIVE_START, NEW_LETTER, NEW_USER, NOTHING_MOVED, PUSH_DAY, SAMPLE, UNPLANNED, WENT_UP, km5, reach, todayIs, withTests } from "./sample";
import { emptyPeakData } from "../defaults";

/** A step to reach a state the store doesn't hold: a button's text to press, or [selector, value] to fill in. */
export type Step = string | [selector: string, value: string];
export type View = { id: string; title: string; note: string; from?: string; demo: Demo; steps?: Step[]; old?: boolean }; // old = not restyled yet
export type Group = { name: string; note: string; views: View[] };

const on = (ui: Partial<UIState> = {}, data: PeakData = SAMPLE, activeSession?: Demo["activeSession"]): Demo => ({ data, ui, activeSession, following: data.sessions.length ? FOLLOWING : [] });
const PASS = km5(1531), MISS = km5(1565), FIRST = reach(34);
const result = (r: typeof PASS): Demo => on({ tab: "train", testLeaf: r.leafId, testResultId: r.id }, withTests(SAMPLE, r));
const strengthSession = SAMPLE.sessions.find((x) => x.title === "Push Day")!.id;
const runSession = SAMPLE.sessions.find((x) => x.title === "Long run")!.id;
const FRESH = emptyPeakData();
const BUILD: Step[] = ["Male", ['input[placeholder="178"]', "178"], ['input[type="date"]', "1995-06-01"], "Continue"];

export const GROUPS: Group[] = [
  {
    name: "The three tabs", note: "Home is people, Train is your goal and your week, You is your rank and your log. The coach is a chat, top right on all three.",
    views: [
      { id: "home", title: "Home", note: "Weeks kept in a row, this week's days, then the people you follow.", demo: on() },
      { id: "train", title: "Train", note: "The main goal in real numbers, the week, and each of today's sessions with its own Start.", demo: on({ tab: "train" }) },
      { id: "you", title: "You", note: "Your rank, and six stats on one graph, then strong and weak muscles on the body. The dotted line is four weeks ago.", demo: on({ tab: "you" }) },
      { id: "you-workouts", title: "You, workouts", note: "Everything you've logged. A row under the numbers says what it beat and by how much.", from: "Workouts, on You", demo: on({ tab: "you", youTab: "workouts" }) },
    ],
  },
  {
    name: "Train through the week", note: "The same screen in each of its other states.",
    views: [
      { id: "train-run", title: "A run day", note: "One planned run. Peak doesn't record runs yet, so the button logs it.", demo: on({ tab: "train" }, todayIs(SAMPLE, EASY_RUN)) },
      { id: "train-live", title: "Mid-workout", note: "What to beat ticks itself as sets are logged.", from: "Minimize a workout", demo: on({ tab: "train" }, SAMPLE, LIVE) },
      { id: "train-done", title: "Finished", note: "What was met, where the stat stands, and a way back to what moved.", demo: on({ tab: "train" }, WENT_UP) },
      { id: "train-past", title: "Another day", note: "Tap any day to see what it held.", from: "Tap a day", demo: on({ tab: "train" }), steps: ["Monday"] },
      { id: "train-rest", title: "Rest day", note: "Costs nothing and asks for nothing.", demo: on({ tab: "train" }, todayIs(SAMPLE, [])) },
    ],
  },
  {
    name: "The coach", note: "A chat. It opens with the one thing it noticed, and every answer comes from your own numbers.",
    views: [
      { id: "coach", title: "A session you keep missing", note: "Five weeks of the plan, and a way to move it.", from: "The coach, top right", demo: on({ tab: "train", coachOpen: true }) },
      { id: "coach-move", title: "Moving it", note: "The days with the most room. Undo puts it back.", from: "Try another day", demo: on({ tab: "train", coachOpen: true }), steps: ["Try another day", "Saturday, a rest day"] },
      { id: "coach-limit", title: "What's holding you back", note: "With nothing missed, it leads with your weakest area.", demo: on({ tab: "you", coachOpen: true }, todayIs(SAMPLE, PUSH_DAY)) },
      { id: "coach-ask", title: "Asking a question", note: "Only questions it can answer are offered.", from: "Tap a question", demo: on({ tab: "you", coachOpen: true }, todayIs(SAMPLE, PUSH_DAY)), steps: ["Where can I gain"] },
    ],
  },
  {
    name: "One stat", note: "A rank turned into a goal: what the next one takes, in real numbers for your build.",
    views: [
      { id: "stat-stamina", title: "Stamina", note: "The line toward the next rank with a date from your real pace, then what every rank takes.", from: "Tap a stat on You", demo: on({ tab: "train", statOpen: "stamina" }) },
      { id: "stat-strength", title: "Strength", note: "The same page plus the body: a map you can replay, what improved, lift curves and every muscle.", from: "Tap Strength on You", demo: on({ tab: "train", statOpen: "strength" }) },
      { id: "stat-muscle", title: "Strength, one muscle", note: "The same page, opened at the muscle you tapped.", from: "Tap a muscle on You", demo: on({ tab: "you", statOpen: "strength", statMuscles: true, selMuscle: "quads" }) },
      { id: "stat-mobility", title: "Not tested yet", note: "No rank, but the targets are already there.", from: "Tap a stat without a rank", demo: on({ tab: "train", statOpen: "mobility" }) },
      { id: "recovery", title: "Recovery", old: true, note: "How fresh each muscle is, from what you logged.", from: "Recovery, under your stats", demo: on({ tab: "train", recoveryOpen: true }) },
      { id: "composition", title: "Weight and body fat", note: "Shown on You, never ranked.", from: "Update, under Composition", demo: on({ tab: "you", benchOpen: true, benchLeaf: "body_composition.ffmi" }) },
    ],
  },
  {
    name: "Rank tests", note: "Training brings you to the line; a test settles it. A miss costs nothing.",
    views: [
      { id: "test-before", title: "Before a test", note: "The result to beat, where you stand and how to do it.", from: "Take the test, on a stat", demo: on({ tab: "train", testLeaf: "aerobic.5k" }) },
      { id: "test-early", title: "Too early", note: "More than three points short, so the page says to keep training.", from: "Test, in the coach or a goal", demo: on({ tab: "train", testLeaf: "strength.bench_1rm" }) },
      { id: "test-new", title: "First time", note: "Nothing to pass or miss; any result gives a rank.", from: "Take the first test", demo: on({ tab: "train", testLeaf: "mobility.spine" }) },
      { id: "result", title: "Enter a result", note: "Reps, a clock, a distance or a load, depending on the test.", from: "Enter your result", demo: on({ tab: "train", testLeaf: "aerobic.5k", benchOpen: true, benchLeaf: "aerobic.5k" }) },
      { id: "test-letter", title: "A new rank", note: "The one big moment in the app. Tap to go on.", from: "Pass a test", demo: result(PASS) },
      { id: "test-passed", title: "Passed", note: "The change, the margin, and what the next rank takes.", from: "Tap the letter", demo: result(PASS), steps: ["5\u00a0km test passed"] },
      { id: "test-missed", title: "Missed", note: "How far short, and the points it still earned.", from: "Miss a test", demo: result(MISS) },
      { id: "test-first", title: "First result", note: "Where a test starts.", from: "Log a first result", demo: result(FIRST) },
    ],
  },
  {
    name: "Working out", note: "From choosing a workout to seeing what it did.",
    views: [
      { id: "start", title: "Start a workout", old: true, note: "Today's plan, an empty workout, or a routine.", from: "Do something else, on Train", demo: on({ startOpen: true }) },
      { id: "live-start", title: "Workout, first set", note: "The set table with one objective per exercise.", from: "Start, on Train", demo: on({ activeOpen: true }, SAMPLE, LIVE_START) },
      { id: "live", title: "Workout, resting", note: "Two sets in: an objective met and the rest timer pinned to the bottom.", from: "Tick a set", demo: on({ activeOpen: true }, SAMPLE, LIVE) },
      { id: "picker", title: "Add an exercise", old: true, note: "Search, or browse by category and muscle.", from: "Add exercise, in a workout", demo: on({ activeOpen: true }, SAMPLE, LIVE_START), steps: ["Add exercise"] },
      { id: "picker-show", title: "See how it's done", old: true, note: "Thirteen lifts play on the 3D figure, with the muscles they work lit.", from: "Play, beside an exercise", demo: on({ activeOpen: true }, SAMPLE, LIVE_START), steps: ["Add exercise", ['input[placeholder^="Search"]', "bench press"], "Show how to do Barbell Bench Press"] },
      { id: "finish-up", title: "A stat went up", note: "The change leads, then the objectives.", from: "Finish a workout", demo: on({ finishedId: WENT_UP.lastId }, WENT_UP) },
      { id: "finish-quiet", title: "Nothing moved", note: "The common case, said plainly.", from: "Finish a workout", demo: on({ finishedId: NOTHING_MOVED.lastId }, NOTHING_MOVED) },
      { id: "finish-letter", title: "A new rank from training", note: "A logged run or set can earn a letter too.", from: "Finish a workout", demo: on({ finishedId: NEW_LETTER.lastId }, NEW_LETTER) },
      { id: "finish-extra", title: "Not on the plan", note: "Still counts toward your ranks.", from: "Finish an extra workout", demo: on({ finishedId: UNPLANNED.lastId }, UNPLANNED) },
    ],
  },
  {
    name: "Logging and history", note: "Adding what you did, and looking back at it.",
    views: [
      { id: "log-gym", title: "Log a gym session", note: "For a workout you didn't track live.", from: "Log a past workout, on Train", demo: on({ logOpen: true }) },
      { id: "log-run", title: "Log a run", note: "Opens filled in from the plan.", from: "Log it, on Train", demo: on({ logOpen: true, logPreset: { type: "Cardio", title: "Easy run" } }) },
      { id: "session", title: "A gym session", note: "What it moved, every set, and the muscles it loaded.", from: "Tap a session on You", demo: on({ sessionDetailId: strengthSession }) },
      { id: "session-run", title: "A run", note: "The same page for cardio, against your earlier runs.", from: "Tap a run on You", demo: on({ sessionDetailId: runSession }) },
      { id: "session-edit", title: "Edit a session", old: true, note: "Fix a set, the title or the notes.", from: "Edit session, in a session's menu", demo: on({ sessionDetailId: strengthSession, sessionEditId: strengthSession }) },
      { id: "exercise", title: "One exercise", old: true, note: "The lift itself where there is an animation, then its history, projection and where you rank for your build.", from: "Tap an exercise in a session", demo: on({ exDetail: { kind: "strength", exerciseId: "barbell-bench-press" } }) },
    ],
  },
  {
    name: "Planning", note: "Goals, the week and the routines in it.",
    views: [
      { id: "goal", title: "One goal", note: "The current score, the target gate and when you're likely to reach it.", from: "Tap a goal on Train", demo: on({ tab: "train", goalDetailId: SAMPLE.goals[0].id }) },
      { id: "goal-new", title: "New goal", note: "Pick what to get better at and how far.", from: "New goal, on Train", demo: on({ tab: "train", goalOpen: true }) },
      { id: "week", title: "Edit your week", note: "Any number of sessions a day. Drag one to another day, or tap it.", from: "Edit your week, on Train", demo: on({ tab: "train", planEditorOpen: true }) },
      { id: "week-move", title: "Move without dragging", note: "The same move by tapping, and a run's name and distance.", from: "Tap a session in the week", demo: on({ tab: "train", planEditorOpen: true }), steps: ["Intervals, Friday"] },
      { id: "week-add", title: "Add to a day", note: "Pick more than one day to add it to each.", from: "Tap a day in the week", demo: on({ tab: "train", planEditorOpen: true }), steps: ["Add to Monday"] },
      { id: "week-add-run", title: "Add a run", note: "Runs you already do are one tap away.", from: "Run or cardio", demo: on({ tab: "train", planEditorOpen: true }), steps: ["Add to Monday", "Run or cardio"] },
      { id: "week-clash", title: "Undo and a clash", note: "Working the same muscles two days running is pointed out on the day.", demo: on({ tab: "train", planEditorOpen: true }), steps: ["Add to Wednesday", "Lower Body"] },
      { id: "week-new", title: "An empty week", note: "Templates come first until there's something in it.", from: "Choose your days, on Train", demo: on({ tab: "train", planEditorOpen: true }, NEW_USER) },
      { id: "routine", title: "Build a routine", old: true, note: "Exercises, sets and rep ranges.", from: "New routine, on Start a workout", demo: on({ tab: "train", routineEditorOpen: true }) },
    ],
  },
  {
    name: "First run", note: "From opening the app to the first rank.",
    views: [
      { id: "welcome", title: "Welcome", old: true, note: "What Peak does.", demo: on({}, FRESH) },
      { id: "health", title: "Health data", old: true, note: "Connect it or type things in.", from: "Begin", demo: on({}, FRESH), steps: ["Begin"] },
      { id: "build", title: "Your build", old: true, note: "Sex, height and birth date set who you're compared with.", from: "Continue", demo: on({}, FRESH), steps: ["Begin", "Enter manually", "Continue"] },
      { id: "body", title: "Weight", old: true, note: "Optional.", from: "Continue", demo: on({}, FRESH), steps: ["Begin", "Enter manually", "Continue", ...BUILD] },
      { id: "baseline", title: "First tests", old: true, note: "Do any, or skip them all.", from: "Continue", demo: on({}, FRESH), steps: ["Begin", "Enter manually", "Continue", ...BUILD, "Continue"] },
      { id: "you-new", title: "You, before any rank", note: "Three quick tests lead to an overall rank.", from: "Finish the first run", demo: on({ tab: "you" }, NEW_USER) },
      { id: "home-new", title: "Home, first day", note: "Nothing kept yet, and nobody to follow until accounts exist.", demo: on({}, NEW_USER) },
      { id: "train-new", title: "Train, empty", note: "No goal and no week yet.", demo: on({ tab: "train" }, NEW_USER) },
      { id: "coach-new", title: "Coach, empty", note: "Nothing to go on yet, and it says so.", demo: on({ coachOpen: true }, NEW_USER) },
    ],
  },
];
