// Peak — starting a workout that isn't on today's plan: an empty one, one of your routines, or a ready-made one.

import { useState } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { GhostButton, PrimaryButton, Section, nums, proseStyle } from "./ui";
import { Menu, MenuItem } from "./Menu";
import { LinkRow, RowText, plain } from "./list";
import { Page } from "./Page";
import { fmtShort } from "./feed/format";
import { BUILTIN_ROUTINES } from "../data/routines";
import { EXERCISE_BY_ID } from "../data/exercises";
import { Z_INDEX } from "../constants/ui";
import type { RoutineDef, RoutineExercise } from "../types";

export function StartWorkout() {
  const s = usePeak();
  if (!s.startOpen) return null;
  const { routines } = s.data;
  const live = s.activeSession;
  const folders = [...new Set(routines.map((r) => r.folder ?? ""))].sort((a, b) => a.localeCompare(b)); // the loose ones first
  return (
    <Page z={Z_INDEX.page} back={s.tab[0].toUpperCase() + s.tab.slice(1)} onBack={() => s.set({ startOpen: false })} title="Start a workout"
      foot={live
        ? <PrimaryButton onClick={() => s.set({ startOpen: false, activeOpen: true })}>Resume {live.title || "your workout"}</PrimaryButton>
        : s.activeRun ? <PrimaryButton onClick={() => s.openRun()}>Resume your {s.activeRun.activity}</PrimaryButton>
        : <PrimaryButton onClick={() => s.startSession()}>Start an empty workout</PrimaryButton>}>
      {!live && !s.activeRun && s.recorder && <div style={{ marginTop: 4 }}><LinkRow onClick={() => s.openRun()}>Record a run</LinkRow></div>}
      {(live || s.activeRun) && <p style={{ ...proseStyle, marginTop: 4 }}>Finish the one that's running before you start another.</p>}
      {folders.map((folder, i) => (
        <Section key={folder} name={folder || "Your routines"} top={i ? 32 : 24}>
          {routines.filter((r) => (r.folder ?? "") === folder).map((r) => <Routine key={r.id} r={r} />)}
        </Section>
      ))}
      {!routines.length && (
        <Section name="Your routines" top={24}><p style={{ ...proseStyle, margin: 0 }}>Build one, or keep a finished workout as a routine from its menu.</p></Section>
      )}
      <GhostButton onClick={() => s.openRoutineEditor(null)} style={{ marginTop: 14 }}>New routine</GhostButton>
      <Section name="Ready-made">{BUILTIN_ROUTINES.map((r) => <Routine key={r.id} r={r} />)}</Section>
    </Page>
  );
}

/** "4 × 5–8", or just "3 sets" when there's no target. */
function goalOf({ sets, repLow, repHigh }: RoutineExercise): string {
  const reps = repLow && repHigh && repLow !== repHigh ? `${repLow}–${repHigh}` : repHigh ?? repLow;
  return reps ? `${sets} × ${reps}` : `${sets} set${sets === 1 ? "" : "s"}`;
}

/** Opens to show what's in it. */
function Routine({ r }: { r: RoutineDef }) {
  const s = usePeak();
  const [open, setOpen] = useState(false);
  const last = s.data.sessions.find((x) => x.programId === r.id);
  const n = r.exercises.length;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 60 }}>
        <button type="button" className="pk-press" aria-expanded={open} onClick={() => setOpen(!open)} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", minHeight: 56 }}>
          <RowText title={r.name} sub={`${n} exercise${n === 1 ? "" : "s"}${last ? `, last done ${fmtShort(last.createdAt)}` : ""}`} />
        </button>
        {!s.activeSession && !s.activeRun && <GhostButton onClick={() => s.startSession({ routineId: r.id })}>Start</GhostButton>}
        <span style={{ marginRight: -8 }}>
          <Menu label={`${r.name}, options`}>
            {!r.builtIn && <MenuItem onClick={() => s.openRoutineEditor(r.id)}>Edit</MenuItem>}
            <MenuItem onClick={() => s.openRoutineEditor(null, { name: r.builtIn ? r.name : `${r.name} (copy)`, exercises: r.exercises })}>{r.builtIn ? "Make your own version" : "Duplicate"}</MenuItem>
            {!r.builtIn && <MenuItem danger onClick={() => s.removeRoutine(r.id)}>Delete</MenuItem>}
          </Menu>
        </span>
      </div>
      {open && (
        <ul style={{ margin: "0 0 14px", padding: 0, listStyle: "none" }}>
          {r.exercises.map((e, i) => (
            <li key={i} style={{ ...nums, display: "flex", justifyContent: "space-between", gap: 12, minHeight: 26, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>
              <span>{EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId}</span><span style={{ flexShrink: 0 }}>{goalOf(e)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
