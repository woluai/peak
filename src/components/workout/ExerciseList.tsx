// Peak — the exercises of a workout as set tables (DESIGN.md → Set logger): the live one, one being
// written down afterwards, or a routine being built. The rows, menus and rules are the same for all
// three; only the columns differ.

import { useMemo, useState, type CSSProperties } from "react";
import { usePeak, type LiveExercise, type LiveSet } from "../../store";
import { C, radius } from "../../theme";
import { GhostButton, PerArmBadge, Stepper, TextBox, UnitToggle, cellInput, labelStyle, nums } from "../ui";
import { Check, objectiveText } from "../game";
import { Icon } from "../Icon";
import { Menu, MenuItem, menuRow } from "../Menu";
import { UndoBar, oneLine, plain } from "../list";
import { ExercisePickerModal } from "../ExercisePickerModal";
import { Star } from "../feed/visuals";
import { count, fmtShort, setLabel } from "../feed/format";
import { PlateSheet, ReorderSheet, SupersetSheet, barFor, platesText } from "./sheets";
import { useLiftCoach } from "./LiftCoach";
import {
  above, addSet, cellsOf, filled, fromRoutine, hintsFor, joinSuperset, lastTime, leaveSuperset, markName, moveExercise, newExercise, newSet, numOf, previousSets, routineFrom, setMarks, swapExercise, swapRest,
  tidySupersets, toEntries, toRecords, typeCell, warmupLoads, withHint, type Cell, type Hint,
} from "../../engine/workoutDraft";
import { NO_BESTS, beats, bestsWith, effortsOf } from "../../engine/lifts";
import { exerciseRow } from "../../engine/sessionDetail";
import { MAX_REST, REST_STEP } from "../../constants/ui";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { isPerArm, logKindOf } from "../../data/exerciseCatalog";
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
  const swap = (e: LiveExercise, id: string) => remove(`${EXERCISE_BY_ID[e.exerciseId]?.name ?? "Exercise"} swapped`, (l) =>
    e.sets.some((st) => st.done) && mode === "live" ? swapRest(l, e.id, id, s.restFor(id), { weight: "", reps: "" }) : l.map((x) => (x.id === e.id ? swapExercise(x, id, s.restFor(id)) : x)));

  return (
    <>
      {list.map((e, i) => (
        <Block key={e.id} e={e} list={list} i={i} mode={mode} change={change} remove={remove} open={setSheet}
          goal={ids.indexOf(e.exerciseId) === i ? goals.find((g) => g.objective.exerciseId === e.exerciseId) : undefined}
          onTick={onTick && ((st) => { setUndo(null); onTick(e, st); })} onTime={onTime && ((st) => onTime(e, st))} />
      ))}
      {list.length
        ? <GhostButton onClick={() => setSheet({ what: "add" })} style={{ marginTop: 32 }}>Add exercise</GhostButton>
        : (
          <button type="button" className="pk-press" onClick={() => setSheet({ what: "add" })} style={{ ...plain, display: "flex", alignItems: "center", gap: 10, width: "100%", height: 56, marginTop: 24, padding: "0 16px", border: `1.5px dashed ${C.ghost}`, borderRadius: radius.md, fontSize: 16, fontWeight: 560 }}>
            <Icon name="plus" size={20} />Add an exercise
          </button>
        )}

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
const CELL_W: Record<Cell, number> = { weight: 48, reps: 44, repsTo: 44, rpe: 40, time: 56, dist: 48 };
const SAID: Record<Cell, string> = { weight: "Weight", reps: "Reps", repsTo: "Most reps", rpe: "RPE", time: "Time", dist: "Distance" };
const KINDS: [SetKind | undefined, string][] = [[undefined, "Normal set"], ["warmup", "Warm-up set"], ["drop", "Drop set"], ["failure", "To failure"]];

/** Last time's set in the least room: "80 × 6", "BW+10 × 5", "1:30", "40 × 50 m". */
function wasText(p: SetRecord, ex: ExerciseDef | undefined, sys: UnitSystem): string {
  const kg = p.weight?.value;
  const load = kg ? `${kg < 0 ? "BW−" : ex?.isBodyweight ? "BW+" : ""}${loadToDisplay(Math.abs(kg), sys)}` : ex?.isBodyweight && p.reps ? "BW" : null;
  if (p.reps > 0) return load ? `${load} × ${p.reps}` : count(p.reps, "rep");
  if (p.durationSec && p.distanceM) return `${kmToDisplay(p.distanceM / 1000, sys, 1)} in ${fmtClock(p.durationSec)}`;
  const size = p.distanceM ? `${mToCarry(p.distanceM, sys)}\u00a0${carryUnit(sys)}` : fmtClock(p.durationSec ?? 0);
  return load ? `${load} × ${size}` : size;
}

function Block({ e, list, i, mode, goal, change, remove, open, onTick, onTime }: {
  e: LiveExercise; list: LiveExercise[]; i: number; mode: ListMode; goal?: Goal;
  change: Change; remove: (text: string, fn: Parameters<Change>[0]) => void; open: (sheet: Sheet) => void;
  onTick?: (st: LiveSet) => void; onTime?: (st: LiveSet) => void;
}) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem, live = mode === "live";
  const ex = EXERCISE_BY_ID[e.exerciseId];
  const name = ex?.name ?? e.exerciseId;
  const log = logKindOf(ex);
  const cells: Cell[] = [...CELLS[log], ...(mode === "plan" ? (log === "reps" ? ["repsTo" as const] : []) : data.settings.rpe ? ["rpe" as const] : [])];
  const openAt = e.sets.findIndex((st) => !st.done);
  const [noting, setNoting] = useState(false);

  const prev = useMemo(() => (live ? lastTime(e.exerciseId, data.sessions) : null), [live, e.exerciseId, data.sessions]);
  const was = previousSets(e.sets, prev);
  const coach = useLiftCoach(e, list, live);
  const hints: Hint[] = live ? hintsFor(e, prev, sys) : mode === "plan" ? e.sets.map((_, k) => above(e.sets, k)) : [];
  if (coach.hint && openAt >= 0) hints[openAt] = coach.hint;

  // The star, by the same rule as the report afterwards.
  const bw = data.biometric?.build.bodyweightKg;
  const bests = useMemo(() => (live ? effortsOf(e.exerciseId, data.sessions).reduce((b, x) => bestsWith(b, x.sets), NO_BESTS) : NO_BESTS), [live, e.exerciseId, data.sessions]);
  const ticked = e.sets.filter((st) => st.done && st.kind !== "warmup" && filled(st, ex, sys));
  const row = live && ticked.length ? exerciseRow(toRecords(toEntries([{ ...e, sets: ticked }], sys, true))[0], bw) : null;
  const beat = row && beats(row.sets, bests, row.log);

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
    ...nums, display: "grid", alignItems: "center",
    ...(live ? { gridTemplateColumns: `32px 1fr ${cells.map((c) => `${CELL_W[c] + 8}px`).join(" ")} 32px` } : { gridTemplateColumns: `24px repeat(${cells.length}, minmax(0, 1fr))`, columnGap: 12 }),
  };
  const head = (c: Cell) => {
    if (c === "reps") return "Reps";
    if (c === "repsTo") return "up to";
    if (c === "time") return "Time";
    if (c === "rpe") return "RPE";
    if (c === "dist") return log === "cardio" ? distanceUnit(sys) : carryUnit(sys);
    // A bodyweight lift loads the body itself, so its weight is what's added, or the help.
    return <>{ex?.assisted ? "−\u00a0" : ex?.isBodyweight || log === "time" ? "+\u00a0" : ""}{live && i === 0 ? <UnitToggle kind="weight" /> : weightUnit(sys)}</>;
  };
  const marks = setMarks(e.sets);

  const tick = (st: LiveSet, k: number, line: HTMLElement | null) => {
    if (st.done) return onTick!({ ...st, done: false });
    const full = withHint(st, hints[k]);
    if (filled(full, ex, sys)) onTick!({ ...full, done: true });
    else [...line!.querySelectorAll<HTMLInputElement>("input:not([data-cell=weight]):not([data-cell=rpe])")].find((x) => !x.value)?.focus();
  };

  return (
    <section aria-label={name} style={{ position: "relative", marginTop: 32 }}>
      {inSet && <span aria-hidden style={{ position: "absolute", left: -18, top: starts ? 2 : -32, bottom: ends ? 2 : 0, width: 2, borderRadius: 1, background: C.ghost }} />}
      {starts && <div style={{ ...labelStyle, marginBottom: 2 }}>Superset</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button type="button" onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: e.exerciseId } })} aria-label={`${name}, history and records`} style={{ ...plain, minWidth: 0 }}>
          <span style={{ ...oneLine, fontSize: 16, lineHeight: "24px", fontWeight: 600 }}>{name}</span>
        </button>
        {ex && isPerArm(ex) && <PerArmBadge />}
        <span style={{ marginLeft: "auto", marginRight: -8 }}>
          <Menu label={`${name}, options`} width={248}>
            <MenuItem onClick={() => open({ what: "swap", id: e.id })}>Swap exercise</MenuItem>
            {list.length > 1 && <MenuItem onClick={() => open({ what: "reorder" })}>Reorder exercises</MenuItem>}
            {inSet ? <MenuItem onClick={() => change((l) => leaveSuperset(l, e.id))}>Leave superset</MenuItem> : list.length > 1 && <MenuItem onClick={() => open({ what: "superset", id: e.id })}>Superset with…</MenuItem>}
            {e.note == null && <MenuItem onClick={() => { setNoting(true); patch({ note: "" }); }}>Add a note</MenuItem>}
            {log === "reps" && !e.sets.some((st) => st.kind === "warmup") && <MenuItem onClick={warmUp}>Add warm-up sets</MenuItem>}
            {mode !== "past" && (
              <div style={{ ...menuRow, paddingRight: 4 }}>
                <span>Rest</span>
                <Stepper label="rest" value={e.restSec ? fmtClock(e.restSec) : "Off"} onStep={rest} />
              </div>
            )}
            {coach.items}
            <MenuItem danger onClick={() => remove(`${name} removed`, (l) => tidySupersets(l.filter((x) => x.id !== e.id)))}>Remove exercise</MenuItem>
          </Menu>
        </span>
      </div>

      {goal ? (
        <div style={{ ...nums, display: "flex", alignItems: "center", gap: 8, fontSize: 15, color: goal.met ? C.ink : C.inkDust }}><Check on={goal.met} size={16} />{objectiveText(goal.objective, sys)}</div>
      ) : (
        <div style={{ ...labelStyle, ...nums }}>{live ? (prev ? `Last time ${fmtShort(prev.at)}` : "First time") : mode === "plan" && (e.restSec ? `Rest ${fmtClock(e.restSec)}` : "No rest timer")}</div>
      )}
      {e.note != null && (
        <TextBox value={e.note} autoFocus={noting} placeholder="Note" aria-label={`Note for ${name}`} onChange={(note) => patch({ note })} onBlur={() => { setNoting(false); if (!e.note?.trim()) patch({ note: undefined }); }}
          style={{ margin: "6px -9px 0", width: "calc(100% + 18px)", padding: "6px 8px", borderRadius: radius.sm, background: "none", fontSize: 15, color: C.inkDust }} />
      )}
      {coach.note}

      <div style={{ ...grid, ...labelStyle, marginTop: 10, minHeight: 20 }}>
        <span>Set</span>
        {live && <span>Previous</span>}
        {cells.map((c) => <span key={c} style={{ display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", width: live ? CELL_W[c] : undefined }}>{head(c)}</span>)}
        {live && <span />}
      </div>

      {e.sets.map((st, k) => {
        const called = markName(marks[k]), Called = called[0].toUpperCase() + called.slice(1);
        const state = !live ? "form" : st.done ? "done" : k === openAt ? "current" : "later";
        const lit = state === "current" || state === "form";
        const hint = hints[k];
        const ready = live && filled(withHint(st, hint), ex, sys);
        const grey = (c: Cell): string | undefined => {
          const v = c === "rpe" ? undefined : c === "repsTo" ? (st.reps ? undefined : above(e.sets, k).repsTo) : hint?.[c as keyof Hint];
          return v ? String(v) : c === "weight" && ex?.isBodyweight && !ex.assisted ? "BW" : c === "time" ? "0:00" : "–";
        };
        return (
          <div key={st.id} data-set style={{ ...grid, position: "relative", minHeight: 40, fontSize: 15 }}>
            {state === "current" && <span aria-hidden style={{ position: "absolute", left: -12, top: 10, bottom: 10, width: 2, borderRadius: 1, background: C.accent }} />}
            <Menu label={`${Called}, options`} align="left" width={200} trigger={marks[k]}
              style={{ ...nums, justifyContent: "flex-start", width: 32, height: 40, margin: "0 0 0 -4px", paddingLeft: 4, fontSize: 15, color: lit ? C.ink : C.inkWorn }}>
              {log !== "cardio" && KINDS.map(([kind, label]) => <MenuItem key={label} checked={st.kind === kind} onClick={() => setOf(st.id, (x) => ({ ...x, kind }))}>{label}</MenuItem>)}
              <MenuItem danger onClick={() => remove("Set removed", (l) => l.map((x) => (x.id === e.id ? { ...x, sets: x.sets.filter((y) => y.id !== st.id) } : x)))}>Remove set</MenuItem>
            </Menu>
            {live && (was[k]
              ? <button type="button" disabled={st.done} aria-label={`Use last time's ${wasText(was[k]!, ex, sys)}`} onClick={() => setOf(st.id, (x) => ({ ...x, ...cellsOf({ kg: was[k]!.weight?.value, reps: was[k]!.reps, sec: was[k]!.durationSec, m: was[k]!.distanceM }, ex, sys) }))} style={{ ...plain, height: 40, color: C.inkWorn, fontSize: 14, whiteSpace: "nowrap", cursor: st.done ? "default" : "pointer" }}>{wasText(was[k]!, ex, sys)}</button>
              : <span style={{ color: C.inkWorn }}>–</span>)}
            {cells.map((c) => (
              <span key={c} style={{ position: "relative", width: live ? CELL_W[c] : undefined }}>
                <input
                  className="pk-cell" data-cell={c} inputMode={c === "weight" || c === "dist" || c === "rpe" ? "decimal" : "numeric"} autoComplete="off" enterKeyHint={live ? "done" : "next"}
                  aria-label={`${SAID[c]}, ${called}`} value={st[c] ?? ""} placeholder={grey(c)}
                  onFocus={(x) => x.currentTarget.select()}
                  onChange={(x) => setOf(st.id, (y) => typeCell(y, c, x.target.value))}
                  onKeyDown={live ? (x) => { if (x.key === "Enter") { x.preventDefault(); tick(st, k, x.currentTarget.closest("[data-set]")); } } : undefined}
                  style={{
                    ...cellInput, display: "block", width: "100%", height: live ? 28 : 32, padding: 0, fontSize: 15,
                    background: lit ? C.raised : "transparent", borderColor: state === "done" ? "transparent" : C.hair,
                    color: lit || (state === "done" && (c === "reps" || c === "time" || c === "dist")) ? C.ink : state === "done" ? C.inkDust : C.inkWorn,
                  }}
                />
                {beat && ticked[beat.i].id === st.id && c === cells[1] && <span role="img" aria-label="Record" style={{ position: "absolute", left: "100%", marginLeft: -9, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: C.accent, pointerEvents: "none" }}>★</span>}
              </span>
            ))}
            {live && (
              <button type="button" className="pk-press" aria-pressed={st.done} aria-label={`${Called} done`} onClick={(x) => tick(st, k, x.currentTarget.closest("[data-set]"))}
                style={{ width: 32, height: 40, padding: 0, border: "none", background: "none", cursor: "pointer", display: "grid", placeItems: "center" }}>
                <span style={{ width: 28, height: 28, boxSizing: "border-box", display: "grid", placeItems: "center", borderRadius: radius.sm, fontSize: 15, border: `1px solid ${state === "current" ? C.hair : "transparent"}`, background: state === "current" ? C.raised : "transparent", color: st.done ? C.ink : ready ? C.inkDust : C.inkWorn }}>✓</span>
              </button>
            )}
          </div>
        );
      })}

      <div style={{ ...nums, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 8 }}>
        <GhostButton onClick={() => change((l) => l.map((x) => (x.id === e.id ? addSet(x) : x)))}>Add set</GhostButton>
        {barbell && load > 0 && (
          <button type="button" className="pk-press" onClick={() => open({ what: "plates", id: e.id, weight: load })} aria-label={`Plates: ${platesText(load, bar, sys)}`} style={{ ...plain, minHeight: 36, color: C.inkDust, fontSize: 14, textAlign: "right" }}>{platesText(load, bar, sys)}</button>
        )}
        {onTime && (log === "time" || log === "cardio") && openAt >= 0 && <GhostButton onClick={() => onTime(withHint(e.sets[openAt], hints[openAt]))}>Start timer</GhostButton>}
      </div>
      {beat && row && (
        <div role="status" style={{ ...nums, marginTop: 8, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>
          <Star /> {beatText(beat, setLabel({ kg: row.sets[beat.i].weightKg, reps: row.sets[beat.i].reps, sec: row.sets[beat.i].sec }, !!ex?.isBodyweight, sys))}
        </div>
      )}
    </section>
  );
}

/** "12 reps, 1 more than your best", in words for whichever kind of record it is. */
function beatText(b: NonNullable<ReturnType<typeof beats>>, label: string): string {
  if (b.kind === "reps") return `${b.value} reps, ${b.value - b.was} more than your best`;
  if (b.kind === "hold") return `${fmtClock(b.value)}, ${fmtClock(b.value - b.was)} longer than before`;
  return `${label}, your best set so far`;
}
