// Peak — the exercises of a workout, a card each with its set table (DESIGN.md → Workout card): the live
// one, one being written down afterwards, or a routine being built. The rows, menus and rules are the
// same for all three; only the columns differ.

import { useMemo, useState, type CSSProperties } from "react";
import { usePeak, type LiveExercise, type LiveSet } from "../../store";
import { C, radius } from "../../theme";
import { Stepper, TextBox, cellInput, labelStyle, nums } from "../ui";
import { Check, objectiveText } from "../game";
import { Icon, type IconName } from "../Icon";
import { Menu, MenuItem, menuRow } from "../Menu";
import { UndoBar, plain } from "../list";
import { ExerciseHead, GearMenu, cardStyle } from "../ExerciseCard";
import { ExercisePickerModal } from "../ExercisePickerModal";
import { count, fmtShort } from "../feed/format";
import { PlateSheet, Plates, ReorderSheet, SupersetSheet, barFor, platesText } from "./sheets";
import {
  above, addSet, cellsOf, filled, fromRoutine, hintsFor, joinSuperset, lastTime, leaveSuperset, markName, moveExercise, newExercise, newSet, numOf, platesFor, previousSets, routineFrom, setMarks, swapExercise,
  swapRest, switchGear, tidySupersets, typeCell, warmupLoads, withHint, type Cell, type Hint,
} from "../../engine/workoutDraft";
import { MAX_REST, REST_STEP } from "../../constants/ui";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { fullName, gearFor, isPerArm, logKindOf } from "../../data/exerciseCatalog";
import { gearOf, movementOf } from "../../data/movements";
import { carryUnit, distanceUnit, fmtClock, kmToDisplay, loadToDisplay, mToCarry, weightUnit } from "../../units";
import type { ExerciseDef, LogKind, Objective, SetKind, SetRecord, UnitSystem } from "../../types";

export type ListMode = "live" | "past" | "plan";
type Change = (fn: (list: LiveExercise[]) => LiveExercise[]) => void;
type Sheet = { what: "add" | "reorder" } | { what: "swap" | "superset" | "plates"; id: string; weight?: number };
export type Goal = { objective: Objective; met: boolean };

export function ExerciseList({ mode, list, edit, goals = [], onTick, onTime, undoBottom = 104 }: {
  mode: ListMode;
  list: LiveExercise[];
  edit: Change;
  goals?: Goal[];
  onTick?: (e: LiveExercise, st: LiveSet) => void;   // live: `st` as it now stands, its blank cells filled in
  onTime?: (e: LiveExercise, st: LiveSet) => void;   // live: put this set on the clock
  undoBottom?: number;
}) {
  const s = usePeak();
  const { data } = s;
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [undo, setUndo] = useState<{ text: string; was: LiveExercise[] } | null>(null);
  const ids = list.map((e) => e.exerciseId);
  const on = sheet && "id" in sheet ? list.find((e) => e.id === sheet.id) : undefined;
  const close = () => setSheet(null);

  // Any other change ends the chance to undo: going back would drop it too.
  const change: Change = (fn) => { setUndo(null); edit(fn); };
  const remove = (text: string, fn: Parameters<Change>[0]) => { edit(fn); setUndo({ text, was: list }); };

  /** The same rows as last time, blank. */
  const like = (id: string): LiveExercise => {
    const prev = lastTime(id, data.sessions);
    return prev ? { ...fromRoutine(routineFrom([prev], s.restFor)[0], s.restFor(id)), note: undefined, superset: undefined } : newExercise(id, s.restFor(id), mode === "plan" ? 3 : 1);
  };
  const swap = (e: LiveExercise, id: string, text = `${EXERCISE_BY_ID[e.exerciseId]?.name ?? "Exercise"} swapped`) => remove(text, (l) =>
    e.sets.some((st) => st.done) && mode === "live" ? swapRest(l, e.id, id, s.restFor(id), { weight: "", reps: "" }) : l.map((x) => (x.id === e.id ? swapExercise(x, id, s.restFor(id)) : x)));
  const regear = (e: LiveExercise, id: string) => {
    const text = `Switched to ${gearOf(id)!.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())}`;
    if (mode === "live") swap(e, id, text);
    else remove(text, (l) => l.map((x) => (x.id === e.id ? switchGear(x, id, mode) : x)));
  };

  return (
    <>
      {list.map((e, i) => (
        <Block key={e.id} e={e} list={list} i={i} mode={mode} change={change} remove={remove} open={setSheet} onGear={(id) => regear(e, id)}
          goal={ids.indexOf(e.exerciseId) === i ? goals.find((g) => g.objective.exerciseId === e.exerciseId) : undefined}
          onTick={onTick && ((st) => { setUndo(null); onTick(e, st); })} onTime={onTime && ((st) => onTime(e, st))} />
      ))}
      <button type="button" className="pk-press" onClick={() => setSheet({ what: "add" })} style={{ ...plain, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "calc(100% + 24px)", height: 56, margin: `${list.length ? 12 : 16}px -12px 0`, border: `1.5px dashed ${C.ghost}`, borderRadius: 20, fontSize: 16, fontWeight: 560 }}>
        <Icon name="plus" size={20} />Add exercise
      </button>

      {sheet?.what === "add" && <ExercisePickerModal mode="add" inUse={ids} onClose={close} onAdd={(picked) => change((l) => [...l, ...picked.map(like)])} />}
      {sheet?.what === "swap" && on && <ExercisePickerModal mode="swap" swapFor={on.exerciseId} inUse={ids} onClose={close} onPick={(id) => swap(on, id)} />}
      {sheet?.what === "reorder" && <ReorderSheet list={list} onMove={(id, at) => change((l) => moveExercise(l, id, at))} onClose={close} />}
      {sheet?.what === "superset" && on && <SupersetSheet list={list} of={on} onPick={(id) => change((l) => joinSuperset(l, on.id, id))} onClose={close} />}
      {sheet?.what === "plates" && on && <PlateSheet exerciseId={on.exerciseId} weight={sheet.weight ?? 0} onClose={close} />}
      <UndoBar text={undo?.text ?? null} onUndo={() => { edit(() => undo!.was); setUndo(null); }} onGone={() => setUndo(null)} bottom={undoBottom} />
    </>
  );
}

// ── One exercise ─────────────────────────────────────────────────────────────
const CELLS: Record<LogKind, Cell[]> = { reps: ["weight", "reps"], time: ["weight", "time"], distance: ["weight", "dist"], cardio: ["dist", "time"] };
const CELL_W: Record<Cell, number> = { weight: 66, reps: 56, repsTo: 44, rpe: 42, time: 66, dist: 60 };
const ROW = 36;
const SAID: Record<Cell, string> = { weight: "Weight", reps: "Reps", repsTo: "Most reps", rpe: "RPE", time: "Time", dist: "Distance" };
const KINDS: [SetKind | undefined, string][] = [[undefined, "Normal set"], ["warmup", "Warm-up set"], ["drop", "Drop set"], ["failure", "To failure"]];

/** Last time's set in the least room: "80 × 6", "BW+10 × 5", "1:30", "40 × 50 m". Too long for its column, it breaks before the ×. */
function wasText(p: SetRecord, ex: ExerciseDef | undefined, sys: UnitSystem): string {
  const kg = p.weight?.value;
  const load = kg ? `${kg < 0 ? "BW−" : ex?.isBodyweight ? "BW+" : ""}${loadToDisplay(Math.abs(kg), sys)}` : ex?.isBodyweight && p.reps ? "BW" : null;
  if (p.reps > 0) return load ? `${load} ×\u00a0${p.reps}` : count(p.reps, "rep");
  if (p.durationSec && p.distanceM) return `${kmToDisplay(p.distanceM / 1000, sys, 1)} in\u00a0${fmtClock(p.durationSec)}`;
  const size = p.distanceM ? `${mToCarry(p.distanceM, sys)}\u00a0${carryUnit(sys)}` : fmtClock(p.durationSec ?? 0);
  return load ? `${load} ×\u00a0${size}` : size;
}

function Block({ e, list, i, mode, goal, change, remove, open, onGear, onTick, onTime }: {
  e: LiveExercise; list: LiveExercise[]; i: number; mode: ListMode; goal?: Goal;
  change: Change; remove: (text: string, fn: Parameters<Change>[0]) => void; open: (sheet: Sheet) => void; onGear: (id: string) => void;
  onTick?: (st: LiveSet) => void; onTime?: (st: LiveSet) => void;
}) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem, live = mode === "live";
  const ex = EXERCISE_BY_ID[e.exerciseId];
  const name = ex ? fullName(ex) : e.exerciseId, movement = movementOf(e.exerciseId);
  const log = logKindOf(ex);
  const cells: Cell[] = [...CELLS[log], ...(mode === "plan" ? (log === "reps" ? ["repsTo" as const] : []) : data.settings.rpe ? ["rpe" as const] : [])];
  const openAt = e.sets.findIndex((st) => !st.done);
  const [noting, setNoting] = useState(false);

  const prev = useMemo(() => (live ? lastTime(e.exerciseId, data.sessions) : null), [live, e.exerciseId, data.sessions]);
  const was = previousSets(e.sets, prev);
  const hints: Hint[] = live ? hintsFor(e, prev, sys) : mode === "plan" ? e.sets.map((_, k) => above(e.sets, k)) : [];

  const setOf = (id: string, fn: (st: LiveSet) => LiveSet) => change((l) => l.map((x) => (x.id === e.id ? { ...x, sets: x.sets.map((st) => (st.id === id ? fn(st) : st)) } : x)));
  const patch = (over: Partial<LiveExercise>) => change((l) => l.map((x) => (x.id === e.id ? { ...x, ...over } : x)));
  const rest = (by: number) => {
    const restSec = Math.max(0, Math.min(MAX_REST, e.restSec + by * REST_STEP));
    patch({ restSec });
    if (live) s.setRestFor(e.exerciseId, restSec);
  };

  // ── the bar ──
  const now = e.sets[openAt < 0 || !live ? e.sets.length - 1 : openAt];
  const load = now ? numOf(now.weight || hints[e.sets.indexOf(now)]?.weight) : 0;
  const barbell = ex?.equipment === "barbell" && log === "reps" && mode !== "plan";
  const bar = barFor(data, e.exerciseId);

  const warmUp = () => {
    const at = e.sets.findIndex((st) => st.kind !== "warmup");
    const top = live && !ex?.isBodyweight ? numOf(e.sets[at]?.weight || hints[at]?.weight) : 0;
    const step = sys === "imperial" ? 5 : ex?.equipment === "dumbbell" || ex?.equipment === "kettlebell" ? 2 : 2.5;
    const sets = warmupLoads(top, ex?.equipment === "barbell" ? bar : 0, step).map((x) => newSet({ kind: "warmup", weight: String(x.weight), reps: String(x.reps) }));
    patch({ sets: [...(sets.length ? sets : [newSet({ kind: "warmup" })]), ...e.sets] });
  };

  const inSet = e.superset != null, starts = inSet && list[i - 1]?.superset !== e.superset, ends = inSet && list[i + 1]?.superset !== e.superset;
  const grid: CSSProperties = {
    ...nums, display: "grid", alignItems: "center", columnGap: 6, margin: "0 -6px",
    gridTemplateColumns: live ? `32px 1fr ${cells.map((c) => `${CELL_W[c]}px`).join(" ")} ${ROW}px` : `32px repeat(${cells.length}, minmax(0, 1fr))`,
  };
  const head = (c: Cell) => {
    if (c === "reps") return "Reps";
    if (c === "repsTo") return "up to";
    if (c === "time") return "Time";
    if (c === "rpe") return "RPE";
    if (c === "dist") return log === "cardio" ? distanceUnit(sys) : carryUnit(sys);
    // A bodyweight lift loads the body itself, so its weight is what's added, or the help.
    return `${ex?.assisted ? "−\u00a0" : ex?.isBodyweight || log === "time" ? "+\u00a0" : ""}${weightUnit(sys)}${ex && isPerArm(ex) ? "/arm" : ""}`;
  };
  const marks = setMarks(e.sets);
  const sub = mode === "plan" ? (e.restSec ? `Rest ${fmtClock(e.restSec)}` : "No rest") : prev ? fmtShort(prev.at) : "";
  const said = goal ? `${goal.met ? "beat" : "to beat,"} ${objectiveText(goal.objective, sys)}` : prev && mode !== "plan" ? `last time ${sub}` : sub;

  const tick = (st: LiveSet, k: number, line: HTMLElement | null) => {
    if (st.done) return onTick!({ ...st, done: false });
    const full = withHint(st, hints[k]);
    if (filled(full, ex, sys)) onTick!({ ...full, done: true });
    else [...line!.querySelectorAll<HTMLInputElement>("input:not([data-cell=weight]):not([data-cell=rpe])")].find((x) => !x.value)?.focus();
  };

  return (
    <section aria-label={inSet ? `${name}, superset` : name} style={cardStyle(!i, inSet && !starts, inSet && !ends)}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <ExerciseHead id={e.exerciseId} name={movement?.name ?? name} label={`${name}${said && `, ${said}`}, history and records`} onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: e.exerciseId } })}>
          {goal ? <><Check on={goal.met} size={16} /><span style={{ color: goal.met ? C.ink : undefined }}>{objectiveText(goal.objective, sys)}</span></> : sub}
        </ExerciseHead>
        {movement && <GearMenu name={movement.name} of={gearFor(e.exerciseId)} on={e.exerciseId} onPick={onGear} style={{ marginRight: -8 }} />}
        <span style={{ marginRight: -6 }}>
          <Menu label={`${name}, options`} width={248}>
            <MenuItem onClick={() => open({ what: "swap", id: e.id })}>Swap exercise</MenuItem>
            {list.length > 1 && <MenuItem onClick={() => open({ what: "reorder" })}>Reorder exercises</MenuItem>}
            {inSet ? <MenuItem onClick={() => change((l) => leaveSuperset(l, e.id))}>Leave superset</MenuItem> : list.length > 1 && <MenuItem onClick={() => open({ what: "superset", id: e.id })}>Superset with…</MenuItem>}
            {log === "reps" && !e.sets.some((st) => st.kind === "warmup") && <MenuItem onClick={warmUp}>Add warm-up sets</MenuItem>}
            {mode !== "past" && (
              <div style={{ ...menuRow, paddingRight: 4 }}>
                <span>Rest</span>
                <Stepper label="rest" value={e.restSec ? fmtClock(e.restSec) : "Off"} onStep={rest} />
              </div>
            )}
            <MenuItem danger onClick={() => remove(`${ex?.name ?? name} removed`, (l) => tidySupersets(l.filter((x) => x.id !== e.id)))}>Remove exercise</MenuItem>
          </Menu>
        </span>
      </div>

      {e.note != null && (
        <TextBox value={e.note} autoFocus={noting} placeholder="Note" aria-label={`Note for ${name}`} onChange={(note) => patch({ note })} onBlur={() => { setNoting(false); if (!e.note?.trim()) patch({ note: undefined }); }}
          style={{ margin: "6px -9px 0", width: "calc(100% + 18px)", padding: "6px 8px", borderRadius: radius.sm, background: "none", fontSize: 15, color: C.inkDust }} />
      )}

      <div style={{ ...grid, ...labelStyle, marginTop: 12, marginBottom: -2 }}>
        <span style={{ paddingLeft: 6 }}>Set</span>
        {live && <span>Previous</span>}
        {cells.map((c) => <span key={c} style={{ textAlign: "center", whiteSpace: "nowrap" }}>{head(c)}</span>)}
        {live && <span />}
      </div>

      {e.sets.map((st, k) => {
        const called = markName(marks[k]), Called = called[0].toUpperCase() + called.slice(1);
        const hint = hints[k];
        const ready = live && filled(withHint(st, hint), ex, sys);
        const grey = (c: Cell): string | undefined => {
          const v = c === "rpe" ? undefined : c === "repsTo" ? (st.reps ? undefined : above(e.sets, k).repsTo) : hint?.[c as keyof Hint];
          return v ? String(v) : c === "weight" && ex?.isBodyweight && !ex.assisted ? "BW" : c === "time" ? "0:00" : "–";
        };
        const done = live && st.done; // a past set is still open to be corrected
        const well = done ? "transparent" : C.ground; // the page, through the card
        return (
          <div key={st.id} data-set style={{ ...grid, gridTemplateRows: ROW, marginTop: 8, borderRadius: radius.md, background: done ? C.overlay : undefined, fontSize: 16 }}>
            <Menu label={`${Called}, options`} align="left" width={200} trigger={marks[k]} style={{ ...nums, justifyContent: "flex-start", height: 44, paddingLeft: 6, fontSize: 16, color: C.ink }}>
              {log !== "cardio" && KINDS.map(([kind, label]) => <MenuItem key={label} checked={st.kind === kind} onClick={() => setOf(st.id, (x) => ({ ...x, kind }))}>{label}</MenuItem>)}
              <MenuItem danger onClick={() => remove("Set removed", (l) => l.map((x) => (x.id === e.id ? { ...x, sets: x.sets.filter((y) => y.id !== st.id) } : x)))}>Remove set</MenuItem>
            </Menu>
            {live && (was[k]
              ? <button type="button" disabled={st.done} aria-label={`Use last time's ${wasText(was[k]!, ex, sys)}`} onClick={() => setOf(st.id, (x) => ({ ...x, ...cellsOf({ kg: was[k]!.weight?.value, reps: was[k]!.reps, sec: was[k]!.durationSec, m: was[k]!.distanceM }, ex, sys) }))} style={{ ...plain, height: 44, color: C.inkDust, fontSize: 15, lineHeight: "17px", cursor: st.done ? "default" : "pointer" }}>{wasText(was[k]!, ex, sys)}</button>
              : <span style={{ color: C.inkWorn }}>–</span>)}
            {cells.map((c) => (
              <input
                key={c} className="pk-cell" data-cell={c} inputMode={c === "weight" || c === "dist" || c === "rpe" ? "decimal" : "numeric"} autoComplete="off" enterKeyHint={live ? "done" : "next"}
                aria-label={`${SAID[c]}${c === "weight" && ex && isPerArm(ex) ? " per arm" : ""}, ${called}`} value={st[c] ?? ""} placeholder={grey(c)}
                onFocus={(x) => x.currentTarget.select()}
                onChange={(x) => setOf(st.id, (y) => typeCell(y, c, x.target.value))}
                onKeyDown={live ? (x) => { if (x.key === "Enter") { x.preventDefault(); tick(st, k, x.currentTarget.closest("[data-set]")); } } : undefined}
                style={{ ...cellInput, display: "block", height: ROW, padding: 0, background: well }}
              />
            ))}
            {live && (
              <button type="button" className="pk-press" aria-pressed={st.done} aria-label={`${Called} done`} onClick={(x) => tick(st, k, x.currentTarget.closest("[data-set]"))} style={{ ...plain, width: 44, height: 44, margin: "0 -4px", display: "grid", placeItems: "center" }}>
                <span style={{ width: ROW, height: ROW, display: "grid", placeItems: "center", borderRadius: radius.md, background: done ? C.accent : well, color: done ? C.onAction : ready ? C.inkDust : C.ghost }}><Icon name="check" size={20} stroke={done ? 2.4 : 1.8} /></span>
              </button>
            )}
          </div>
        );
      })}

      {barbell && load > 0 && (
        <button type="button" className="pk-press" onClick={() => open({ what: "plates", id: e.id, weight: load })} aria-label={`Plates: ${platesText(load, bar, sys)}`} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, minHeight: 44, marginTop: 8, fontSize: 15, lineHeight: "20px" }}>
          <Plates each={platesFor(load, bar, sys).each} sys={sys} k={0.3} />{platesText(load, bar, sys)}
        </button>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: barbell && load > 0 ? 0 : 4 }}>
        <Tool icon="plus" onClick={() => change((l) => l.map((x) => (x.id === e.id ? addSet(x) : x)))}>Add set</Tool>
        {onTime && (log === "time" || log === "cardio") && openAt >= 0 && <Tool icon="timer" onClick={() => onTime(withHint(e.sets[openAt], hints[openAt]))}>Start timer</Tool>}
        {e.note == null && <Tool icon="edit" quiet onClick={() => { setNoting(true); patch({ note: "" }); }}>Note</Tool>}
      </div>
    </section>
  );
}

/** Something to do to the exercise, along the foot of its card. */
const Tool = ({ icon, quiet, onClick, children }: { icon: IconName; quiet?: boolean; onClick: () => void; children: string }) => (
  <button type="button" className="pk-press" onClick={onClick} style={{ ...plain, display: "flex", alignItems: "center", gap: 8, height: 44, fontSize: 15, fontWeight: 560, color: quiet ? C.inkDust : C.ink }}>
    <span style={{ marginLeft: -3 }}><Icon name={icon} size={18} /></span>{children}
  </button>
);
