// Peak — the last look before a workout is kept: its name, when it was, a note, and what to do with
// the sets nobody ticked.

import { useState } from "react";
import { usePeak, usualTitle, type ActiveSession } from "../../store";
import { GhostButton, PrimaryButton, TextBox, TitleInput, nums, proseStyle } from "../ui";
import { CheckRow } from "../list";
import { Page } from "../Page";
import { WhenFields, endOf, type When } from "./When";
import { fromRoutine, tally, tickAll, toRoutine } from "../../engine/workoutDraft";
import { findRoutine } from "../../engine/game";
import { Z_INDEX } from "../../constants/ui";

const FORGOTTEN_MS = 30 * 60_000;

export function SaveWorkout({ a, onBack }: { a: ActiveSession; onBack: () => void }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  // Left running long after the last set, it ended with that set.
  const [stopped] = useState(() => (a.last && Date.now() - a.last.at > FORGOTTEN_MS ? a.last.at : null));
  const [when, setWhen] = useState<When>(() => { const start = Date.parse(a.startedAt); return { start, min: Math.max(1, Math.round(((stopped ?? Date.now()) - start) / 60_000)) }; });
  const [keep, setKeep] = useState(false);
  const title = a.title.trim() || usualTitle("Gym", when.start);

  const { done, all } = tally(a.exercises, sys, null, true);
  const open = a.exercises.flatMap((e) => e.sets).filter((st) => !st.done).length;
  const ticked = tickAll(a.exercises, data.sessions, sys);
  const canTick = ticked.some((e, i) => e.sets.some((st, k) => st.done && !a.exercises[i].sets[k].done));

  // The same shape as the routine it came from? Then there's nothing to keep.
  const from = findRoutine(a.routineId, data.routines);
  const now = a.exercises.map((e) => toRoutine(e, sys));
  const was = from?.exercises.map((r) => toRoutine(fromRoutine(r, r.restSec ?? s.restFor(r.exerciseId)), sys));
  const changed = JSON.stringify(now) !== JSON.stringify(was);
  const own = from && !from.builtIn ? from : undefined;

  const save = () => {
    if (keep && changed) s.saveRoutine({ id: own?.id, name: own?.name ?? title, focus: own?.focus, folder: own?.folder, exercises: now });
    s.finishSession({ title, notes: a.notes, at: endOf(when), durationMin: when.min ?? undefined });
  };
  const edit = (over: Partial<ActiveSession>) => s.editActive((x) => ({ ...x, ...over }));

  return (
    <Page z={Z_INDEX.picker} onBack={onBack} foot={<PrimaryButton onClick={save} disabled={!done}>Save workout</PrimaryButton>}>
      <TitleInput value={a.title} onChange={(x) => edit({ title: x })} placeholder={title} label="Workout title" />
      {open > 0 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginTop: 20 }}>
          <p style={{ ...proseStyle, ...nums, margin: 0 }}>{open} set{open === 1 ? "" : "s"} not ticked</p>
          {canTick && <GhostButton onClick={() => edit({ exercises: ticked })}>Tick {open === 1 ? "it" : "all"}</GhostButton>}
        </div>
      )}

      <div style={{ marginTop: 24 }}><WhenFields value={when} onChange={setWhen} /></div>
      {stopped && <p style={{ ...proseStyle, marginTop: 6 }}>Ends at your last set</p>}

      <TextBox value={a.notes ?? ""} onChange={(notes) => edit({ notes })} placeholder="Note" aria-label="Notes" style={{ marginTop: 20, minHeight: 88 }} />

      {changed && all > 0 && (
        <div style={{ marginTop: 20 }}>
          <CheckRow on={keep} onClick={() => setKeep(!keep)} title={own ? `Update ${own.name}` : "Keep as a routine"} />
        </div>
      )}
    </Page>
  );
}
