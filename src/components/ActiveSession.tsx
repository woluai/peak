// Peak — the live Gym session (§6.4). A full-screen, in-progress workout tracker:
// a running clock, live volume + sets, per-set check-off with a rest timer, smart
// exercise swaps, and a minimize-to-bar so the session keeps running in the
// background. "Finish" commits the completed sets as a real Session via the store.

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { usePeak, type LiveExercise, type LiveSet } from "../store";
import { C, radius } from "../theme";
import { inputStyle, cellInput, UnitToggle, PerArmBadge, GhostButton, PrimaryButton, labelStyle, nums, heroNum, proseStyle } from "./ui";
import { Check, objectiveText } from "./game";
import { findRoutine, objectivesFor, isMet } from "../engine/game";
import { est1RM } from "../engine/math";
import { ExercisePickerModal } from "./ExercisePickerModal";
import { EXERCISE_BY_ID } from "../data/exercises";
import { categoryOf, isPerArm, perArmFactor, bodyweightLoadFactor } from "../data/exerciseCatalog";
import { fmtClock, kgToDisplay, weightToKg, weightUnit } from "../units";
import type { Objective, Session, UnitSystem } from "../types";
import { Z_INDEX, TIMINGS } from "../constants/ui";
import { buildPlateauCoachSuggestion, buildFeedbackCoachSuggestion, suggestionPlaceholders, adjustToDraftStrings, type CoachSuggestion } from "../engine/progressionHint";

// ── 1-second ticker — only runs while `active`, so an off-screen view's interval
//    isn't spinning (the elapsed/rest displays only matter while visible). ───────
function useNow(active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

const numOf = (s: string): number => {
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};
const repsValidOf = (st: LiveSet): boolean => Math.floor(numOf(st.reps)) > 0;
// Ticking a set logs the numbers the row is showing, so blank cells take their grey hint. Typing 0 still means "no weight".
const withHints = (st: LiveSet, hint: { w: string; reps: string }): LiveSet => {
  const w = numOf(hint.w), reps = Math.floor(numOf(hint.reps));
  return { ...st, weight: st.weight === "" && w > 0 ? String(w) : st.weight, reps: st.reps === "" && reps > 0 ? String(reps) : st.reps };
};
const clampRestSec = (sec: number): number => Number.isFinite(sec) ? Math.max(15, Math.min(600, Math.round(sec))) : TIMINGS.restDefaultSec;
// A draft set in canonical units: kg is null when the cell is blank or zero.
const logged = (st: LiveSet, sys: UnitSystem) => {
  const w = numOf(st.weight);
  return { weightKg: w > 0 ? weightToKg(w, sys) : null, reps: Math.floor(numOf(st.reps)) };
};

// Per-exercise "last time" from session history (newest-first), for ghost hints.
type Prev = { day: string; sets: { wKg: number | null; reps: number }[] };
function lastPerformance(exerciseId: string, sessions: Session[]): Prev | null {
  for (const sess of sessions) {
    const entry = sess.entries.find((e) => e.exerciseId === exerciseId);
    if (entry && entry.sets.length > 0) {
      return { day: sess.localDay, sets: entry.sets.map((st) => ({ wKg: st.weight?.value ?? null, reps: st.reps })) };
    }
  }
  return null;
}

// ──────────────────────────────────────────────────────────────────────────────
//  MINIMIZED BAR — shows whenever a session is live but the screen is collapsed.
// ──────────────────────────────────────────────────────────────────────────────
export function MiniSessionBar() {
  const s = usePeak();
  // Today leads with its own Resume, so the bar only shows on the other tabs.
  const show = !!s.activeSession && !s.activeOpen && s.tab !== "today";
  const now = useNow(show);
  if (!show || !s.activeSession) return null;
  const elapsed = Math.max(0, Math.floor((now - new Date(s.activeSession.startedAt).getTime()) / 1000));
  const doneSets = s.activeSession.exercises.reduce((n, ex) => n + ex.sets.filter((st) => st.done).length, 0);

  return (
    <button
      className="pk-press"
      onClick={() => s.set({ activeOpen: true })}
      style={{
        position: "absolute", left: 12, right: 12, bottom: "calc(env(safe-area-inset-bottom) + 72px)",
        zIndex: Z_INDEX.miniBar, display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
        padding: "10px 14px", borderRadius: radius.lg, border: "none",
        background: C.overlay, boxShadow: "0 12px 32px -12px rgba(0,0,0,0.7)", fontFamily: "inherit",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 3, background: C.accent, flexShrink: 0 }} />
      <div style={{ textAlign: "left", flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {s.activeSession.title || "Workout in progress"}
        </div>
        <div style={{ fontSize: 11, color: C.inkWorn }}>{fmtClock(elapsed)} · {doneSets} set{doneSets === 1 ? "" : "s"} done</div>
      </div>
      <span style={{ fontSize: 13, fontWeight: 600, color: C.ink, flexShrink: 0 }}>Resume</span>
    </button>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
//  ACTIVE SESSION — the full-screen live workout.
// ──────────────────────────────────────────────────────────────────────────────
export function ActiveSession() {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const a = s.activeSession;
  const now = useNow(!!a && s.activeOpen);

  const [picker, setPicker] = useState<{ mode: "add" } | { mode: "swap"; liExId: string; exerciseId: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [routineName, setRoutineName] = useState("");
  const [savedFlash, setSavedFlash] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [lastLogged, setLastLogged] = useState<string | null>(null); // drives the rest bar's "Next"

  // This component stays mounted across sessions — wipe transient UI whenever the
  // session identity changes so nothing (stale menu, save dialog) bleeds over.
  const startedAt = a?.startedAt;
  useEffect(() => {
    setPicker(null); setMenuOpen(false); setConfirmDiscard(false);
    setSaveOpen(false); setRoutineName(""); setSavedFlash(null);
    setScrolled(false); setLastLogged(null);
  }, [startedAt]);

  // The scroll container remounts at the top after a minimize.
  useEffect(() => { if (!s.activeOpen) setScrolled(false); }, [s.activeOpen]);

  const routineId = a?.routineId;
  const objectives = useMemo(() => {
    const routine = findRoutine(routineId, s.data.routines);
    return routine ? objectivesFor(routine, s.data.sessions, sys) : [];
  }, [startedAt, routineId, s.data.routines, s.data.sessions, sys]);

  // Rest timer lives on the persisted draft, so it survives minimize and is tied
  // to the session. Buzz once + auto-dismiss a few seconds after it completes.
  const restEndsAt = a?.restEndsAt ?? null;
  const restRemaining = restEndsAt != null ? Math.max(0, Math.round((restEndsAt - now) / 1000)) : 0;
  const restOver = restEndsAt != null && restRemaining <= 0;
  useEffect(() => {
    if (!restOver) return;
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(180);
    const id = setTimeout(() => s.setRest(null), 5000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restOver]);

  if (!a || !s.activeOpen) return null;

  const elapsed = Math.max(0, Math.floor((now - new Date(a.startedAt).getTime()) / 1000));

  // Bodyweight (display units) — the tonnage a calisthenics rep moves on top of any
  // belt/vest plates. Null when the user hasn't given a bodyweight (then it's excluded).
  const bwKg = s.data.biometric?.build.bodyweightKg ?? null;
  const bwDisp = bwKg != null ? kgToDisplay(bwKg, sys, 1) : null;

  // Live stats from DONE sets (committed work).
  const stats = a.exercises.reduce(
    (acc, ex) => {
      const exDef = EXERCISE_BY_ID[ex.exerciseId];
      const isBw = exDef?.isBodyweight ?? false;
      // Per-arm dumbbell/kettlebell work moves both implements — count the total tonnage.
      const armMult = exDef && !isBw ? perArmFactor(exDef) : 1;
      // Calisthenics move bodyweight×leverage each rep; the weight cell adds plates on top.
      const bwBaseDisp = isBw && exDef && bwDisp != null ? bwDisp * bodyweightLoadFactor(exDef) : 0;
      for (const st of ex.sets) {
        acc.total += 1;
        if (st.done) {
          acc.done += 1;
          acc.volume += (bwBaseDisp + numOf(st.weight) * armMult) * Math.floor(numOf(st.reps));
        }
      }
      return acc;
    },
    { done: 0, total: 0, volume: 0 },
  );
  const canFinish = a.exercises.some((ex) => ex.sets.some((st) => st.done && repsValidOf(st)));

  const onToggleDone = (liEx: LiveExercise, st: LiveSet) => {
    if (!st.done && !repsValidOf(st)) return;   // can't complete an empty set
    const becomingDone = !st.done;
    s.toggleLiveSetDone(liEx.id, st.id);
    if (becomingDone) {
      setLastLogged(liEx.id);
      s.setRest(Date.now() + clampRestSec(liEx.restSec ?? TIMINGS.restDefaultSec) * 1000);
    }
  };

  const flashThenClear = (msg: string) => {
    setSavedFlash(msg);
    setTimeout(() => setSavedFlash(null), 2000);
  };

  const doSaveRoutine = () => {
    s.saveAsRoutine(routineName);
    setSaveOpen(false);
    setMenuOpen(false);
    setRoutineName("");
    flashThenClear("Routine saved — find it on the Start screen.");
  };

  // A session started from one of your routines can save its in-session changes —
  // added / swapped / removed exercises and set counts — straight back to that
  // routine (built-ins aren't user routines, so they only offer "Save as new").
  const sourceRoutine = a.routineId ? s.data.routines.find((r) => r.id === a.routineId) : undefined;
  const doUpdateRoutine = () => {
    if (!sourceRoutine || a.exercises.length === 0) return;
    s.upsertRoutine({
      id: sourceRoutine.id,
      name: sourceRoutine.name,
      focus: sourceRoutine.focus,
      exercises: a.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        sets: Math.max(1, ex.sets.length),
        repLow: ex.sets[0]?.targetRepLow ?? undefined,
        repHigh: ex.sets[0]?.targetReps ?? undefined,
        restSec: clampRestSec(ex.restSec ?? TIMINGS.restDefaultSec),
      })),
    });
    setMenuOpen(false);
    flashThenClear(`"${sourceRoutine.name}" updated with your changes.`);
  };

  const existingIds = a.exercises.map((e) => e.exerciseId);

  const metList = objectives.map((o) =>
    isMet(o, a.exercises.filter((ex) => ex.exerciseId === o.exerciseId)
      .flatMap((ex) => ex.sets.filter((st) => st.done).map((st) => logged(st, sys)))
      .map((x) => ({ kg: x.weightKg, reps: x.reps }))),
  );
  const metCount = metList.filter(Boolean).length;

  // "Next": the first open set from the exercise just logged, wrapping round.
  const from = Math.max(0, a.exercises.findIndex((ex) => ex.id === lastLogged));
  const nextEx = [...a.exercises.slice(from), ...a.exercises.slice(0, from)].find((ex) => ex.sets.some((st) => !st.done));
  const nextLabel = nextEx
    ? `${EXERCISE_BY_ID[nextEx.exerciseId]?.name ?? nextEx.exerciseId}, set\u00a0${nextEx.sets.findIndex((st) => !st.done) + 1}`
    : "All sets done";

  const finish = (
    <PrimaryButton onClick={() => s.finishSession()} disabled={!canFinish}>
      {canFinish ? "Finish workout" : "Complete a set to finish"}
    </PrimaryButton>
  );

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.activeSession, background: C.ground, color: C.ink, display: "flex", flexDirection: "column", animation: "sheetUp .28s cubic-bezier(.2,.8,.2,1)" }}>
      <style>{CELL_CSS}</style>

      {/* ── Pinned header: minimize · menu, sets · clock ── */}
      <div style={{ flexShrink: 0, position: "relative", zIndex: 1, padding: "max(54px, calc(env(safe-area-inset-top) + 8px)) 24px 8px", boxShadow: scrolled ? `0 1px 0 ${C.hair}` : "none" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button type="button" className="pk-press" onClick={() => s.set({ activeOpen: false })} aria-label="Minimize" style={{ ...iconBtn, background: C.fill }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <div style={{ position: "relative" }}>
            <button type="button" className="pk-press" onClick={() => { setMenuOpen((v) => !v); setConfirmDiscard(false); }} aria-label="Workout menu" aria-expanded={menuOpen} style={iconBtn}>⋯</button>
            {menuOpen && (
              <Popover onClose={() => setMenuOpen(false)}>
                {sourceRoutine && (
                  <MenuItem label={`Update "${sourceRoutine.name}"`} disabled={a.exercises.length === 0} onClick={doUpdateRoutine} />
                )}
                <MenuItem label={sourceRoutine ? "Save as new routine" : "Save as routine"} disabled={a.exercises.length === 0} onClick={() => { setRoutineName(a.title); setSaveOpen(true); setMenuOpen(false); }} />
                {confirmDiscard ? (
                  <MenuItem label="Tap again to discard" danger onClick={() => { setMenuOpen(false); s.discardSession(); }} />
                ) : (
                  <MenuItem label="Discard workout" danger onClick={() => setConfirmDiscard(true)} />
                )}
              </Popover>
            )}
          </div>
        </div>

        <div style={{ ...nums, display: "flex", justifyContent: "space-between", gap: 12, marginTop: 12, fontSize: 13, color: C.inkDust }}>
          <span>
            {stats.total > 0 && `${stats.done} of ${stats.total} sets`}
            {stats.volume > 0 && ` · ${Math.round(stats.volume).toLocaleString()} ${weightUnit(sys)}`}
          </span>
          <span aria-label="Elapsed time">{fmtClock(elapsed)}</span>
        </div>
        {savedFlash && <div role="status" style={{ ...proseStyle, color: C.ink, marginTop: 6 }}>{savedFlash}</div>}
      </div>

      {/* ── Body: title, objective bar, then plain exercise blocks ── */}
      <div data-scroll onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)} style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "0 24px 32px" }}>
        <input
          value={a.title}
          onChange={(e) => s.setActiveTitle(e.target.value)}
          placeholder="Workout"
          aria-label="Workout title"
          style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: C.ink, fontSize: 28, lineHeight: "34px", fontWeight: 650, letterSpacing: "-0.01em", padding: 0 }}
        />
        {objectives.length > 0 && (
          <>
            <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
              {objectives.map((o, i) => <div key={o.exerciseId} style={{ flex: 1, height: 4, borderRadius: 2, background: metList[i] ? C.ink : "rgba(238,235,229,0.12)" }} />)}
            </div>
            <div style={{ ...labelStyle, ...nums, marginTop: 8 }}>{metCount} of {objectives.length} objective{objectives.length === 1 ? "" : "s"} met</div>
          </>
        )}

        {a.exercises.length === 0 && <p style={{ ...proseStyle, margin: "20px 0 0" }}>Add your first exercise to start tracking sets.</p>}

        {a.exercises.map((ex, i) => {
          const oi = a.exercises.findIndex((x) => x.exerciseId === ex.exerciseId) === i
            ? objectives.findIndex((o) => o.exerciseId === ex.exerciseId)
            : -1;
          return (
            <ExerciseBlock
              key={ex.id}
              liEx={ex}
              first={i === 0}
              objective={objectives[oi]}
              met={!!metList[oi]}
              sys={sys}
              sessions={s.data.sessions}
              bodyweightKg={bwKg}
              existingExerciseIds={existingIds}
              onSwap={() => setPicker({ mode: "swap", liExId: ex.id, exerciseId: ex.exerciseId })}
              onRemove={() => s.removeLiveExercise(ex.id)}
              onAddSet={() => s.addLiveSet(ex.id)}
              onRemoveSet={(setId) => s.removeLiveSet(ex.id, setId)}
              onSetField={(setId, field, v) => s.setLiveSetField(ex.id, setId, field, v)}
              onRest={(sec) => s.setLiveExerciseRest(ex.id, sec)}
              onToggleDone={(st) => onToggleDone(ex, st)}
            />
          );
        })}

        <GhostButton onClick={() => setPicker({ mode: "add" })} style={{ marginTop: a.exercises.length ? 32 : 16 }}>Add exercise</GhostButton>

        {/* while resting the pinned bar is the rest bar, so Finish sits here */}
        {restEndsAt != null && <div style={{ marginTop: 32 }}>{finish}</div>}
      </div>

      {/* ── Pinned bar: rest timer while resting, else Finish ── */}
      {restEndsAt != null ? (
        <div style={{ flexShrink: 0, background: C.raised, boxShadow: "0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)", padding: "14px 24px max(30px, env(safe-area-inset-bottom))", display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ minWidth: 62 }}>
            <div style={labelStyle}>{restOver ? "Rest over" : "Rest"}</div>
            <div style={{ ...heroNum(36), marginTop: 4 }}>{fmtClock(restRemaining)}</div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={labelStyle}>Next</div>
            <div style={{ fontSize: 13, lineHeight: "18px", marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{nextLabel}</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <GhostButton onClick={() => s.setRest((restOver ? Date.now() : restEndsAt) + 30000)}>+30 s</GhostButton>
            <GhostButton onClick={() => s.setRest(null)}>{restOver ? "Dismiss" : "Skip"}</GhostButton>
          </div>
        </div>
      ) : (
        <div style={{ flexShrink: 0, padding: "12px 24px max(30px, env(safe-area-inset-bottom))" }}>{finish}</div>
      )}

      {/* ── Save-as-routine modal ── */}
      {saveOpen && (
        <div onClick={() => setSaveOpen(false)} style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.modal, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, animation: "fadeIn .2s ease" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 320, background: C.raised, borderRadius: radius.xxl, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Save as routine</div>
            <p style={{ ...proseStyle, margin: "4px 0 14px" }}>Reuse this exercise lineup as a template next time.</p>
            <input autoFocus value={routineName} placeholder="Routine name" aria-label="Routine name" onChange={(e) => setRoutineName(e.target.value)} style={{ ...inputStyle, marginBottom: 14 }} />
            <div style={{ display: "flex", gap: 8 }}>
              <GhostButton onClick={() => setSaveOpen(false)} style={{ flex: 1, height: 40 }}>Cancel</GhostButton>
              <PrimaryButton inline onClick={doSaveRoutine} style={{ flex: 1 }}>Save</PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {/* ── Exercise picker (add + swap) ── */}
      <ExercisePickerModal
        open={picker != null}
        mode={picker?.mode ?? "add"}
        swapForExerciseId={picker?.mode === "swap" ? picker.exerciseId : undefined}
        existingExerciseIds={existingIds}
        onClose={() => setPicker(null)}
        onAdd={(ids) => s.addLiveExercises(ids)}
        onSwap={(id) => { if (picker?.mode === "swap") s.replaceLiveExercise(picker.liExId, id); }}
      />
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────────
// Set · Previous · kg · Reps · RPE · ✓ (fits the 342px between the side paddings).
const grid: CSSProperties = { display: "grid", gridTemplateColumns: "24px 1fr 56px 52px 48px 32px", alignItems: "center" };
const CELL_W = { weight: 48, reps: 44, rpe: 40 } as const;
const FIELD_LABEL = { weight: "Weight", reps: "Reps", rpe: "RPE" } as const;
// Focus and placeholder colours can't be set inline.
const CELL_CSS = `.pk-cell:focus{border-color:${C.accent}!important}.pk-cell::placeholder{color:${C.inkWorn}}.pk-cell[data-state=done]::placeholder{color:${C.inkDust}}`;
const iconBtn: CSSProperties = { width: 32, height: 32, padding: 0, border: "none", borderRadius: radius.md, background: "none", color: C.inkDust, fontSize: 18, lineHeight: 1, cursor: "default", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
const menuRow: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 40, padding: "0 12px", border: "none", borderRadius: radius.md, background: "none", fontSize: 13, textAlign: "left", cursor: "default" };

/** Floating menu under (or, near the bottom, over) its ⋯ button; any outside tap closes it. */
function Popover({ onClose, up, children }: { onClose: () => void; up?: boolean; children: ReactNode }) {
  return (
    <>
      <button type="button" className="pk-press" tabIndex={-1} aria-label="Close menu" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1, border: "none", background: "transparent", cursor: "default" }} />
      <div style={{ position: "absolute", right: 0, ...(up ? { bottom: 36 } : { top: 36 }), zIndex: 2, width: 248, padding: 6, background: C.overlay, borderRadius: radius.lg, boxShadow: "0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)" }}>
        {children}
      </div>
    </>
  );
}

function MenuItem({ label, onClick, danger, disabled, checked }: { label: string; onClick: () => void; danger?: boolean; disabled?: boolean; checked?: boolean }) {
  return (
    <button type="button" className="pk-press" onClick={onClick} disabled={disabled} aria-pressed={checked}
      style={{ ...menuRow, color: disabled ? C.inkWorn : danger ? C.error : C.ink }}>
      <span>{label}</span>
      {checked && <span aria-hidden>✓</span>}
    </button>
  );
}

function ExerciseBlock({
  liEx, first, objective, met, sys, sessions, bodyweightKg, existingExerciseIds, onSwap, onRemove, onAddSet, onRemoveSet, onSetField, onRest, onToggleDone,
}: {
  liEx: LiveExercise;
  first: boolean;
  objective?: Objective;
  met: boolean;
  sys: UnitSystem;
  sessions: Session[];
  bodyweightKg: number | null;
  existingExerciseIds: string[];
  onSwap: () => void;
  onRemove: () => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  onSetField: (setId: string, field: "weight" | "reps" | "rpe", v: string) => void;
  onRest: (restSec: number) => void;
  onToggleDone: (st: LiveSet) => void;
}) {
  const [menu, setMenu] = useState<"down" | "up" | null>(null);
  const peak = usePeak();
  const [feedback, setFeedback] = useState<"too_easy" | "too_hard" | null>(null);
  const [dismissedPlateau, setDismissedPlateau] = useState(false);

  const ex = EXERCISE_BY_ID[liEx.exerciseId];
  const prev = useMemo(() => lastPerformance(liEx.exerciseId, sessions), [liEx.exerciseId, sessions]);
  const referenceSets = useMemo(() => {
    const done = liEx.sets.filter((st) => st.done && repsValidOf(st));
    const pool = done.length > 0 ? done : liEx.sets.filter((st) => !st.done && (repsValidOf(st) || numOf(st.weight) > 0));
    return pool.map((st) => logged(st, sys));
  }, [liEx.sets, sys]);
  const doneSetsForPlateau = useMemo(
    () => liEx.sets.filter((st) => st.done && repsValidOf(st)).map((st) => logged(st, sys)),
    [liEx.sets, sys],
  );
  const plateauCoach = useMemo(
    () =>
      ex && !dismissedPlateau
        ? buildPlateauCoachSuggestion(
            liEx.exerciseId,
            sessions,
            sys,
            bodyweightKg,
            doneSetsForPlateau.length > 0 ? doneSetsForPlateau : undefined,
            liEx.sets[0]?.targetReps,
          )
        : null,
    [ex, dismissedPlateau, liEx.exerciseId, liEx.sets, sessions, sys, bodyweightKg, doneSetsForPlateau],
  );
  const feedbackCoach = useMemo(
    () =>
      feedback && ex
        ? buildFeedbackCoachSuggestion(
            feedback,
            liEx.exerciseId,
            sessions,
            sys,
            bodyweightKg,
            referenceSets.length > 0 ? referenceSets : undefined,
            liEx.sets[0]?.targetReps,
            existingExerciseIds,
          )
        : null,
    [feedback, ex, liEx.exerciseId, liEx.sets, sessions, sys, bodyweightKg, referenceSets, existingExerciseIds],
  );
  const activeCoach: CoachSuggestion | null = feedbackCoach ?? plateauCoach;
  const hasPendingSets = liEx.sets.some((st) => !st.done);

  const dismissCoach = () => {
    if (feedback) setFeedback(null);
    else setDismissedPlateau(true);
  };

  const acceptAdjust = () => {
    if (!activeCoach || !ex || !hasPendingSets) return;
    const { weight, reps } = adjustToDraftStrings(activeCoach.adjust, ex, sys);
    peak.applyCoachToPendingSets(liEx.id, weight, reps);
    if (feedback) setFeedback(null);
    else setDismissedPlateau(true);
  };

  const acceptSwap = () => {
    if (!activeCoach?.swap || !ex) return;
    const { weight, reps } = adjustToDraftStrings(activeCoach.adjust, ex, sys);
    peak.swapLiveExerciseKeepDone(liEx.id, activeCoach.swap.exerciseId, weight, reps);
    setFeedback(null);
    setDismissedPlateau(true);
  };

  useEffect(() => {
    setFeedback(null);
    setDismissedPlateau(false);
  }, [liEx.id, liEx.exerciseId]);
  const wUnit = weightUnit(sys);
  const isBw = ex?.isBodyweight ?? false;
  const perArm = ex ? isPerArm(ex) : false;
  const name = ex?.name ?? liEx.exerciseId;
  const restSec = clampRestSec(liEx.restSec ?? TIMINGS.restDefaultSec);
  const firstOpenIdx = liEx.sets.findIndex((st) => !st.done);
  const lastOpen = [...liEx.sets].reverse().find((st) => !st.done);

  // For a bodyweight lift the weight cell is OPTIONAL added load (a belt/vest); a prior
  // "weight" is that added load, shown with a leading "+". Otherwise it's the lifted load.
  const prevSummary = prev
    ? prev.sets
        .map((p) =>
          p.wKg != null && p.wKg > 0
            ? `${isBw ? "+" : ""}${kgToDisplay(p.wKg, sys, 1)}×${p.reps}`
            : `${p.reps}`,
        )
        .join(", ")
    : null;
  const lastLabel = prevSummary
    ? `Last · ${prevSummary}${isBw ? "" : ` ${wUnit}${perArm ? "/arm" : ""}`}`
    : ex
      ? (isBw ? "Bodyweight" : categoryOf(ex))
      : "";

  const previousAt = (idx: number): string => {
    const p = prev?.sets[idx];
    if (!p) return "–";
    const w = p.wKg != null && p.wKg > 0 ? kgToDisplay(p.wKg, sys, 1) : null;
    if (isBw) return `BW${w != null ? `+${w}` : ""} × ${p.reps}`;
    return w != null ? `${w} × ${p.reps}` : `${p.reps} reps`;
  };

  // Records: a loaded set must beat the best estimated 1RM, an unloaded one the most reps.
  // No history of that kind, no star.
  const best = useMemo(() => {
    let e1rm: number | null = null;
    let reps: number | null = null;
    for (const sess of sessions) {
      for (const entry of sess.entries) {
        if (entry.exerciseId !== liEx.exerciseId) continue;
        for (const st of entry.sets) {
          if (st.weight?.value) e1rm = Math.max(e1rm ?? 0, est1RM(st.weight.value, st.reps));
          else reps = Math.max(reps ?? 0, st.reps);
        }
      }
    }
    return { e1rm, reps };
  }, [liEx.exerciseId, sessions]);
  const isRecord = (st: LiveSet): boolean => {
    const x = logged(st, sys);
    if (x.weightKg == null) return best.reps != null && x.reps > best.reps;
    return best.e1rm != null && est1RM(x.weightKg, x.reps) > best.e1rm + 0.05;
  };

  // Ghost hint per row: prior set at that index (fallback to last prior set), else target.
  // Bodyweight rows hint the optional added load ("+0" when none was used last time).
  const hintFor = (idx: number, st: LiveSet): { w: string; reps: string } => {
    if (activeCoach && ex && idx === firstOpenIdx) {
      const ph = suggestionPlaceholders(activeCoach.adjust, ex, sys);
      return { w: ph.weight, reps: ph.reps };
    }
    const p = prev?.sets[idx] ?? prev?.sets[prev.sets.length - 1];
    const hasW = p?.wKg != null && p.wKg > 0;
    const w = isBw
      ? hasW ? `+${kgToDisplay(p!.wKg!, sys, 1)}` : "+0"
      : hasW ? String(kgToDisplay(p!.wKg!, sys, 1)) : "—";
    const reps = p?.reps != null ? String(p.reps) : st.targetReps != null ? String(st.targetReps) : "0";
    return { w, reps };
  };

  const choose = (action: () => void) => () => { setMenu(null); action(); };
  const stepper: CSSProperties = { ...iconBtn, background: C.fill, color: C.ink };

  return (
    <div style={{ marginTop: 32 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 15, lineHeight: "20px", fontWeight: 600 }}>{name}</span>
        {perArm && <PerArmBadge />}
        <div style={{ position: "relative", marginLeft: "auto" }}>
          <button type="button" className="pk-press" aria-label={`${name} menu`} aria-expanded={menu != null} style={{ ...iconBtn, marginRight: -8 }}
            onClick={(e) => {
              const room = e.currentTarget.closest("[data-scroll]")!.getBoundingClientRect().bottom - e.currentTarget.getBoundingClientRect().bottom;
              setMenu(menu ? null : room < 300 ? "up" : "down");
            }}>⋯</button>
          {menu && (
            <Popover up={menu === "up"} onClose={() => setMenu(null)}>
              <MenuItem label="Swap exercise" onClick={choose(onSwap)} />
              <MenuItem label="Too easy" checked={feedback === "too_easy"} onClick={choose(() => setFeedback("too_easy"))} />
              <MenuItem label="Too hard" checked={feedback === "too_hard"} onClick={choose(() => setFeedback("too_hard"))} />
              <div style={{ ...menuRow, gap: 4, paddingRight: 4 }}>
                <span style={{ flex: 1, whiteSpace: "nowrap" }}>Rest between sets</span>
                <button type="button" className="pk-press" aria-label="Shorter rest" onClick={() => onRest(restSec - 15)} style={stepper}>−</button>
                <span style={{ ...nums, width: 34, textAlign: "center" }}>{fmtClock(restSec)}</span>
                <button type="button" className="pk-press" aria-label="Longer rest" onClick={() => onRest(restSec + 15)} style={stepper}>+</button>
              </div>
              <MenuItem label="Remove last set" disabled={!lastOpen} onClick={choose(() => lastOpen && onRemoveSet(lastOpen.id))} />
              <MenuItem label="Remove exercise" danger onClick={choose(onRemove)} />
            </Popover>
          )}
        </div>
      </div>

      {objective ? (
        <div style={{ ...nums, display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: met ? C.ink : C.inkDust }}>
          <Check on={met} size={16} />{objectiveText(objective, sys)}
        </div>
      ) : (
        <div style={{ ...labelStyle, ...nums }}>{lastLabel}</div>
      )}

      {activeCoach && (
        <div style={{ marginTop: 16 }}>
          <div style={labelStyle}>Coach</div>
          <div style={{ fontSize: 15, lineHeight: "22px", maxWidth: "34ch", marginTop: 4 }}>
            <div style={{ fontWeight: 600 }}>{activeCoach.title}</div>
            <div>{activeCoach.body}</div>
            {activeCoach.swap && <div>Or swap the remaining sets to {activeCoach.swap.exerciseName}: same muscles, usually less demanding.</div>}
          </div>
          {!hasPendingSets && <div style={{ ...labelStyle, marginTop: 4 }}>All sets are done, so logged work won't change.</div>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            {hasPendingSets && <GhostButton onClick={acceptAdjust}>Accept</GhostButton>}
            <GhostButton onClick={dismissCoach}>Dismiss</GhostButton>
            {activeCoach.swap && <GhostButton onClick={acceptSwap}>Swap to {activeCoach.swap.exerciseName}</GhostButton>}
          </div>
        </div>
      )}

      {/* column header — a bodyweight lift loads the body itself, so its weight cell is added load */}
      <div style={{ ...grid, ...labelStyle, marginTop: 10, minHeight: 20 }}>
        <span>Set</span>
        <span>Previous</span>
        <span style={{ width: CELL_W.weight, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap" }}>
          {isBw && "+ "}{first ? <UnitToggle kind="weight" /> : wUnit}
        </span>
        <span style={{ width: CELL_W.reps, textAlign: "center" }}>Reps</span>
        <span style={{ width: CELL_W.rpe, textAlign: "center" }}>RPE</span>
        <span />
      </div>

      {liEx.sets.map((st, i) => {
        const state = st.done ? "done" : i === firstOpenIdx ? "current" : "later";
        const hint = hintFor(i, st);
        const repsOk = repsValidOf(withHints(st, hint));
        const cell = (field: "weight" | "reps" | "rpe", placeholder: string) => (
          <input
            className="pk-cell" data-state={state} type="number" inputMode={field === "reps" ? "numeric" : "decimal"} step={field === "reps" ? 1 : 0.5}
            aria-label={`${FIELD_LABEL[field]}, set ${i + 1}`} value={st[field]} placeholder={placeholder}
            onChange={(e) => onSetField(st.id, field, e.target.value)}
            style={{
              ...cellInput, width: CELL_W[field], height: 28, padding: 0, fontSize: 13, borderRadius: radius.sm,
              background: state === "current" ? C.raised : "transparent",
              borderColor: state === "done" ? "transparent" : C.hair,
              color: state === "current" || (state === "done" && field === "reps") ? C.ink : state === "done" ? C.inkDust : C.inkWorn,
            }}
          />
        );
        return (
          <div key={st.id} style={{ ...grid, ...nums, position: "relative", minHeight: 40, fontSize: 13 }}>
            {state === "current" && <span style={{ position: "absolute", left: -12, top: 10, bottom: 10, width: 2, borderRadius: 1, background: C.accent }} />}
            <span style={{ color: state === "current" ? C.ink : C.inkWorn }}>{i + 1}</span>
            <span style={{ color: C.inkWorn, whiteSpace: "nowrap" }}>{previousAt(i)}</span>
            <span>{cell("weight", st.done ? (isBw ? "BW" : "–") : hint.w)}</span>
            <span style={{ position: "relative", width: CELL_W.reps }}>
              {cell("reps", hint.reps)}
              {st.done && isRecord(st) && <span role="img" aria-label="Record" style={{ position: "absolute", left: "100%", marginLeft: -9, top: "50%", transform: "translateY(-50%)", fontSize: 11, color: C.accent, pointerEvents: "none" }}>★</span>}
            </span>
            <span>{cell("rpe", "–")}</span>
            <button
              type="button" className="pk-press" onClick={(e) => {
                if (st.done) return onToggleDone(st);
                const full = withHints(st, hint);
                if (!repsValidOf(full)) return e.currentTarget.parentElement?.querySelector<HTMLInputElement>('[aria-label^="Reps"]')?.focus();
                if (full.weight !== st.weight) onSetField(st.id, "weight", full.weight);
                if (full.reps !== st.reps) onSetField(st.id, "reps", full.reps);
                onToggleDone(full);
              }}
              aria-label={st.done ? `Mark set ${i + 1} not done` : `Mark set ${i + 1} done`} aria-pressed={st.done}
              title={!repsOk && !st.done ? "Enter reps to complete this set" : undefined}
              style={{ width: 32, height: 40, padding: 0, border: "none", background: "none", cursor: "default", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <span style={{
                width: 28, height: 28, borderRadius: radius.sm, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13,
                border: `1px solid ${state === "current" ? C.hair : "transparent"}`,
                background: state === "current" ? C.raised : "transparent",
                color: st.done ? C.ink : repsOk ? C.inkDust : C.inkWorn,
              }}>✓</span>
            </button>
          </div>
        );
      })}

      <GhostButton onClick={onAddSet} style={{ marginTop: 8 }}>Add set</GhostButton>
    </div>
  );
}
