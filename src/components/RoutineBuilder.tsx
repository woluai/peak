// Peak — building a routine: its exercises in order, with the sets, reps and rest you're going for.

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { usePeak, type LiveExercise } from "../store";
import { C } from "../theme";
import { PrimaryButton, TitleInput, inputStyle, nums, proseStyle } from "./ui";
import { Choice, MenuItem } from "./Menu";
import { Page } from "./Page";
import { ExerciseList } from "./workout/ExerciseList";
import { figMin, joinFig } from "./feed/format";
import { cellsToTargets, fromRoutine, targetsToCells, toRoutine } from "../engine/workoutDraft";
import { routineMuscles } from "../engine/sessionDetail";
import { Z_INDEX } from "../constants/ui";
import type { RoutineExercise } from "../types";

type Draft = { name: string; folder: string; list: LiveExercise[] };

const SET_SEC = 40;
/** "5 exercises, 17 sets, about 55 min". */
function sizeOf(list: RoutineExercise[]): string {
  const sets = list.reduce((n, e) => n + e.sets, 0);
  // ponytail: 40 s a set plus its rest, whatever the exercise, and a superset's rest counted twice.
  const min = Math.max(5, Math.round(list.reduce((n, e) => n + e.sets * (SET_SEC + (e.restSec ?? 0)), 0) / 300) * 5);
  return `${list.length} exercise${list.length === 1 ? "" : "s"}, ${sets} set${sets === 1 ? "" : "s"}, about ${joinFig(figMin(min))}`;
}
/** "Chest and triceps", from what it works, until you name it. */
function nameFor(exercises: RoutineExercise[]): string {
  const [a, b] = routineMuscles({ exercises }).map((m) => m.label);
  return a ? (b ? `${a} and ${b.toLowerCase()}` : a) : "My routine";
}

export function RoutineBuilder() {
  const s = usePeak();
  const kept = useRef<Draft | null>(null); // closed unsaved: Undo opens the form on it again
  return s.routineEditorOpen ? <Form key={s.routineEditId ?? "new"} kept={kept} /> : null;
}

function Form({ kept }: { kept: MutableRefObject<Draft | null> }) {
  const s = usePeak();
  const { routines, unitSystem: sys } = s.data;
  const own = routines.find((r) => r.id === s.routineEditId);
  const from = own ?? s.routineSeed;
  const [draft, setDraft] = useState<Draft>(() => kept.current ?? {
    name: from?.name ?? "", folder: own?.folder ?? "",
    list: (from?.exercises ?? []).map((r) => targetsToCells(fromRoutine(r, r.restSec ?? s.restFor(r.exerciseId)), sys)),
  });
  const first = useRef(kept.current ? null : draft);
  useEffect(() => { kept.current = null; }, []);
  const [naming, setNaming] = useState(false); // a folder that doesn't exist yet
  const { name, folder, list } = draft;
  const edit = (over: Partial<Draft>) => setDraft((d) => ({ ...d, ...over }));

  const exercises = list.map((e) => toRoutine(cellsToTargets(e, sys), sys));
  const usual = list.length ? nameFor(exercises) : "New routine";
  const folders = [...new Set(routines.map((r) => r.folder).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b));

  const save = () => {
    s.saveRoutine({ id: own?.id, name: name.trim() || usual, focus: own?.focus, folder, exercises });
    s.closeRoutineEditor();
  };
  const close = () => {
    s.closeRoutineEditor();
    if (draft !== first.current) s.offerUndo("Routine not saved", () => { kept.current = draft; s.openRoutineEditor(own?.id ?? null); });
  };

  return (
    <Page z={Z_INDEX.routineEditor} back="Cancel" onBack={close} foot={<PrimaryButton onClick={save} disabled={!list.length}>Save routine</PrimaryButton>}>
      <TitleInput value={name} onChange={(x) => edit({ name: x })} placeholder={usual} label="Routine name" />
      <div aria-live="polite" style={{ ...nums, marginTop: 4, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{list.length ? sizeOf(exercises) : "A routine is a workout you can start again and again."}</div>

      <ExerciseList mode="plan" list={list} edit={(fn) => setDraft((d) => ({ ...d, list: fn(d.list) }))} />
      {list.length > 0 && <p style={{ ...proseStyle, marginTop: 24 }}>Leave a number blank and it uses what you did last time.</p>}

      <div style={{ marginTop: 24 }}>
        <Choice label="Folder" value={folder || "None"}>
          <MenuItem checked={!folder} onClick={() => { setNaming(false); edit({ folder: "" }); }}>None</MenuItem>
          {folders.map((x) => <MenuItem key={x} checked={x === folder} onClick={() => { setNaming(false); edit({ folder: x }); }}>{x}</MenuItem>)}
          <MenuItem onClick={() => { setNaming(true); edit({ folder: "" }); }}>New folder…</MenuItem>
        </Choice>
        {naming && <input className="pk-cell" autoFocus value={folder} onChange={(e) => edit({ folder: e.target.value })} placeholder="Folder name" aria-label="Folder name" maxLength={40} style={inputStyle} />}
      </div>
    </Page>
  );
}
