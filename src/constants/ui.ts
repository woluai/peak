// Peak — UI constants registry. The single source of truth for the layering of
// overlays/sheets and the shared enter-animation strings, replacing magic numbers
// previously inlined across the overlay components. Values are unchanged — this is
// a named-constant registry, not a re-layering.

/**
 * Stacking order for the app's floating surfaces. Higher sits on top. These are the
 * values that were previously inlined as `zIndex: <n>` in each overlay component.
 *
 * (For reference, lower-numbered chrome lives outside this registry: StatusBar 40/41,
 * BottomNav 50.)
 */
export const Z_INDEX = {
  miniBar: 51,         // the live bar (ActiveSession, RunScreen); over the tabs, whose fade would dull it
  statDetail: 66,      // one stat's page (StatDetail)
  food: 66,            // average days, and what to aim for (FoodPast, FoodTargets); under the goals they lead to
  goalDetail: 67,      // goal page (GoalDetail); under the rank test its "Test" button opens
  planEditor: 68,      // the week editor (WeeklyPlanEditor)
  gradeTest: 69,       // a rank test, before and after (GradeTest); under the sheet that records it
  sheet: 70,           // bottom Sheet scrim (ui.tsx)
  page: 72,            // pages opened from a tab: start a workout, history, body, add food, settings
  recovery: 75,        // full-page muscle recovery / readiness view (Recovery)
  finish: 77,          // what a finished session moved (Finish)
  activeSession: 80,   // full-screen live workout (ActiveSession)
  sessionDetail: 81,   // logged-session page (SessionDetail); above a live workout, whose exercises lead to it
  sessionEditor: 82,   // a past workout being written or corrected (SessionEditor)
  muscles: 82,         // the sets each muscle got (Muscles); a session leads to it, and it leads to an exercise
  routineEditor: 83,   // the routine builder (RoutineBuilder)
  exerciseDetail: 84,  // exercise/effort page (ExerciseDetail); every list of exercises can open it
  standards: 86,       // strength standards (Standards); from an exercise or a stat
  picker: 90,          // exercise picker and the other sheets over a page
  exerciseForm: 92,    // your own exercise (ExerciseForm), from the picker or its page
  modal: 95,           // the clock on a timed set, and the undo bar
} as const;

/**
 * Shared enter-animation timing fragments. Components prepend the keyframe name,
 * e.g. `animation: \`scrIn ${ANIMATIONS.screenIn}\``.
 */
export const ANIMATIONS = {
  screenIn: ".28s ease",
  overlayIn: ".26s ease",
} as const;

/** Rest between sets: how far it goes and how much a tap moves it, in seconds. */
export const MAX_REST = 600, REST_STEP = 15;

/** The shadow under anything that floats: menus, sheets, a lifted row, the undo bar (DESIGN.md). */
export const FLOATING = "0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)";

/** How far up from the bottom something sits to be just over the tabs, or over the live bar when that's there too. The tabs go while the keyboard is up. */
export const overTabs = (liveBar = false) => `calc((env(safe-area-inset-bottom) + 90px) * var(--tabs, 1) + ${liveBar ? 72 : 0}px)`;
