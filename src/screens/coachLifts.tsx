// Peak — sets told to the coach, as a card in its message: check the exercise and its equipment, then add them to the
// workout that's running, to today's, or as a new one.
import { usePeak } from "../store";
import { C } from "../theme";
import { PrimaryButton, cardStyle, nums } from "../components/ui";
import { GearMenu } from "../components/ExerciseCard";
import { Icon } from "../components/Icon";
import { oneLine, plain } from "../components/list";
import { setsLine } from "../components/feed/format";
import { fullName, gearFor, isPerArm } from "../data/exerciseCatalog";
import { EXERCISE_BY_ID } from "../data/exercises";
import { movementOf } from "../data/movements";
import type { Lifted } from "../data/liftLog";
import { addDone, fromEntries, toEntries } from "../engine/workoutDraft";
import { localDayKey } from "../utils/date";
import { uid } from "../utils/id";
import type { Show } from "./coachReplies";

type Lifts = Extract<Show, { show: "lifts" }>;

export function LiftsPart({ rows, missing, day, added, old }: Lifts) {
  const s = usePeak(), { data } = s, sys = data.unitSystem;
  const change = (to: Partial<Lifts>) => s.set(({ coachChat }) => ({ coachChat: coachChat.map((m) => ({ ...m, say: m.say.map((x) => (typeof x !== "string" && x.show === "lifts" && x.rows === rows ? { ...x, ...to } : x)) })) }));
  if (old && !added) return <p style={{ margin: "4px 16px", fontSize: 15, lineHeight: "20px", color: C.inkDust }}>Corrected below</p>;

  const live = day === localDayKey() ? s.activeSession : null;
  const logged = data.sessions.find((x) => x.localDay === day && x.type === "Gym" && !x.cardio?.length);
  const into = live ? live.title || "workout" : logged?.title;
  const add = () => {
    if (live) {
      change({ added: { title: into! } });
      s.editActive((a) => ({ ...a, exercises: addDone(a.exercises, rows, sys, (id) => data.restPreferences[id] ?? data.settings.restSec) }));
    } else if (logged) {
      const { id, type, title, createdAt: at, durationMin, notes } = logged;
      change({ added: { title, id } });
      s.updateSession(id, { type, title, at, durationMin, notes, entries: [...toEntries(fromEntries(logged.entries, sys), sys, false), ...rows] });
    } else {
      const id = uid("session");
      change({ added: { title: "workouts", id } }); // first: what it moved opens over the chat
      s.logSession({ id, type: "Gym", entries: rows, ...(day !== localDayKey() && { at: new Date(`${day}T12:00`).toISOString() }) });
    }
  };
  const open = !added ? null : added.id ? (data.sessions.some((x) => x.id === added.id) ? () => s.set({ sessionDetailId: added.id! }) : null) : s.activeSession ? () => s.set({ activeOpen: true }) : null;
  const done = added && <><Icon name="check" size={18} stroke={2.2} /><span style={{ ...oneLine, flex: 1, minWidth: 0 }}>Added to {added.title}</span></>;
  const head = { display: "flex", alignItems: "center", gap: 8, width: "100%", height: 44, fontSize: 17, fontWeight: 600 } as const;

  return (
    <div style={{ ...cardStyle, padding: "6px 16px 16px" }}>
      {done && (open ? <button type="button" className="pk-press" onClick={open} style={{ ...plain, ...head }}>{done}<span style={{ color: C.ghost }}><Icon name="right" size={20} /></span></button> : <div role="status" style={head}>{done}</div>)}
      {rows.map((r, i) => <Row key={i} row={r} onGear={added ? undefined : (exerciseId) => change({ rows: rows.map((x) => (x === r ? { ...r, exerciseId } : x)) })} />)}
      {!!missing?.length && <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: "20px", color: C.inkDust }}>Not found: {missing.join(", ")}</p>}
      {!added && <PrimaryButton style={{ marginTop: 14 }} onClick={add}>{into ? <span style={oneLine}>Add to {into}</span> : "Log workout"}</PrimaryButton>}
    </div>
  );
}

function Row({ row: { exerciseId: id, sets }, onGear }: { row: Lifted; onGear?: (id: string) => void }) {
  const { unitSystem } = usePeak().data, ex = EXERCISE_BY_ID[id], movement = movementOf(id);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 60 }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...oneLine, fontSize: 16, lineHeight: "21px", fontWeight: 560, color: C.ink }}>{!ex ? id : onGear && movement ? movement.name : fullName(ex)}</span>
        <span style={{ ...nums, display: "block", fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{setsLine(sets.map((x) => ({ weightKg: x.weightKg ?? null, reps: x.reps, sec: x.durationSec, m: x.distanceM, rpe: null, est1RM: null, bodyweight: !!ex?.isBodyweight })), unitSystem, !!ex && isPerArm(ex))}</span>
      </span>
      {onGear && movement && <GearMenu name={movement.name} of={gearFor(id)} on={id} onPick={onGear} />}
    </div>
  );
}
