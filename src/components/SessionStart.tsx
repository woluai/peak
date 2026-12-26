// Peak — starting a workout that isn't on today's plan: an empty one, one of your routines, or a ready-made one.

import { useState } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { PrimaryButton, Section, nums } from "./ui";
import { Menu, MenuItem } from "./Menu";
import { RowText, plain } from "./list";
import { Icon, IconButton } from "./Icon";
import { Page } from "./Page";
import { BodyLoad } from "./feed/visuals";
import { fmtShort } from "./feed/format";
import { BUILTIN_ROUTINES } from "../data/routines";
import { EXERCISE_BY_ID } from "../data/exercises";
import { findRoutine } from "../engine/game";
import { routineMuscles } from "../engine/sessionDetail";
import { Z_INDEX } from "../constants/ui";
import type { RoutineDef, RoutineExercise } from "../types";

export function StartWorkout() {
  return usePeak().startOpen ? <Chooser /> : null;
}

function Chooser() {
  const s = usePeak();
  const { routines, sessions } = s.data;
  const live = s.activeSession;
  // The three you did last go on top, and aren't listed again below.
  const recent = [...new Set(sessions.map((x) => x.programId))].flatMap((id) => findRoutine(id, routines) ?? []).slice(0, 3);
  const older = (list: RoutineDef[]) => list.filter((r) => !recent.some((x) => x.id === r.id));
  const own = older(routines), ready = older(BUILTIN_ROUTINES);
  const [more, setMore] = useState(!recent.length && !own.length);
  const folders = [...new Set(own.map((r) => r.folder ?? ""))].sort((a, b) => a.localeCompare(b)); // the loose ones first
  const groups: [string, RoutineDef[]][] = [["Recent", recent], ...folders.map((f): [string, RoutineDef[]] => [f || "Your routines", own.filter((r) => (r.folder ?? "") === f)])];
  return (
    <Page z={Z_INDEX.page} onBack={() => s.set({ startOpen: false })} title="Start a workout"
      aside={<IconButton name="plus" size={24} label="New routine" onClick={() => s.openRoutineEditor(null)} />}
      foot={live
        ? <PrimaryButton onClick={() => s.set({ startOpen: false, activeOpen: true })}>Resume {live.title || "your workout"}</PrimaryButton>
        : s.activeRun ? <PrimaryButton onClick={() => s.openRun()}>Resume your {s.activeRun.activity}</PrimaryButton>
        : (
          <div style={{ display: "flex", gap: 8 }}>
            {s.recorder && <button type="button" className="pk-press" aria-label="Record a run" onClick={() => s.openRun()} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, height: 52, padding: "0 22px", border: "none", borderRadius: radius.md, background: C.fill, color: C.ink, fontSize: 16, fontWeight: 600, cursor: "pointer" }}><Icon name="run" size={20} />Run</button>}
            <PrimaryButton style={{ flex: 1 }} onClick={() => s.startSession()}>Empty workout</PrimaryButton>
          </div>
        )}>
      {groups.filter(([, list]) => list.length).map(([name, list], i) => (
        <Section key={name} name={name} top={i ? 28 : 8}>
          {list.map((r) => <Routine key={r.id} r={r} />)}
        </Section>
      ))}
      {!!ready.length && (
        <section style={{ marginTop: recent.length || own.length ? 16 : 0 }}>
          <h2 style={{ margin: 0 }}>
            <button type="button" className="pk-press" aria-expanded={more} onClick={() => setMore(!more)} style={{ ...plain, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 48, fontSize: 16, fontWeight: 600 }}>
              <span style={{ flex: 1 }}>Ready-made</span>
              <span style={{ ...nums, fontSize: 14, fontWeight: 430, color: C.inkWorn }}>{ready.length}</span>
              <span style={{ color: C.inkWorn, transform: more ? "rotate(180deg)" : undefined }}><Icon name="down" size={20} /></span>
            </button>
          </h2>
          {more && ready.map((r) => <Routine key={r.id} r={r} />)}
        </section>
      )}
    </Page>
  );
}

/** "4 × 5–8", or just "3 sets" when there's no target. */
function goalOf({ sets, repLow, repHigh }: RoutineExercise): string {
  const reps = repLow && repHigh && repLow !== repHigh ? `${repLow}–${repHigh}` : repHigh ?? repLow;
  return reps ? `${sets} × ${reps}` : `${sets} set${sets === 1 ? "" : "s"}`;
}

/** Pressing it starts it. While something else is running, pressing it shows what's in it instead. */
function Routine({ r }: { r: RoutineDef }) {
  const s = usePeak();
  const [open, setOpen] = useState(false);
  const busy = !!(s.activeSession || s.activeRun);
  const last = s.data.sessions.find((x) => x.programId === r.id);
  const n = r.exercises.length;
  const facts = `${n} exercise${n === 1 ? "" : "s"}${last ? ` · ${fmtShort(last.createdAt)}` : ""}`;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 64 }}>
        <button type="button" className="pk-press" aria-label={`${busy ? "" : "Start "}${r.name}, ${facts}`} aria-expanded={busy ? open : undefined}
          onClick={() => (busy ? setOpen(!open) : s.startSession({ routineId: r.id }))}
          style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 14, minHeight: 60 }}>
          <span aria-hidden><BodyLoad muscles={routineMuscles(r)} w={20} edge={C.ground} /></span>
          <RowText title={r.name} sub={facts} />
          {!busy && <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 34, height: 34, borderRadius: 17, background: C.fill }}><Icon name="play" size={16} fill /></span>}
        </button>
        <span style={{ marginRight: -8 }}>
          <Menu label={`${r.name}, options`}>
            <MenuItem onClick={() => setOpen(!open)}>{open ? "Hide exercises" : "Show exercises"}</MenuItem>
            {!r.builtIn && <MenuItem onClick={() => s.openRoutineEditor(r.id)}>Edit</MenuItem>}
            <MenuItem onClick={() => s.openRoutineEditor(null, { name: r.builtIn ? r.name : `${r.name} (copy)`, exercises: r.exercises })}>{r.builtIn ? "Make your own version" : "Duplicate"}</MenuItem>
            {!r.builtIn && <MenuItem danger onClick={() => s.removeRoutine(r.id)}>Delete</MenuItem>}
          </Menu>
        </span>
      </div>
      {open && (
        <ul style={{ margin: "0 0 14px", padding: "0 0 0 56px", listStyle: "none" }}>
          {r.exercises.map((e, i) => (
            <li key={i} style={{ ...nums, display: "flex", justifyContent: "space-between", gap: 12, minHeight: 26, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>
              <span style={{ minWidth: 0 }}>{EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId}</span><span style={{ flexShrink: 0 }}>{goalOf(e)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
