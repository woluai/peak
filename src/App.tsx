import { PeakProvider, usePeak } from "./store";
import { StatusBar } from "./components/StatusBar";
import { BottomNav } from "./components/BottomNav";
import { Onboarding } from "./screens/Onboarding";
import { Home } from "./screens/Home";
import { Train } from "./screens/Train";
import { Food } from "./screens/Food";
import { You } from "./screens/You";
import { Coach } from "./screens/Coach";
import { BenchmarkSheet, GoalSheet } from "./components/Sheets";
import { StartWorkout } from "./components/SessionStart";
import { Library } from "./components/ExercisePickerModal";
import { History } from "./components/History";
import { Muscles } from "./components/Muscles";
import { Body } from "./components/Body";
import { Settings } from "./components/Settings";
import { RoutineBuilder } from "./components/RoutineBuilder";
import { WeeklyPlanEditor } from "./components/WeeklyPlanEditor";
import { ActiveSession, MiniSessionBar } from "./components/ActiveSession";
import { MiniRunBar, RunScreen } from "./components/run/RunScreen";
import { RunMapPage, RunsPage } from "./components/run/Runs";
import { ExerciseDetail } from "./components/ExerciseDetail";
import { SessionDetail } from "./components/SessionDetail";
import { GoalDetail } from "./components/GoalDetail";
import { Finish } from "./components/Finish";
import { GradeTest } from "./components/GradeTest";
import { StatDetail } from "./components/StatDetail";
import { SessionEditor } from "./components/SessionEditor";
import { Recovery } from "./components/Recovery";
import { Standards } from "./components/Standards";
import { AddFood, EditFood } from "./components/food/AddFood";
import { FoodPast } from "./components/food/FoodPast";
import { FoodTargets } from "./components/food/FoodTargets";
import { UndoBar } from "./components/list";
import { Z_INDEX } from "./constants/ui";

function Screens() {
  const { tab, data } = usePeak();
  if (!data.onboarded) return <Onboarding />;
  switch (tab) {
    case "home":
      return <Home />;
    case "train":
      return <Train />;
    case "food":
      return <Food />;
    case "you":
      return <You />;
  }
}

/** Everything inside the phone. The design doc (views.html) renders this same tree on sample data. */
export function Screen() {
  return (
    <div className="screen">
      <StatusBar />
      <Screens />
      <BenchmarkSheet />
      <GoalSheet />
      <StartWorkout />
      <Library />
      <History />
      <Body />
      <FoodPast />
      <FoodTargets />
      <AddFood />
      <EditFood />
      <Settings />
      <RoutineBuilder />
      <WeeklyPlanEditor />
      <MiniSessionBar />
      <MiniRunBar />
      <BottomNav />
      <Coach />
      <ActiveSession />
      <RunScreen />
      <SessionDetail />
      <Muscles />
      <Finish />
      <StatDetail />
      <GoalDetail />
      <GradeTest />
      <RunMapPage />
      <RunsPage />
      <ExerciseDetail />
      <Standards />
      <SessionEditor />
      <Recovery />
      <Bars />
    </div>
  );
}

/** Over everything: a way to take back the last change, and a warning when nothing can be saved. */
function Bars() {
  const s = usePeak();
  const bottom = (s.activeSession && !s.activeOpen) || (s.activeRun && !s.runOpen) ? 152 : 104;
  if (s.saveFailed && s.undo) return <UndoBar text={`${s.undo.text}, but not saved: storage here is full.`} onUndo={s.undoLast} bottom={bottom} z={Z_INDEX.modal} />;
  if (s.saveFailed && !s.settingsOpen) return <UndoBar text="Not saved: storage is full" action="Back up" onUndo={() => s.set({ settingsOpen: true })} bottom={bottom} z={Z_INDEX.modal} />;
  return <UndoBar key={s.undo?.text} text={s.undo?.text ?? null} onUndo={s.undoLast} onGone={s.clearUndo} bottom={bottom} z={Z_INDEX.modal} />;
}

export default function App() {
  return (
    <PeakProvider>
      <div className="page">
        <div className="device">
          <Screen />
        </div>
      </div>
    </PeakProvider>
  );
}
