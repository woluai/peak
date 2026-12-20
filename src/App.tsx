import { PeakProvider, usePeak } from "./store";
import { StatusBar } from "./components/StatusBar";
import { BottomNav } from "./components/BottomNav";
import { Onboarding } from "./screens/Onboarding";
import { Today } from "./screens/Today";
import { Plan } from "./screens/Plan";
import { Body } from "./screens/Body";
import { Coach } from "./screens/Coach";
import { LogSheet, BenchmarkSheet, GoalSheet } from "./components/Sheets";
import { StartSheet } from "./components/SessionStart";
import { RoutineBuilder } from "./components/RoutineBuilder";
import { WeeklyPlanEditor } from "./components/WeeklyPlanEditor";
import { ActiveSession, MiniSessionBar } from "./components/ActiveSession";
import { ExerciseDetail } from "./components/ExerciseDetail";
import { SessionDetail } from "./components/SessionDetail";
import { SessionEditor } from "./components/SessionEditor";
import { Recovery } from "./components/Recovery";

function Screens() {
  const { tab, data } = usePeak();
  if (!data.onboarded) return <Onboarding />;
  switch (tab) {
    case "today":
      return <Today />;
    case "plan":
      return <Plan />;
    case "body":
      return <Body />;
    case "coach":
      return <Coach />;
  }
}

function Shell() {
  return (
    <div className="page">
      <div className="device">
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
          <ActiveSession />
          <SessionDetail />
          <ExerciseDetail />
          <SessionEditor />
          <Recovery />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <PeakProvider>
      <Shell />
    </PeakProvider>
  );
}
