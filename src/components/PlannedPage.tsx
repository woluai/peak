// Peak — a planned session looked over before it starts: the lift drawn, every exercise with what to beat, or
// what the run asks for beside your last ones.

import { usePeak } from "../store";
import { C } from "../theme";
import { GhostButton, PrimaryButton, cardStyle, nums } from "./ui";
import { Check, objectiveText } from "./game";
import { Page } from "./Page";
import { EllipsisMenu } from "./Menu";
import { RowText, plain } from "./list";
import { Figure, artOfItem, hasFigure } from "./Art";
import { count, figKm, figMin, figPace, joinFig } from "./feed/format";
import { MuscleDisc } from "../viz/BodyMap";
import { LiftPanel, canShowLift } from "../viz/LiftPanel";
import { EXERCISE_BY_ID } from "../data/exercises";
import { trainWeek, type Day, type Planned } from "../engine/today";
import { sessionMinutes } from "../engine/feed";
import { findRoutine, isMet, objectivesFor, planFacts, planItemText } from "../engine/game";
import { activityNoun, routineMuscles } from "../engine/sessionDetail";
import { doneSets } from "../engine/workoutDraft";
import { Z_INDEX } from "../constants/ui";
import type { Session, WeeklyPlanItem } from "../types";

const usualMinutes = (sessions: Session[], item: WeeklyPlanItem, title: string): number | null => {
  const same = sessions.filter((x) => (item.routineId ? x.programId === item.routineId : x.title === title)).slice(0, 5).map(sessionMinutes).filter((m) => m > 0);
  return same.length ? Math.round(same.reduce((a, b) => a + b, 0) / same.length) : null;
};

/** Everything Today and this page say about a planned session. `go` is missing while it can't be started. */
export function usePlanned({ item, done }: Planned, day: Day) {
  const s = usePeak(), { data } = s;
  const { title, detail } = planItemText(item, data.routines);
  const routine = findRoutine(item.routineId, data.routines);
  const running = !!s.activeRun && s.activeRun.title === title;
  const records = item.type === "Cardio" && !!s.recorder && /^(run|walk)$/.test(activityNoun(title));
  const live = s.activeSession && (item.routineId ? s.activeSession.routineId === item.routineId : s.activeSession.title === title) ? s.activeSession : null;
  const usual = usualMinutes(data.sessions, item, title);
  const facts = [planFacts(detail), !/min|\bh\b/.test(detail ?? "") && usual && joinFig(figMin(usual))].filter(Boolean).join(" · ");
  // A day you missed can still be started; the ones to come wait their turn.
  const waits = done || !(day.isToday || day.isPast) || (s.activeSession && !live) || (s.activeRun && !running);
  return {
    title, detail, facts, routine, live, art: artOfItem(item, title, data.routines), muscles: routine ? routineMuscles(routine) : [],
    word: live || running ? "Resume" : item.type === "Gym" || records ? "Start" : "Log it",
    go: waits ? undefined : () => { s.set({ planOpen: null }); s.startItem(item, day.isPast ? day.dateKey : undefined); },
  };
}

export function PlannedPage() {
  const s = usePeak(), at = s.planOpen;
  const day = at && trainWeek(s.data, new Date()).days.find((d) => d.dateKey === at.day);
  const planned = day?.planned.find((x) => x.item.id === at!.id);
  return day && planned ? <Look planned={planned} day={day} /> : null;
}

function Look({ planned, day }: { planned: Planned; day: Day }) {
  const s = usePeak(), { data } = s, sys = data.unitSystem;
  const { title, detail, facts, routine, live, art, word, go } = usePlanned(planned, day);
  const close = () => s.set({ planOpen: null });
  const lift = art.exercises.find(canShowLift);
  const goals = routine ? objectivesFor(routine, data.sessions, sys, Infinity) : [];
  // A day ticks as a whole, and not once something is logged on it.
  const tickable = !day.loggedSession && (day.isPast || day.isToday);
  return (
    <Page z={Z_INDEX.page} onBack={close} title={title} sub={facts}
      aside={<EllipsisMenu label="Workout options" actions={[
        ...(tickable ? [{ label: day.done ? "Undo done" : "Did this elsewhere", onClick: () => { s.toggleDayDone(day.dateKey); close(); } }] : []),
        ...(routine && !routine.builtIn ? [{ label: "Edit workout", onClick: () => s.openRoutineEditor(routine.id) }] : []),
        { label: "Edit your week", onClick: () => { close(); s.openPlanEditor(); } },
      ]} />}
      foot={go && (day.isToday ? <PrimaryButton onClick={go}>{word}</PrimaryButton> : <GhostButton style={{ width: "100%", height: 52 }} onClick={go}>{word}</GhostButton>)}>
      {lift ? <div style={{ margin: "0 -24px" }}><LiftPanel exerciseId={lift} height={232} /></div>
        : hasFigure(art) && <div style={{ margin: "0 -24px", padding: "16px 0", background: C.panel }}><Figure of={art} style={{ height: 200, margin: "0 auto" }} /></div>}

      {routine ? (
        <div style={{ ...cardStyle, margin: "16px -12px 0" }}>
          {routine.exercises.map((e, i) => {
            const goal = goals.find((o) => o.exerciseId === e.exerciseId);
            return (
              <button key={i} type="button" className="pk-press" onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: e.exerciseId } })}
                style={{ ...plain, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, padding: "0 18px 0 14px", boxShadow: i ? `inset 0 1px ${C.hair}` : undefined }}>
                {live && goal ? <span style={{ display: "grid", placeItems: "center", width: 44 }}><Check on={isMet(goal, doneSets(live.exercises, e.exerciseId, sys))} size={24} /></span> : <MuscleDisc ex={EXERCISE_BY_ID[e.exerciseId]} />}
                <RowText title={EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId} sub={goal && <span aria-label={`To beat: ${objectiveText(goal, sys)}`}>{objectiveText(goal, sys)}</span>} />
                <span style={{ ...nums, flexShrink: 0, fontSize: 15 }}>{count(e.sets, "set")}</span>
              </button>
            );
          })}
        </div>
      ) : <RunPicture title={title} detail={detail} day={day} />}
    </Page>
  );
}

const picture = { ...cardStyle, margin: "16px -12px 0", padding: 16 } as const;

/** Repeats drawn as repeats. Any other run shows your last few of the same kind, with the
 *  planned distance as an outline when the plan names one. */
function RunPicture({ title, detail, day }: { title: string; detail?: string; day: Day }) {
  const { data } = usePeak();
  const reps = /(\d+)\s*[×x]\s*(\d+\s*(?:km|mi|min|m|s)\b)/i.exec(detail ?? "");
  if (reps && Number(reps[1]) <= 20) {
    const n = Number(reps[1]);
    return (
      <div role="img" aria-label={`${n} times ${reps[2]}, easy in between`} style={picture}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 84 }}>
          {Array.from({ length: n }, (_, i) => [
            i > 0 && <span key={`e${i}`} style={{ flex: 1, height: 18, borderRadius: 3, background: C.easy }} />,
            <span key={i} style={{ flex: 2, height: "100%", borderRadius: 4, background: C.accent }} />,
          ])}
        </div>
      </div>
    );
  }
  const sys = data.unitSystem;
  const runs = data.sessions
    .filter((x) => x.title.toLowerCase() === title.toLowerCase() && x.cardio?.[0]?.distance && x.localDay < day.dateKey)
    .slice(0, 5).reverse()
    .map((x) => ({ id: x.id, at: x.createdAt, km: x.cardio![0].distance!.value, min: x.cardio![0].duration.value }));
  if (!runs.length) return null;
  const goal = Number(/([\d.]+)\s*km/i.exec(detail ?? "")?.[1]) || null;
  const max = Math.max(...runs.map((r) => r.km), goal ?? 0);
  const col = (key: string, top: string, low: string, h: number, next?: boolean) => (
    <div key={key} style={{ ...nums, flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontSize: 13, lineHeight: "18px", color: next ? C.ink : C.inkDust, fontWeight: next ? 600 : 430 }}>
      {top}
      <div style={{ width: "100%", height: Math.max(6, h * 84), borderRadius: 4, boxSizing: "border-box", background: next ? "none" : C.easy, border: next ? `2px dashed ${C.accent}` : "none" }} />
      {low}
    </div>
  );
  return (
    <div style={{ ...picture, display: "flex", alignItems: "flex-end", gap: 8 }}>
      {runs.map((r) => col(r.id, figKm(r.km, sys).value, joinFig(figPace((r.min * 60) / r.km, sys)).split("\u00a0")[0], r.km / max))}
      {goal && col("goal", figKm(goal, sys).value, day.isToday ? "Today" : day.dayShort, goal / max, true)}
    </div>
  );
}
