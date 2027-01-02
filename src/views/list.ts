// Every screen in the app and the states worth designing for. Each one is the real
// screen on sample data, so this list can't drift from the app; a new screen gets a line here.
import { localDayKey } from "../utils/date";
import type { Demo, UIState } from "../store";
import type { Seen } from "../data/photo";
import type { PeakData } from "../types";
import { CUTTING, EASY_RUN, FOLLOWING, GAINING, NO_FAT, HEAVY_DONE, HEAVY_LIVE, HEVY_BODY, HEVY_FILE, HOLD, LAST_SET, LIFT_LETTER, LIVE, LIVE_START, NEW_LETTER, NEW_USER, NOTHING_MOVED, PUSH_DAY, SAMPLE, SWITCHED, UNPLANNED, WENT_UP, km5, reach, todayIs, withTests } from "./sample";
import { DENIED, WARM, going, recorded } from "./sampleRun";
import { emptyPeakData } from "../defaults";
import { trainWeek } from "../engine/today";
import { planItemText } from "../engine/game";
import { writeHevy } from "../data/hevy";

/** A step to reach a state the store doesn't hold: a button's text to press, or [selector, value] to fill in. */
export type Step = string | [selector: string, value: string];
export type View = { id: string; title: string; note: string; from?: string; demo: Demo; steps?: Step[] };
export type Group = { name: string; note: string; views: View[] };

const on = (ui: Partial<UIState> = {}, data: PeakData = SAMPLE, activeSession?: Demo["activeSession"]): Demo => ({ data, ui, activeSession, following: data.sessions.length ? FOLLOWING : [] });
const PASS = km5(1531), MISS = km5(1565), FIRST = reach(34);
const result = (r: typeof PASS): Demo => on({ tab: "today", testLeaf: r.leafId, testResultId: r.id }, withTests(SAMPLE, r));
const strengthSession = SAMPLE.sessions.find((x) => x.title === "Push Day")!.id;
const runSession = SAMPLE.sessions.find((x) => x.title === "Long run")!.id;
const RAN = recorded(SAMPLE), MALL = recorded(SAMPLE, true);
/** The run screen, or what's behind it. */
const run = (seen: Demo["run"], ui: Partial<UIState> = {}): Demo => ({ ...on({ tab: "today", runOpen: true, ...ui }), run: seen });
/** One of today's planned sessions, by the start of its name. */
const planned = (title: string) => {
  const day = trainWeek(SAMPLE, new Date()).days.find((d) => d.isToday)!;
  return { id: day.items.find((x) => planItemText(x, SAMPLE.routines).title.startsWith(title))!.id, day: day.dateKey };
};
const FRESH = emptyPeakData();
const ATE_ALL = SAMPLE.foodLog[SAMPLE.foodLog.length - 7].day; // the last day before today
const NO_WEIGHT: PeakData = { ...NEW_USER, biometric: { ...NEW_USER.biometric!, build: { ...NEW_USER.biometric!.build, bodyweightKg: null } } };
const BUILD: Step[] = ["Male", ['input[placeholder="178"]', "178"], ['input[type="date"]', "1995-06-01"], "Continue"];

const LUNCH = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#2C5A68"/><circle cx="48" cy="48" r="34" fill="#F1F6F5"/><circle cx="48" cy="48" r="25" fill="#FF9C78"/><circle cx="40" cy="42" r="8" fill="#5CC79E"/></svg>');
const ASKS: PeakData = { ...SAMPLE, settings: { ...SAMPLE.settings, coachAsks: true } };
const SEEN: Seen[] = [
  { food: { id: "own_view1", name: "Salmon, baked", per100: { kcal: 206, protein: 22, carbs: 0, fat: 12.4 }, portions: [["1 serving", 140]] }, amount: { g: 140 } },
  { food: { id: "own_view2", name: "Rice, white, cooked", per100: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 }, portions: [["1 cup", 158]] }, amount: { g: 180 } },
];
const ALEX = { email: "alex@example.com", name: "Alex Rivera" };

export const GROUPS: Group[] = [
  {
    name: "The four tabs", note: "Home is people. Today is training and food, a tile each. The coach is a chat. You is your rank and your log.",
    views: [
      { id: "home", title: "Home", note: "Weeks kept in a row, this week's days, then the people you follow.", demo: on() },
      { id: "home-own", title: "Following nobody", note: "Your own workouts, until you follow someone.", demo: { ...on(), following: [] } },
      { id: "train", title: "Today, on Train", note: "The week, the next session with its Start, the day's others, then your goal, your muscles and your last workouts.", demo: on({ tab: "today" }) },
      { id: "food", title: "Today, on Food", note: "The same seven days as rings, the day against its targets, then each meal.", demo: on({ tab: "today", todayOn: "food" }) },
      { id: "you", title: "You", note: "Your rank, and six stats on one graph, then strong and weak muscles on the body. The dotted line is four weeks ago.", demo: on({ tab: "you" }) },
      { id: "you-workouts", title: "You, workouts", note: "This week beside the last ones, then everything you've logged. A row under the numbers says what it beat and by how much.", from: "Workouts, on You", demo: on({ tab: "you", youTab: "workouts" }) },
      { id: "you-exercises", title: "You, exercises", note: "Every exercise you've done, what you did last time and its rank.", from: "Exercises, on You", demo: on({ tab: "you", youTab: "exercises" }) },
    ],
  },
  {
    name: "Train through the week", note: "The same screen in each of its other states.",
    views: [
      { id: "train-run", title: "A run day", note: "One planned run, with its own Start.", demo: on({ tab: "today" }, todayIs(SAMPLE, EASY_RUN)) },
      { id: "train-live", title: "Mid-workout", note: "The bar goes with you to every tab. Its pale part is the rest that's left.", from: "Minimize a workout", demo: on({ tab: "today" }, SAMPLE, LIVE) },
      { id: "train-look", title: "Before you start", note: "The first lift drawn, then every exercise with what to beat.", from: "Tap the workout", demo: on({ tab: "today", planOpen: planned("Push Day") }) },
      { id: "train-look-run", title: "A run, before you start", note: "Repeats drawn as repeats; any other run beside your last few.", from: "Tap the run", demo: on({ tab: "today", planOpen: planned("Intervals") }) },
      { id: "train-done", title: "Finished", note: "What's left moves up. Press the finished one for what moved.", demo: on({ tab: "today" }, WENT_UP) },
      { id: "train-past", title: "Another day", note: "Tap any day to see what it held. One you missed still has its Start.", from: "Tap a day", demo: on({ tab: "today" }), steps: ["Monday"] },
      { id: "train-rest", title: "Rest day", note: "Costs nothing and asks for nothing.", demo: on({ tab: "today" }, todayIs(SAMPLE, [])) },
    ],
  },
  {
    name: "The coach", note: "A chat: messages, quick replies and a box to type in. A message can hold a component, live and pressable, drawn from your own log.",
    views: [
      { id: "coach", title: "It noticed something", note: "It opens with a session you keep missing.", from: "Coach", demo: on({ tab: "coach" }) },
      { id: "coach-move", title: "Moving a session", note: "The days with the most room. Undo puts it back.", from: "Try another day", demo: on({ tab: "coach" }), steps: ["Try another day", "Saturday, a rest day"] },
      { id: "coach-start", title: "Nothing to report", note: "It waits for a question.", demo: on({ tab: "coach" }, todayIs(SAMPLE, PUSH_DAY)) },
      { id: "coach-ask", title: "A few questions", note: "Tapped or typed, the answer is the same.", from: "Tap a question", demo: on({ tab: "coach" }, todayIs(SAMPLE, PUSH_DAY)), steps: ["What's on today?", "How's my food today?"] },
      { id: "coach-goals", title: "Its goals", note: "The first as its line to the target, the rest as bars.", demo: on({ tab: "coach" }, todayIs(SAMPLE, PUSH_DAY)), steps: ["How are my goals going?"] },
      { id: "coach-limit", title: "One score", note: "Its history, the next rank, and a way to test again.", demo: on({ tab: "coach" }, todayIs(SAMPLE, PUSH_DAY)), steps: ["What's holding me back?"] },
      { id: "coach-tests", title: "Several scores", note: "The three lowest.", demo: on({ tab: "coach" }), steps: [["textarea", "where can I gain the most?"], "Send"] },
      { id: "coach-new-tests", title: "Tests not taken", note: "A name and its button.", demo: on({ tab: "coach" }), steps: [["textarea", "what should I test next?"], "Send"] },
      { id: "coach-plan", title: "The plan", note: "Every session over five weeks.", demo: on({ tab: "coach" }), steps: [["textarea", "am I keeping to the plan?"], "Send"] },
      { id: "coach-wolu", title: "Wolu answers", note: "Any question, from your own log. It can offer to move a session.", demo: { ...on({ tab: "coach", coachChat: [
        { me: true, say: ["I keep skipping intervals. What should I do?"] },
        { say: ["Friday is the problem: Push Day and leg day the day before crowd them out.", { show: "weeks", item: "i4" }, "Wednesday is free, with an easy run before it. Your 5 km needs the speed work."], choices: [{ label: "Move Intervals to Wednesday" }, { label: "How are my goals going?" }] },
      ] }, ASKS), who: ALEX } },
      { id: "coach-busy", title: "Thinking", note: "Send is Stop until it's done.", demo: { ...on({ tab: "coach", coachChat: [{ me: true, say: ["Is my bench stuck?"] }, { say: [], busy: 1 }] }, ASKS), who: ALEX } },
      { id: "coach-down", title: "No connection", note: "It says so, then answers what the rules can.", demo: { ...on({ tab: "coach", coachChat: [{ me: true, say: ["What's on today?"] }, { say: ["Can't reach Wolu. Check your connection.", "1 of 6 sessions done this week.", { show: "day", day: localDayKey() }] }] }, ASKS), who: ALEX } },
      { id: "coach-files", title: "Pictures and files", note: "What you sent sits over your words.", from: "+", demo: { ...on({ tab: "coach", coachChat: [
        { me: true, say: ["Does this fit today?"], files: [{ name: "lunch.png", size: 1_840_000, url: LUNCH }, { name: "Blood test.pdf", size: 212_000 }] },
        { say: ["Yes. It looks like about 35 g of protein, which is most of what you had left.", { show: "food", day: localDayKey() }] },
      ] }, ASKS), who: ALEX } },
      { id: "coach-lifts", title: "Sets in words", note: "Say what you did. Check the equipment, then add it to the workout you're in, to today's, or as a new one.", demo: { ...on({ tab: "coach", coachChat: [
        { me: true, say: ["Did 3 sets of 8 with 30s on dumbbell bench, then curls, 25 for 12 and 10"] },
        { say: ["Check the equipment, then add them.", { show: "lifts", day: localDayKey(), rows: [
          { exerciseId: "dumbbell-bench-press", sets: [8, 8, 8].map((reps) => ({ weightKg: 30, reps })) },
          { exerciseId: "barbell-curl", sets: [12, 10].map((reps) => ({ weightKg: 25, reps })) },
        ] }] },
      ] }, ASKS, LIVE), who: ALEX } },
      { id: "coach-food", title: "Food from a photo", note: "Send one with +. Correct what's wrong, then add it to today.", from: "+", demo: { ...on({ tab: "coach", coachChat: [
        { me: true, say: ["Lunch"], files: [{ name: "lunch.png", size: 1_840_000, url: LUNCH }] },
        { say: ["Looks like a good one after your run.", { show: "add", meal: "lunch", seen: SEEN }] },
      ] }, ASKS), who: ALEX } },
      { id: "coach-live", title: "Mid-workout", note: "The live bar sits under the box.", demo: on({ tab: "coach" }, SAMPLE, LIVE) },
    ],
  },
  {
    name: "One stat", note: "A rank turned into a goal: what the next one takes, in real numbers for your build.",
    views: [
      { id: "stat-stamina", title: "Stamina", note: "The line toward the next rank with a date from your real pace, then what every rank takes.", from: "Tap a stat on You", demo: on({ tab: "today", statOpen: "stamina" }) },
      { id: "stat-strength", title: "Strength", note: "The same page plus every lift's rank, then the body: a map you can replay and every muscle by score.", from: "Tap Strength on You", demo: on({ tab: "today", statOpen: "strength" }) },
      { id: "stat-muscle", title: "Strength, one muscle", note: "The same page, opened at the muscle you tapped.", from: "Tap a muscle on You", demo: on({ tab: "you", statOpen: "strength", statMuscles: true, selMuscle: "quads" }) },
      { id: "stat-mobility", title: "Not tested yet", note: "No rank, but the targets are already there.", from: "Tap a stat without a rank", demo: on({ tab: "today", statOpen: "mobility" }) },
      { id: "recovery", title: "Recovery", note: "How fresh each muscle is, from what you logged.", from: "Recovery, on You", demo: on({ tab: "today", recoveryOpen: true }) },
    ],
  },
  {
    name: "Strength standards", note: "What each rank takes, on every lift that studies agree about.",
    views: [
      { id: "standards", title: "Every lift", note: "What someone like you typically lifts, with your own rank beside it.", from: "Strength standards, on You or Strength", demo: on({ tab: "you", youTab: "exercises", standards: ["all"] }) },
      { id: "standards-lift", title: "One lift", note: "Your rank, what each one takes, then the same by height or by age. Your own row is marked.", from: "Tap a lift", demo: on({ tab: "you", youTab: "exercises", standards: ["all", "barbell-bench-press"] }) },
      { id: "standards-women", title: "The other table", note: "Men's and women's numbers are both there to read.", from: "Women, on a lift", demo: on({ tab: "you", youTab: "exercises", standards: ["all", "barbell-bench-press"] }), steps: ["Women"] },
      { id: "standards-pullup", title: "Pull-ups", note: "In reps at your own weight. The tables give the weight added for one rep.", demo: on({ tab: "you", youTab: "exercises", standards: ["all", "pullup"] }) },
      { id: "standards-how", title: "How the ranks work", note: "Who can reach each letter, who you're compared with and every source.", from: "ⓘ, on the standards", demo: on({ tab: "you", youTab: "exercises", standards: ["all", "how"] }) },
      { id: "standards-new", title: "Before any lift", note: "The numbers are there before you've done anything.", demo: on({ tab: "you", youTab: "exercises", standards: ["all"] }, NEW_USER) },
    ],
  },
  {
    name: "Rank tests", note: "Training brings you to the line; a test settles it. A miss costs nothing.",
    views: [
      { id: "test-before", title: "Before a test", note: "The result to beat, where you stand and how to do it.", from: "Take the test, on a stat", demo: on({ tab: "today", testLeaf: "aerobic.5k" }) },
      { id: "test-early", title: "Too early", note: "More than three points short, so it says when it opens.", from: "Test, in the coach or a goal", demo: on({ tab: "today", testLeaf: "strength.bench_1rm" }) },
      { id: "test-new", title: "First time", note: "Nothing to pass or miss; any result gives a rank.", from: "Take the first test", demo: on({ tab: "today", testLeaf: "mobility.spine" }) },
      { id: "result", title: "Enter a result", note: "Reps, a clock, a distance or a load, depending on the test.", from: "Enter your result", demo: on({ tab: "today", testLeaf: "aerobic.5k", benchOpen: true, benchLeaf: "aerobic.5k" }) },
      { id: "test-letter", title: "A new rank", note: "The one big moment in the app. Tap to go on.", from: "Pass a test", demo: result(PASS) },
      { id: "test-passed", title: "Passed", note: "The change, the margin, and what the next rank takes.", from: "Tap the letter", demo: result(PASS), steps: ["5\u00a0km test passed"] },
      { id: "test-missed", title: "Missed", note: "How far short, and the points it still earned.", from: "Miss a test", demo: result(MISS) },
      { id: "test-first", title: "First result", note: "Where a test starts.", from: "Log a first result", demo: result(FIRST) },
    ],
  },
  {
    name: "Working out", note: "From choosing a workout to seeing what it did.",
    views: [
      { id: "start", title: "Start a workout", note: "The ones you did last, then your routines by folder. Ready-made ones open below.", from: "Pick another, on Train", demo: on({ tab: "today", startOpen: true }) },
      { id: "live-start", title: "Workout, first set", note: "A card for each exercise: the muscles it works, one goal, and last time's sets.", from: "Start, on Train", demo: on({ activeOpen: true }, SAMPLE, LIVE_START) },
      { id: "live", title: "Workout, resting", note: "Two sets in: a goal met, and the one rest timer pinned to the bottom.", from: "Tick a set", demo: on({ activeOpen: true }, SAMPLE, LIVE) },
      { id: "live-sets", title: "Warm-ups, supersets and drop sets", note: "The number of a set opens its kinds. A superset's cards touch, and it rests once both are done.", from: "Tap a set's number", demo: on({ activeOpen: true }, SAMPLE, HEAVY_LIVE) },
      { id: "live-gear", title: "Other equipment", note: "The sets you ticked stay as they were. The rest start from what you last did on the other one.", from: "The equipment, on an exercise", demo: on({ activeOpen: true }, SAMPLE, SWITCHED) },
      { id: "live-lead", title: "Get into position", note: "Three seconds before a hold is on the clock.", from: "Start timer, under a hold", demo: on({ activeOpen: true }, SAMPLE, LAST_SET), steps: ["Start timer"] },
      { id: "live-hold", title: "A hold on the clock", note: "It rings at your target and keeps counting until you stop.", demo: on({ activeOpen: true }, SAMPLE, HOLD) },
      { id: "live-save", title: "Save it", note: "Its name, when it was, a note, and what happens to the sets you didn't tick.", from: "Finish workout", demo: on({ activeOpen: true }, SAMPLE, LAST_SET), steps: ["Finish workout"] },
      { id: "picker", title: "Add an exercise", note: "Your recent ones first, then everything, one row a movement with the equipment you last used. Pick as many as you like.", from: "Add exercise, in a workout", demo: on({ activeOpen: true }, SAMPLE, LIVE_START), steps: ["Add exercise"] },
      { id: "picker-gear", title: "Choose the equipment", note: "Each keeps its own history, records and rank.", from: "The equipment, on a movement", demo: on({ activeOpen: true }, SAMPLE, LIVE_START), steps: ["Add exercise", ['input[placeholder^="Search"]', "bench press"], "Bench Press, equipment"] },
      { id: "picker-show", title: "See how it's done", note: "Play shows the lift inside the list, with the muscles it works lit.", from: "Play, beside an exercise", demo: on({ activeOpen: true }, SAMPLE, LIVE_START), steps: ["Add exercise", ['input[placeholder^="Search"]', "bench press"], "Show how to do Bench Press (Barbell)"] },
      { id: "finish-up", title: "A stat went up", note: "The change leads, then what it beat and what was met.", from: "Finish a workout", demo: on({ finishedId: WENT_UP.lastId }, WENT_UP) },
      { id: "finish-quiet", title: "Nothing moved", note: "The common case: what it loaded and the numbers.", from: "Finish a workout", demo: on({ finishedId: NOTHING_MOVED.lastId }, NOTHING_MOVED) },
      { id: "finish-letter", title: "A new rank from training", note: "A logged run or set can earn a letter too.", from: "Finish a workout", demo: on({ finishedId: NEW_LETTER.lastId }, NEW_LETTER) },
      { id: "finish-lift", title: "A lift got a new rank", note: "Every lift has its own letter, so one can move when the stat's doesn't.", from: "Finish a workout", demo: on({ finishedId: LIFT_LETTER.lastId }, LIFT_LETTER) },
      { id: "finish-lift-list", title: "New ranks, by lift", note: "Each one opens its exercise.", from: "Tap the letter", demo: on({ finishedId: LIFT_LETTER.lastId }, LIFT_LETTER), steps: ["Incline Dumbbell Press"] },
      { id: "finish-extra", title: "Not on the plan", note: "A workout the plan didn't ask for.", from: "Finish an extra workout", demo: on({ finishedId: UNPLANNED.lastId }, UNPLANNED) },
    ],
  },
  {
    name: "Running", note: "Recording one with the phone's GPS, and everything kept from it. All of it stays on the phone.",
    views: [
      { id: "run-ready", title: "Before you start", note: "The GPS warms up here, so the start is where you started.", from: "Run, on Train", demo: run(WARM, { runPlan: { activity: "run", title: "Long run", m: 13000 } }) },
      { id: "run-denied", title: "Location is off", note: "Says why it can't start, and where to change it.", demo: run(DENIED) },
      { id: "run-lead", title: "Starting", note: "Three seconds to put the phone away.", from: "Start run", demo: run(WARM), steps: ["Start run"] },
      { id: "run-live", title: "Running", note: "One number and two figures, big enough to read mid-stride.", demo: run(going(4.42)) },
      { id: "run-goal", title: "With a target", note: "The bar fills, and the line under the figures says what's left.", demo: run(going(8.2, { m: 13000 })) },
      { id: "run-locked", title: "Locked", note: "Rain and pockets can't press anything.", from: "The lock", demo: run(going(4.42)), steps: ["Lock the screen"] },
      { id: "run-paused", title: "Paused", note: "The GPS is off until you carry on.", from: "Pause", demo: run(going(5.3, { paused: true })) },
      { id: "run-save", title: "Saving it", note: "Where it went, a name and a note.", from: "Finish", demo: run(going(5.3, { paused: true })), steps: ["Finish"] },
      { id: "run-mini", title: "Minimized", note: "It keeps going while you look around.", demo: run(going(4.42), { runOpen: false }) },
      { id: "run-page", title: "A recorded run", note: "The map, pace and hills, every kilometre, and its best times.", from: "Tap a run", demo: on({ sessionDetailId: RAN.lastId }, RAN) },
      { id: "run-map", title: "Its map", note: "Drag and pinch to look around, or press play.", from: "Tap the map", demo: on({ sessionDetailId: RAN.lastId, mapId: RAN.lastId }, RAN) },
      { id: "run-replay", title: "Played back", note: "The camera follows you round. Drag the ruler to look anywhere.", from: "Replay", demo: on({ sessionDetailId: RAN.lastId, mapId: RAN.lastId, mapPlay: true }, RAN) },
      { id: "run-satellite", title: "From above", note: "Satellite photos, on runs in the US.", from: "Satellite", demo: on({ sessionDetailId: MALL.lastId, mapId: MALL.lastId, mapPlay: true }, MALL), steps: ["Satellite"] },
      { id: "run-bare", title: "Without streets", note: "With streets off, or no connection: only the line.", demo: on({ sessionDetailId: RAN.lastId, mapId: RAN.lastId, mapPlay: true }, { ...RAN, unitSystem: "imperial", settings: { ...RAN.settings, streets: false } }) },
      { id: "run-feed", title: "In your log", note: "The route leads, then what it beat.", demo: on({ tab: "you", youTab: "workouts" }, RAN) },
      { id: "run-all", title: "All your running", note: "Everywhere you've been on one map, and your best time at each distance.", from: "Running, on You", demo: on({ tab: "you", youTab: "workouts", runsOpen: true }, RAN) },
    ],
  },
  {
    name: "Logging and history", note: "Adding what you did, and looking back at it.",
    views: [
      { id: "log-gym", title: "Log a gym session", note: "For a workout you didn't track live.", from: "+ by Past workouts, on Train", demo: on({ logOpen: true }) },
      { id: "log-run", title: "Log a run", note: "Opens filled in from the plan.", from: "Log it, on Train", demo: on({ logOpen: true, logPreset: { type: "Cardio", title: "Easy run" } }) },
      { id: "session", title: "A gym session", note: "The muscles it loaded, which open their own page, what it beat and every set.", from: "Tap a session on You", demo: on({ sessionDetailId: strengthSession }) },
      { id: "session-sets", title: "Every kind of set", note: "Warm-ups, a superset, a drop set and a hold, with your notes where you wrote them.", demo: on({ sessionDetailId: HEAVY_DONE.lastId }, HEAVY_DONE) },
      { id: "session-run", title: "A run", note: "The same page for cardio, against your earlier runs.", from: "Tap a run on You", demo: on({ sessionDetailId: runSession }) },
      { id: "session-edit", title: "Edit a session", note: "Fix a set, the title or the notes.", from: "Edit session, in a session's menu", demo: on({ sessionDetailId: strengthSession, sessionEditId: strengthSession }) },
      { id: "exercise", title: "One exercise", note: "Your rank in a row that opens its standards, then the chart, records and past sets. Press and drag the line to read a day.", from: "Tap an exercise anywhere", demo: on({ exDetail: { kind: "strength", exerciseId: "barbell-bench-press" } }) },
      { id: "exercise-body", title: "A bodyweight exercise", note: "Ranked and charted by reps until weight is added.", demo: on({ exDetail: { kind: "strength", exerciseId: "pullup" } }) },
      { id: "exercise-new", title: "Never done", note: "What people like you lift, and the muscles it works.", demo: on({ exDetail: { kind: "strength", exerciseId: "barbell-deadlift" } }) },
      { id: "exercise-none", title: "A lift with no rank", note: "No rank row. Why is behind the ⓘ.", demo: on({ exDetail: { kind: "strength", exerciseId: "leg-press" } }) },
      { id: "library", title: "Every exercise", note: "The same list, to look one up. Filter it by muscle or equipment.", from: "All exercises, on You", demo: on({ tab: "you", youTab: "exercises", libraryOpen: true }) },
      { id: "library-none", title: "Nothing by that name", note: "The search becomes the name of your own exercise.", demo: on({ tab: "you", youTab: "exercises", libraryOpen: true }), steps: [['input[placeholder="Search"]', "Viking press"]] },
      { id: "exercise-form", title: "Your own exercise", note: "How a set is written down decides which columns it gets in a workout.", from: "New exercise, in any list of exercises", demo: on({ tab: "you", youTab: "exercises", libraryOpen: true }), steps: ["New exercise"] },
      { id: "history", title: "Your training", note: "A bar for each week, a calendar, and this week's muscles.", from: "This week, on You", demo: on({ tab: "you", youTab: "workouts", historyOpen: true }) },
      { id: "muscles", title: "Muscles worked", note: "The sets each muscle got this week, the weeks before it, and where the sets went.", from: "Muscles this week, on Train", demo: on({ tab: "today", muscles: { by: "week" } }) },
      { id: "muscles-one", title: "One muscle", note: "Its sets, the exercises they came from, and how the last six weeks compare.", from: "Tap a muscle", demo: on({ tab: "today", muscles: { by: "week" } }), steps: ["Quads"] },
      { id: "muscles-workout", title: "One workout's muscles", note: "Step back through your workouts with the arrows.", from: "The body on a gym session", demo: on({ sessionDetailId: strengthSession, muscles: { by: "workout", id: strengthSession } }) },
      { id: "muscles-month", title: "A month's muscles", note: "The same page, a month at a time.", from: "Month, on Muscles worked", demo: on({ tab: "today", muscles: { by: "month" } }) },
      { id: "measures", title: "Weight and measurements", note: "One line for each thing you measure.", from: "Weight and measurements, on You", demo: on({ tab: "you", youTab: "workouts", bodyOpen: true }) },
      { id: "measures-add", title: "Add measurements", note: "Last time's numbers are in grey. A blank box is something you didn't measure.", from: "Add measurements", demo: on({ tab: "you", youTab: "workouts", bodyOpen: true }), steps: ["Add measurements", "More"] },
      { id: "exercise-runs", title: "Runs like this one", note: "Only runs of about the same distance, so the pace means something.", from: "All, under a run's recent runs", demo: on({ exDetail: { kind: "cardio", sessionId: runSession, cardioId: SAMPLE.sessions.find((x) => x.id === runSession)!.cardio![0].id } }) },
    ],
  },
  {
    name: "Planning", note: "Goals, the week and the routines in it.",
    views: [
      { id: "goal", title: "One goal", note: "Where you are, your results with the target drawn across, and when you'll likely get there.", from: "Tap a goal on Train", demo: on({ tab: "today", goalDetailId: SAMPLE.goals[0].id }) },
      { id: "goal-new", title: "New goal", note: "Pick what to get better at and how far.", from: "New goal, on Train", demo: on({ tab: "today", goalOpen: "strength" }), steps: ["Back squat", ['input[placeholder="100"]', "120"]] },
      { id: "week", title: "Edit your week", note: "Any number of sessions a day. Drag one to another day, or tap it.", from: "Edit your week, on Train", demo: on({ tab: "today", planEditorOpen: true }) },
      { id: "week-move", title: "Move without dragging", note: "The same move by tapping, and a run's name and distance.", from: "Tap a session in the week", demo: on({ tab: "today", planEditorOpen: true }), steps: ["Intervals, Friday"] },
      { id: "week-add", title: "Add to a day", note: "Pick more than one day to add it to each.", from: "Tap a day in the week", demo: on({ tab: "today", planEditorOpen: true }), steps: ["Add to Monday"] },
      { id: "week-add-run", title: "Add a run", note: "Runs you already do are one tap away.", from: "Run, in Add to a day", demo: on({ tab: "today", planEditorOpen: true }), steps: ["Add to Monday", "Run"] },
      { id: "week-clash", title: "Undo and a clash", note: "Working the same muscles two days running is pointed out on the day.", demo: on({ tab: "today", planEditorOpen: true }), steps: ["Add to Wednesday", "Lower Body"] },
      { id: "week-new", title: "An empty week", note: "Templates come first until there's something in it.", from: "Plan your week, on Train", demo: on({ tab: "today", planEditorOpen: true }, NEW_USER) },
      { id: "routine", title: "Build a routine", note: "The same cards as a workout, with the reps you're aiming for.", from: "Edit, in a routine's menu", demo: on({ tab: "today", routineEditorOpen: true, routineEditId: "r.heavy" }) },
      { id: "routine-new", title: "A new routine", note: "It names itself after what it works until you do.", from: "New routine, on Start a workout", demo: on({ tab: "today", routineEditorOpen: true }) },
    ],
  },
  {
    name: "Weight and body fat", note: "Goals you can reach, never a rank. What's healthy depends on the muscle you have.",
    views: [
      { id: "body-you", title: "On You", note: "At the foot of your stats: what you weigh beside what's healthy for you, and your goals.", demo: on({ tab: "you" }, GAINING) },
      { id: "body-you-no-fat", title: "Without body fat", note: "Muscle can't be told from fat, so it shows what's usual at your height instead.", demo: on({ tab: "you" }, NO_FAT) },
      { id: "body-goal", title: "A weight goal", note: "Your line since you set it and a date from your own pace.", from: "Tap the goal, on Train or You", demo: on({ tab: "today", goalDetailId: GAINING.goals[0].id }, GAINING) },
      { id: "body-goal-train", title: "Leading Train", note: "A weight goal can be the one the page opens on. One that's meant to come down is drawn coming down.", demo: on({ tab: "today" }, CUTTING) },
      { id: "body-goal-new", title: "Setting one", note: "What's healthy for you, how much there is to lose or gain, and how long that takes.", from: "Set a goal, on You", demo: on({ tab: "you", goalOpen: "body_composition" }), steps: [['input[aria-label="Goal, kg"]', "74"]] },
      { id: "body-goal-fat", title: "A body fat goal", note: "The same, with the weight it comes to.", from: "Body fat, on a new goal", demo: on({ tab: "you", goalOpen: "body_composition" }), steps: ["Body fat", ['input[aria-label="Goal, %"]', "14"]] },
      { id: "body-goal-low", title: "Too low", note: "It won't aim for a weight that's underweight, and says when one is under what's healthy.", demo: on({ tab: "you", goalOpen: "body_composition" }), steps: [['input[aria-label="Goal, kg"]', "55"]] },
      { id: "body-ranges", title: "Where the ranges come from", note: "The studies, the pace, the limits, and why a body gets no rank.", from: "The ⓘ by Weight, on You", demo: on({ tab: "you", standards: ["body"] }) },
    ],
  },
  {
    name: "Food", note: "Five thousand built-in foods, packaged ones when you ask for them, and your own.",
    views: [
      { id: "food-yesterday", title: "A whole day", note: "Tap a day; the arrow goes back a week. Going over isn't marked.", from: "Tap a day, on Food", demo: on({ tab: "today", todayOn: "food", foodDay: ATE_ALL }) },
      { id: "food-add", title: "Add food", note: "What this meal usually has, as you last had it. One tap adds.", from: "Add food, or + beside a meal", demo: on({ tab: "today", todayOn: "food", foodAdd: "dinner" }) },
      { id: "food-search", title: "Search", note: "Foods you've had come first, then plain ones.", demo: on({ tab: "today", todayOn: "food", foodAdd: "dinner" }), steps: [['input[aria-label="Search foods"]', "chicken"], "Add Chicken breast, grilled"] },
      { id: "food-photo", title: "From a photo", note: "What's on the plate and about how much. Take one off, or tap it to change the amount.", from: "The camera, on Add food", demo: { ...on({ tab: "today", todayOn: "food", foodAdd: "dinner", foodPhoto: LUNCH }, ASKS), who: ALEX } },
      { id: "food-photo-new", title: "From a photo, first time", note: "It says where photos go before one is sent.", demo: on({ tab: "today", todayOn: "food", foodAdd: "dinner", foodPhoto: "" }) },
      { id: "food-amount", title: "How much", note: "A cup, a slice, grams or ounces.", from: "Tap a food", demo: on({ tab: "today", todayOn: "food", foodAdd: "dinner" }), steps: ["Fish, salmon"] },
      { id: "food-edit", title: "Change it", note: "Its amount or its meal, or take it off.", from: "Tap a meal, then a food", demo: on({ tab: "today", todayOn: "food", foodEdit: SAMPLE.foodLog[SAMPLE.foodLog.length - 1].id }) },
      { id: "food-new", title: "Your own food", note: "What the packet says for one serving. Calories are worked out when left blank.", from: "+, on Add food", demo: on({ tab: "today", todayOn: "food", foodAdd: "dinner" }), steps: ["New food", ['input[aria-label="Name"]', "Chili"]] },
      { id: "food-past", title: "Averages and vitamins", note: "An average day, and what's short in it first.", from: "Averages and vitamins, on Food", demo: on({ tab: "today", todayOn: "food", foodPast: true }) },
      { id: "food-targets", title: "Targets", note: "From your body, your goal and your log, or your own numbers.", from: "Targets, on Food", demo: on({ tab: "today", todayOn: "food", foodTargets: true }) },
      { id: "food-cutting", title: "Losing weight", note: "The goal's pace comes off what you burn.", demo: on({ tab: "today", todayOn: "food", foodTargets: true }, CUTTING) },
      { id: "food-protein", title: "Protein only", note: "No calories on the day.", demo: on({ tab: "today", todayOn: "food" }, { ...SAMPLE, foodPlan: { track: "protein", activity: 1 } }) },
      { id: "food-none", title: "No targets", note: "Just what you ate.", demo: on({ tab: "today", todayOn: "food" }, { ...SAMPLE, foodPlan: { track: "none", activity: 1 } }) },
      { id: "food-new-user", title: "First day", note: "Nothing eaten yet.", demo: on({ tab: "today", todayOn: "food" }, NEW_USER) },
      { id: "food-no-weight", title: "No weight yet", note: "Targets need one.", demo: on({ tab: "today", todayOn: "food" }, NO_WEIGHT) },
    ],
  },
  {
    name: "Settings and your data", note: "Everything is kept on the device, so getting it in and out is part of the app.",
    views: [
      { id: "settings", title: "Settings", note: "Units, how a workout behaves, and your data.", from: "Settings, on You", demo: on({ tab: "you", settingsOpen: true }) },
      { id: "login", title: "Log in with Wolu", note: "Wolu's own login screen, in Wolu's colours.", from: "Log in with Wolu, in Settings", demo: on({ tab: "you", settingsOpen: true }), steps: ["Log in with Wolu"] },
      { id: "login-password", title: "The password", note: "Email first, then this.", from: "Continue", demo: on({ tab: "you", settingsOpen: true }), steps: ["Log in with Wolu", ["input[name=email]", "alex@example.com"], "Continue"] },
      { id: "login-new", title: "A new account", note: "The same screen, with a name.", from: "Create an account", demo: on({ tab: "you", settingsOpen: true }), steps: ["Log in with Wolu", ["input[name=email]", "alex@example.com"], "Continue", "Create an account"] },
      { id: "login-browser", title: "In the browser", note: "Wolu's website asks. On an iPhone it opens in a sheet over this.", from: "Sign in with browser", demo: on({ tab: "you", settingsOpen: true }), steps: ["Log in with Wolu", "Sign in with browser"] },
      { id: "login-qr", title: "With a phone", note: "A phone that's signed in to Wolu scans it and asks. A new code comes every two minutes.", from: "Sign in with QR code", demo: on({ tab: "you", settingsOpen: true }), steps: ["Log in with Wolu", "Sign in with QR code"] },
      { id: "settings-account", title: "Signed in", note: "A Wolu account is optional. Where Peak can't log in, the section isn't there.", from: "Sign in", demo: { ...on({ tab: "you", settingsOpen: true }), who: ALEX, usage: { plan: "Pro", used: 3.7, limit: 10, resets: "2027-01-20T12:00:00Z" } } },
      { id: "settings-limit", title: "Limit reached", note: "The Wolu plan is used up. Nothing in Peak stops.", from: "Settings", demo: { ...on({ tab: "you", settingsOpen: true }), who: ALEX, usage: { plan: "Pro", used: 10.42, limit: 10, resets: "2027-01-20T12:00:00Z" } } },
      { id: "model", title: "The coach's model", note: "Wolu's own picker: your computers' models, then the plan's by maker.", from: "Model, in Settings", demo: { ...on({ tab: "you", settingsOpen: true }, ASKS), who: ALEX, usage: { plan: "Pro", used: 3.7, limit: 10, resets: "2027-01-20T12:00:00Z" } }, steps: ["Model"] },
      { id: "model-picked", title: "One picked", note: "Where your questions go is said by the switch.", demo: { ...on({ tab: "you", settingsOpen: true }, ASKS), who: ALEX, usage: { plan: "Pro", used: 3.7, limit: 10, resets: "2027-01-20T12:00:00Z" } }, steps: ["Model", "Qwen4 35B"] },
      { id: "restore", title: "Restore a backup", note: "What the file holds and what it takes the place of. Undo still brings it back.", from: "Restore, in Settings", demo: on({ tab: "you", settingsOpen: true, restoring: { ...SAMPLE, sessions: SAMPLE.sessions.slice(12) } }) },
      { id: "import", title: "Import from Hevy", note: "Where to get the file.", from: "Import from Hevy, in Settings", demo: on({ tab: "you", settingsOpen: true, importOpen: true }) },
      { id: "import-file", title: "Before it's added", note: "What's new, and what each exercise becomes. Any match can be changed.", from: "Choose file", demo: on({ tab: "you", settingsOpen: true, importOpen: true, importFile: HEVY_FILE }) },
      { id: "import-body", title: "Measurements from Hevy", note: "Hevy's second file goes in the same way.", from: "Choose file", demo: on({ tab: "you", settingsOpen: true, importOpen: true, importFile: HEVY_BODY }) },
      { id: "import-again", title: "The same file twice", note: "Workouts that are already here are never added again.", from: "Choose file", demo: on({ tab: "you", settingsOpen: true, importOpen: true, importFile: writeHevy(SAMPLE.sessions, "metric") }) },
      { id: "import-wrong", title: "Not a file from Hevy", note: "Nothing is changed.", from: "Choose file", demo: on({ tab: "you", settingsOpen: true, importOpen: true, importFile: "steps\n9000" }) },
    ],
  },
  {
    name: "First run", note: "From opening the app to the first rank.",
    views: [
      { id: "welcome", title: "Welcome", note: "The name, a lift and one button.", demo: on({}, FRESH) },
      { id: "build", title: "Your build", note: "Sex, height and birth date set who you're compared with.", from: "Start", demo: on({}, FRESH), steps: ["Start"] },
      { id: "body", title: "Weight", note: "Optional. It's for goals, and changes no rank.", from: "Continue", demo: on({}, FRESH), steps: ["Start", ...BUILD] },
      { id: "baseline", title: "First tests", note: "Do any, or skip them all.", from: "Skip, on Weight", demo: on({}, FRESH), steps: ["Start", ...BUILD, "Skip"] },
      { id: "you-new", title: "You, before any rank", note: "Three quick tests lead to an overall rank.", from: "Finish the first run", demo: on({ tab: "you" }, NEW_USER) },
      { id: "you-account", title: "You, signed in", note: "No name typed, so it's the Wolu account's. Tap it to change it.", demo: { ...on({ tab: "you" }, NEW_USER), who: ALEX } },
      { id: "home-new", title: "Home, first day", note: "Nothing kept yet.", demo: on({}, NEW_USER) },
      { id: "train-new", title: "Today, empty", note: "No goal and no week yet.", demo: on({ tab: "today" }, NEW_USER) },
      { id: "coach-new", title: "Coach, empty", note: "Nothing to go on yet, and it says so.", demo: on({ tab: "coach" }, NEW_USER) },
    ],
  },
];
