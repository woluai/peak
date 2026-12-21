// The animated lift on its full-width panel (DESIGN.md: one picture per thing), for the exercises that have one.
// The figure's code and equipment load the first time one is shown; the panel holds their place.
import { Suspense, lazy, useState } from "react";
import { C } from "../theme";
import { hasWebGL2 } from "../components/BodyStrength";
import { hasLift } from "./fit/lifts";

const LiftFigure = lazy(() => import("./fit/LiftFigure"));

export const canShowLift = (exerciseId: string): boolean => hasLift(exerciseId) && hasWebGL2();

export function LiftPanel({ exerciseId, height, background = C.panel }: { exerciseId: string; height: number; background?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !canShowLift(exerciseId)) return null;
  return (
    <div style={{ height, background }}>
      <Suspense fallback={null}>
        <LiftFigure key={exerciseId} exerciseId={exerciseId} onFail={() => setFailed(true)} />
      </Suspense>
    </div>
  );
}
