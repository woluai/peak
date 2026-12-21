import { PeakProvider, usePeak } from "./store";
import { StatusBar } from "./components/StatusBar";
import { BottomNav } from "./components/BottomNav";
import { Onboarding } from "./screens/Onboarding";
import { Home } from "./screens/Home";
import { Train } from "./screens/Train";
import { You } from "./screens/You";
import { Coach } from "./screens/Coach";
import { LogSheet, BenchmarkSheet, GoalSheet } from "./components/Sheets";
import { StartSheet } from "./components/SessionStart";
import { RoutineBuilder } from "./components/RoutineBuilder";
import { WeeklyPlanEditor } from "./components/WeeklyPlanEditor";
import { ActiveSession, MiniSessionBar } from "./components/ActiveSession";
import { ExerciseDetail } from "./components/ExerciseDetail";
import { SessionDetail } from "./components/SessionDetail";
import { GoalDetail } from "./components/GoalDetail";
import { Finish } from "./components/Finish";
import { GradeTest } from "./components/GradeTest";
import { StatDetail } from "./components/StatDetail";
import { SessionEditor } from "./components/SessionEditor";
import { Recovery } from "./components/Recovery";

function Screens() {
  const { tab, data } = usePeak();
  if (!data.onboarded) return <Onboarding />;
  switch (tab) {
    case "home":
      return <Home />;
    case "train":
      return <Train />;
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
      <LogSheet />
      <BenchmarkSheet />
      <GoalSheet />
      <StartSheet />
      <RoutineBuilder />
      <WeeklyPlanEditor />
      <MiniSessionBar />
      <BottomNav />
      <Coach />
      <ActiveSession />
      <SessionDetail />
      <Finish />
      <StatDetail />
      <GoalDetail />
      <GradeTest />
      <ExerciseDetail />
      <SessionEditor />
      <Recovery />
    </div>
  );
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
