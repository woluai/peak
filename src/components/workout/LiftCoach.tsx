// Peak — the coach inside a live workout: what to do when a lift hasn't moved for a while, or when
// you say it's too easy or too hard.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePeak, type LiveExercise } from "../../store";
import { C } from "../../theme";
import { GhostButton, labelStyle } from "../ui";
import { MenuItem } from "../Menu";
import { filled, readSet, swapRest, type Hint } from "../../engine/workoutDraft";
import { adjustToDraftStrings, buildFeedbackCoachSuggestion, buildPlateauCoachSuggestion, resolveReferencePerformance } from "../../engine/progressionHint";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { logKindOf } from "../../data/exerciseCatalog";

type Said = "too_easy" | "too_hard";

export function useLiftCoach(e: LiveExercise, list: LiveExercise[], live: boolean): { hint: Hint | null; items: ReactNode; note: ReactNode } {
  const s = usePeak();
  const { sessions, unitSystem: sys, biometric } = s.data;
  const bw = biometric?.build.bodyweightKg ?? null;
  const [said, setSaid] = useState<Said | null>(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => { setSaid(null); setDismissed(false); }, [e.exerciseId]);

  const ex = EXERCISE_BY_ID[e.exerciseId];
  const on = live && !!ex && logKindOf(ex) === "reps" && !ex.assisted;
  const { advice, able } = useMemo(() => {
    if (!on) return { advice: null, able: false };
    const read = (done: boolean) => e.sets.filter((st) => st.done === done && st.kind !== "warmup" && filled(st, ex, sys)).map((st) => { const v = readSet(st, ex, sys); return { weightKg: v.weightKg ?? null, reps: v.reps }; });
    const did = read(true);
    const seen = did.length ? did : read(false);
    const top = e.sets[0]?.targetReps;
    const others = list.map((x) => x.exerciseId);
    return {
      able: resolveReferencePerformance(e.exerciseId, sessions, bw, seen.length ? seen : undefined) != null,
      advice: (said && buildFeedbackCoachSuggestion(said, e.exerciseId, sessions, sys, bw, seen.length ? seen : undefined, top, others))
        ?? (dismissed ? null : buildPlateauCoachSuggestion(e.exerciseId, sessions, sys, bw, did.length ? did : undefined, top)),
    };
  }, [on, e.sets, e.exerciseId, sessions, sys, bw, said, dismissed]);

  const items = able && (["too_easy", "too_hard"] as const).map((x) => <MenuItem key={x} checked={said === x} onClick={() => setSaid(x)}>{x === "too_easy" ? "Too easy" : "Too hard"}</MenuItem>);
  if (!advice || !ex) return { hint: null, items, note: null };

  const cells = adjustToDraftStrings(advice.adjust, ex, sys);
  const left = e.sets.some((st) => !st.done);
  const settle = () => { if (said) setSaid(null); else setDismissed(true); };
  const accept = () => {
    s.editActive((a) => ({ ...a, exercises: a.exercises.map((x) => (x.id === e.id ? { ...x, sets: x.sets.map((st) => (st.done || st.kind === "warmup" ? st : { ...st, ...cells, kg: undefined })) } : x)) }));
    settle();
  };
  const swap = () => { s.editActive((a) => ({ ...a, exercises: swapRest(a.exercises, e.id, advice.swap!.exerciseId, s.restFor(advice.swap!.exerciseId), cells) })); setSaid(null); setDismissed(true); };
  return {
    hint: { weight: cells.weight, reps: cells.reps },
    items,
    note: (
      <div style={{ marginTop: 16 }}>
        <div style={labelStyle}>Coach</div>
        <div style={{ fontSize: 16, lineHeight: "24px", maxWidth: "34ch", marginTop: 4, color: C.ink }}>
          <div style={{ fontWeight: 600 }}>{advice.title}</div>
          <div>{advice.body}</div>
          {advice.swap && <div>Or swap the remaining sets to {advice.swap.exerciseName}: same muscles, usually less demanding.</div>}
        </div>
        {!left && <div style={{ ...labelStyle, marginTop: 4 }}>All sets are done, so logged work won't change.</div>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {left && <GhostButton onClick={accept}>Accept</GhostButton>}
          <GhostButton onClick={settle}>Dismiss</GhostButton>
          {advice.swap && <GhostButton onClick={swap}>Swap to {advice.swap.exerciseName}</GhostButton>}
        </div>
      </div>
    ),
  };
}
