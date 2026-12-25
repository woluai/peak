// Peak — a workout written down afterwards: one you did without the app, or a logged one to correct.
// The live workout is never touched by either.

import { useEffect, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { usePeak, usualTitle, type LiveExercise, type LiveSet, type SessionInput, type UIState } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, PrimaryButton, TextBox, TitleInput, cellInput, labelStyle, nums } from "./ui";
import { Choice, Menu, MenuItem } from "./Menu";
import { Page } from "./Page";
import { ExerciseList } from "./workout/ExerciseList";
import { WhenFields, endOf, type When } from "./workout/When";
import { figKg, figKm, figPace, joinFig } from "./feed/format";
import { cellsOf, fromEntries, newSet, numOf, readSet, tally, toEntries, typeCell } from "../engine/workoutDraft";
import { activityNoun, startOf } from "../engine/sessionDetail";
import { ENABLED_WORKOUT_TYPES } from "../data/capabilityTree";
import { distanceUnit } from "../units";
import { Z_INDEX } from "../constants/ui";
import type { CardioActivity, ExerciseDef, Session, UnitSystem, WorkoutType } from "../types";

type Effort = LiveSet & { hr: string };
type Draft = { type: WorkoutType; title: string; notes: string; activity?: CardioActivity; when: When; list: LiveExercise[]; efforts: Effort[] };

const ACTIVITIES: CardioActivity[] = ["run", "ride", "swim", "row", "walk"];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const RUN = { log: "cardio" } as ExerciseDef; // an effort's cells are a cardio exercise's
const effort = (over: Partial<Effort> = {}): Effort => ({ ...newSet(), hr: "", ...over });

function fresh(preset: UIState["logPreset"]): Draft {
  const at = new Date(preset?.day ? `${preset.day}T12:00` : Date.now() - 3_600_000);
  at.setMinutes(Math.floor(at.getMinutes() / 15) * 15, 0, 0);
  const noun = activityNoun(preset?.title ?? "");
  return { type: preset?.type ?? "Gym", title: preset?.title ?? "", notes: "", activity: ACTIVITIES.find((x) => x === noun) ?? "run", when: { start: at.getTime(), min: null }, list: [], efforts: [effort()] };
}
const draftOf = (x: Session, sys: UnitSystem): Draft => ({
  type: x.type, title: x.title, notes: x.notes ?? "", activity: x.activity, when: { start: startOf(x), min: x.durationMin ?? null },
  list: fromEntries(x.entries, sys),
  efforts: (x.cardio ?? []).map((c) => effort({ ...cellsOf({ sec: c.duration.value * 60, m: (c.distance?.value ?? 0) * 1000 }, RUN, sys), hr: c.avgHr ? String(Math.round(c.avgHr.value)) : "" })),
});

export function SessionEditor() {
  const s = usePeak();
  const kept = useRef<Draft | null>(null); // closed unsaved: Undo opens the form on it again
  const session = s.data.sessions.find((x) => x.id === s.sessionEditId);
  if (session) return <Form key={session.id} session={session} kept={kept} />;
  return s.logOpen ? <Form key="new" kept={kept} /> : null;
}

function Form({ session, kept }: { session?: Session; kept: MutableRefObject<Draft | null> }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [draft, setDraft] = useState(() => kept.current ?? (session ? draftOf(session, sys) : fresh(s.logPreset)));
  const first = useRef(kept.current ? null : draft);
  useEffect(() => { kept.current = null; }, []);
  const { type, title, notes, when, list, efforts } = draft;
  const edit = (over: Partial<Draft>) => setDraft((d) => ({ ...d, ...over }));

  const recorded = !!session?.run; // what the phone measured stays as it was; its name and notes are yours
  const cardio = type === "Cardio" || (!!session && efforts.length > 0);
  const lifts = type !== "Cardio" || (!!session && list.length > 0);
  const activity = draft.activity ?? activityNoun(title);
  const entries = lifts ? toEntries(list, sys, false) : [];
  const runs = cardio ? efforts.map((x) => ({ ...readSet(x, RUN, sys), hr: numOf(x.hr) })).filter((x) => x.durationSec) : [];
  const sec = runs.reduce((n, x) => n + x.durationSec!, 0), km = runs.reduce((n, x) => n + (x.distanceM ?? 0), 0) / 1000;
  const min = lifts ? when.min : Math.round(sec / 60) || null; // cardio takes as long as its efforts
  const usual = type === "Cardio" ? cap(activity) : usualTitle(type, when.start);

  const { done, volumeKg } = tally(list, sys, (session?.build ?? s.data.biometric?.build)?.bodyweightKg ?? null, false);
  const total = [
    lifts && done > 0 && `${done} set${done === 1 ? "" : "s"}`,
    lifts && volumeKg > 0 && joinFig(figKg(volumeKg, sys)),
    km > 0 && joinFig(figKm(km, sys)),
    km > 0 && joinFig(figPace(sec / km, sys)),
  ].filter(Boolean).join(" · ");

  const save = () => {
    const input: SessionInput = {
      type, title: title.trim() || usual, activity: draft.activity, entries, notes, durationMin: min ?? undefined, at: recorded ? session!.createdAt : endOf({ start: when.start, min }),
      cardio: runs.map((x) => ({ distanceKm: x.distanceM ? x.distanceM / 1000 : null, durationMin: x.durationSec! / 60, avgHr: x.hr || null })),
    };
    if (session) s.updateSession(session.id, input);
    else s.logSession(input);
  };
  const close = () => {
    s.set(session ? { sessionEditId: null } : { logOpen: false, logPreset: null });
    if (draft !== first.current) s.offerUndo(session ? "Changes not saved" : "Workout not saved", () => { kept.current = draft; s.set(session ? { sessionEditId: session.id } : { logOpen: true }); });
  };

  return (
    <Page z={Z_INDEX.sessionEditor} back="Cancel" onBack={close} foot={<PrimaryButton onClick={save} disabled={!entries.length && !runs.length}>Save workout</PrimaryButton>}>
      <TitleInput value={title} onChange={(x) => edit({ title: x })} placeholder={usual} label="Workout title" />
      <div aria-live="polite" style={{ ...nums, minHeight: 22, marginTop: 4, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{total || (cardio ? "Add how far and how long" : "Add the exercises you did")}</div>

      {!session && (
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          {ENABLED_WORKOUT_TYPES.map((t) => <Chip key={t} active={t === type} onClick={() => edit({ type: t })}>{t}</Chip>)}
        </div>
      )}
      {!recorded && <div style={{ marginTop: 16 }}><WhenFields value={when} onChange={(x) => edit({ when: x })} took={lifts} /></div>}

      {cardio && (
        <>
          <Choice label="Activity" value={cap(activity)}>
            {ACTIVITIES.map((x) => <MenuItem key={x} checked={x === activity} onClick={() => edit({ activity: x })}>{cap(x)}</MenuItem>)}
          </Choice>
          {!recorded && <Efforts list={efforts} sys={sys} onChange={(x) => edit({ efforts: x })} />}
        </>
      )}
      {lifts && <ExerciseList mode="past" list={list} edit={(fn) => setDraft((d) => ({ ...d, list: fn(d.list) }))} />}

      <TextBox value={notes} onChange={(x) => edit({ notes: x })} placeholder="Notes" aria-label="Notes" style={{ marginTop: 32, minHeight: 66 }} />
    </Page>
  );
}

/** Cardio: distance, time and heart rate, a row for each part of it. */
function Efforts({ list, sys, onChange }: { list: Effort[]; sys: UnitSystem; onChange: (list: Effort[]) => void }) {
  const many = list.length > 1;
  const grid: CSSProperties = { ...nums, display: "grid", alignItems: "center", gridTemplateColumns: `${many ? "24px " : ""}repeat(3, minmax(0, 1fr))`, columnGap: 12 };
  const put = (id: string, fn: (x: Effort) => Effort) => onChange(list.map((x) => (x.id === id ? fn(x) : x)));
  const cell = (label: string, value: string, placeholder: string, set: (v: string) => void, mode: "decimal" | "numeric") => (
    <input className="pk-cell" inputMode={mode} autoComplete="off" enterKeyHint="next" aria-label={label} value={value} placeholder={placeholder} onFocus={(e) => e.currentTarget.select()} onChange={(e) => set(e.target.value)}
      style={{ ...cellInput, height: 40, padding: 0, background: C.raised, borderColor: C.hair }} />
  );
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ ...grid, ...labelStyle, textAlign: "center" }}>{many && <span />}<span>{distanceUnit(sys)}</span><span>Time</span><span>bpm</span></div>
      {list.map((x, i) => (
        <div key={x.id} style={{ ...grid, minHeight: 48 }}>
          {many && <Menu label={`Part ${i + 1}, options`} align="left" width={180} trigger={i + 1} style={{ ...nums, justifyContent: "flex-start", width: 32, height: 40, marginLeft: -4, paddingLeft: 4, fontSize: 15, color: C.ink }}>
            <MenuItem danger onClick={() => onChange(list.filter((y) => y !== x))}>Remove</MenuItem>
          </Menu>}
          {cell(`Distance, part ${i + 1}`, x.dist ?? "", "–", (v) => put(x.id, (y) => ({ ...y, ...typeCell(y, "dist", v) })), "decimal")}
          {cell(`Time, part ${i + 1}`, x.time ?? "", "0:00", (v) => put(x.id, (y) => ({ ...y, ...typeCell(y, "time", v) })), "numeric")}
          {cell(`Average heart rate, part ${i + 1}`, x.hr, "–", (v) => put(x.id, (y) => ({ ...y, hr: v.replace(/\D/g, "").slice(0, 3) })), "numeric")}
        </div>
      ))}
      <GhostButton onClick={() => onChange([...list, effort()])} style={{ marginTop: 8 }}>Add another part</GhostButton>
    </div>
  );
}
