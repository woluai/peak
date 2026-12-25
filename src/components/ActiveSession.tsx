// Peak — the live workout: a full screen while you train, or a bar above the tabs when it's minimized.
// It keeps running either way, and through a reload.

import { useEffect, useMemo, useState } from "react";
import { usePeak, type ActiveSession as Session, type LiveExercise, type LiveSet } from "../store";
import { C, radius } from "../theme";
import { GhostButton, PrimaryButton, TitleInput, heroNum, labelStyle, nums } from "./ui";
import { Menu, MenuItem } from "./Menu";
import { Icon } from "./Icon";
import { ExerciseList } from "./workout/ExerciseList";
import { EffortTimer, LEAD_MS } from "./workout/EffortTimer";
import { SaveWorkout } from "./workout/SaveWorkout";
import { readySound, useAwake, useNow, useRingAt } from "./workout/live";
import { count, figKg, joinFig } from "./feed/format";
import { findRoutine, isMet, objectivesFor } from "../engine/game";
import { afterSet, doneSets, hintsFor, lastTime, markName, secOf, setMarks, tally, withHint } from "../engine/workoutDraft";
import { EXERCISE_BY_ID } from "../data/exercises";
import { logKindOf } from "../data/exerciseCatalog";
import { fmtClock } from "../units";
import { Z_INDEX } from "../constants/ui";

const OVER_MS = 5000;       // how long "Rest over" stays
const WARMUP_REST = 60;     // at most, between warm-up sets
const MORE_REST = 30;

const secondsTo = (at: number, now: number) => Math.max(0, Math.ceil((at - now) / 1000));
const secondsSince = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));

/** What to do next, from the set ticked last: "Bench Press, set 3". */
function nextUp(a: Session): string {
  const from = a.exercises.find((e) => e.id === a.last?.exId) ?? a.exercises[0];
  if (!from) return "Add an exercise";
  const { next } = afterSet(a.exercises, from.id);
  if (!next) return "All sets done";
  const mark = setMarks(next.sets)[next.sets.findIndex((st) => !st.done)];
  return `${EXERCISE_BY_ID[next.exerciseId]?.name ?? next.exerciseId}, ${markName(mark).replace(" ", "\u00a0")}`;
}

export function ActiveSession() {
  const s = usePeak();
  const a = s.activeSession;
  const { restSound, keepAwake } = s.data.settings;
  const ends = a?.restEndsAt ?? null;
  useRingAt(ends, restSound); // here, so it rings while the workout is minimized too
  useAwake(!!a && s.activeOpen && keepAwake);
  useEffect(() => {
    if (ends == null) return;
    const id = setTimeout(() => s.editActive((x) => (x.restEndsAt === ends ? { ...x, restEndsAt: null } : x)), Math.max(0, ends + OVER_MS - Date.now()));
    return () => clearTimeout(id);
  }, [ends]);
  return a && s.activeOpen ? <Live key={a.startedAt} a={a} /> : null;
}

function Live({ a }: { a: Session }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const [scrolled, setScrolled] = useState(false);
  const [saving, setSaving] = useState(false);
  const { done, all, volumeKg } = tally(a.exercises, sys, data.biometric?.build.bodyweightKg ?? null, true);
  const resting = a.restEndsAt != null;

  const objectives = useMemo(() => {
    const routine = findRoutine(a.routineId, data.routines);
    return routine ? objectivesFor(routine, data.sessions, sys) : [];
  }, [a.routineId, data.routines, data.sessions, sys]);
  const goals = objectives.map((objective) => ({ objective, met: isMet(objective, doneSets(a.exercises, objective.exerciseId, sys)) }));
  const met = goals.filter((g) => g.met).length;

  const rest = (sec: number) => ({ restSec: sec, restEndsAt: sec > 0 ? Date.now() + sec * 1000 : null });
  /** Ticked: rest starts, unless this set runs straight into the next one. */
  const tick = (e: LiveExercise, st: LiveSet) => {
    readySound();
    s.editActive((x) => {
      const exercises = x.exercises.map((y) => (y.id === e.id ? { ...y, sets: y.sets.map((z) => (z.id === st.id ? st : z)) } : y));
      if (!st.done) return { ...x, exercises, timing: null };
      const sec = !afterSet(exercises, e.id).rest ? 0 : st.kind === "warmup" ? Math.min(WARMUP_REST, e.restSec) : e.restSec;
      return { ...x, exercises, timing: null, last: { exId: e.id, at: Date.now() }, ...rest(sec) };
    });
  };
  const time = (e: LiveExercise, st: LiveSet) => {
    readySound();
    s.editActive((x) => ({ ...x, restEndsAt: null, timing: { exId: e.id, setId: st.id, from: Date.now() + LEAD_MS, target: secOf(st.time) } }));
  };
  const stopped = (sec: number) => {
    const e = a.exercises.find((x) => x.id === a.timing!.exId);
    const at = e?.sets.findIndex((x) => x.id === a.timing!.setId) ?? -1;
    if (!e || at < 0 || sec < 1) return s.editActive((x) => ({ ...x, timing: null }));
    const st = { ...e.sets[at], time: fmtClock(sec) };
    // A run still needs its distance, so it's left open to type in.
    if (logKindOf(EXERCISE_BY_ID[e.exerciseId]) === "cardio") tick(e, st);
    else tick(e, { ...withHint(st, hintsFor(e, lastTime(e.exerciseId, data.sessions), sys)[at]), done: true });
  };

  const finish = <PrimaryButton onClick={() => setSaving(true)} disabled={done === 0}>{done ? "Finish workout" : "Tick a set to finish"}</PrimaryButton>;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.activeSession, background: C.ground, color: C.ink, display: "flex", flexDirection: "column", animation: "sheetUp .28s cubic-bezier(.2,.8,.2,1)" }}>
      <div style={{ flexShrink: 0, position: "relative", zIndex: 1, padding: "max(54px, calc(env(safe-area-inset-top) + 8px)) 24px 8px", boxShadow: scrolled ? `0 1px 0 ${C.hair}` : "none" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button type="button" className="pk-press" onClick={() => s.set({ activeOpen: false })} aria-label="Minimize" style={{ display: "grid", placeItems: "center", width: 32, height: 32, padding: 0, border: "none", borderRadius: radius.md, background: C.fill, color: C.inkDust, cursor: "pointer" }}>
            <Icon name="down" size={18} />
          </button>
          <span style={{ marginRight: -8 }}>
            <Menu label="Workout options" width={248}>
              <MenuItem onClick={() => { readySound(); s.editActive((x) => ({ ...x, ...rest(data.settings.restSec) })); }}>Start a rest</MenuItem>
              <MenuItem checked={data.settings.restSound} onClick={() => { readySound(); s.setSettings({ restSound: !data.settings.restSound }); }}>Sound when rest is over</MenuItem>
              <MenuItem checked={data.settings.keepAwake} onClick={() => s.setSettings({ keepAwake: !data.settings.keepAwake })}>Keep the screen on</MenuItem>
              <MenuItem danger onClick={s.discardSession}>Discard workout</MenuItem>
            </Menu>
          </span>
        </div>
        <div style={{ ...nums, display: "flex", justifyContent: "space-between", gap: 12, marginTop: 12, fontSize: 15, color: C.inkDust }}>
          <span>{[all > 0 && `${done} of ${count(all, "set")}`, volumeKg > 0 && joinFig(figKg(volumeKg, sys))].filter(Boolean).join(" · ")}</span>
          <Elapsed since={a.startedAt} />
        </div>
      </div>

      <div onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)} style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "0 24px 32px" }}>
        <TitleInput value={a.title} onChange={(title) => s.editActive((x) => ({ ...x, title }))} placeholder="Workout" label="Workout title" />
        {goals.length > 0 && (
          <>
            <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
              {goals.map((g) => <div key={g.objective.exerciseId} style={{ flex: 1, height: 4, borderRadius: 2, background: g.met ? C.ink : C.hair }} />)}
            </div>
            <div style={{ ...labelStyle, ...nums, marginTop: 8 }}>{met} of {goals.length} objective{goals.length === 1 ? "" : "s"} met</div>
          </>
        )}
        <ExerciseList mode="live" list={a.exercises} edit={(fn) => s.editActive((x) => ({ ...x, exercises: fn(x.exercises) }))} goals={goals} onTick={tick} onTime={time} undoBottom={resting ? 118 : 104} />
        {/* While resting the pinned bar is the rest bar, so Finish sits here. */}
        {resting && <div style={{ marginTop: 32 }}>{finish}</div>}
      </div>

      {resting
        ? <RestBar ends={a.restEndsAt!} total={a.restSec ?? data.settings.restSec} next={nextUp(a)} onChange={(restEndsAt, restSec) => s.editActive((x) => ({ ...x, restEndsAt, restSec: restSec ?? x.restSec }))} />
        : <div style={{ flexShrink: 0, padding: "12px 24px max(30px, env(safe-area-inset-bottom))" }}>{finish}</div>}

      {a.timing && <EffortTimer a={a} onStop={stopped} />}
      {saving && <SaveWorkout a={a} onBack={() => setSaving(false)} />}
    </div>
  );
}

// The clocks tick on their own, so a second passing doesn't redraw every set.
function Elapsed({ since }: { since: string }) {
  const now = useNow();
  return <span role="timer" aria-label="Elapsed time">{fmtClock(secondsSince(since, now))}</span>;
}

/** The bar is the timer: its fill runs out toward the left, so it reads from the floor. */
function RestBar({ ends, total, next, onChange }: { ends: number; total: number; next: string; onChange: (ends: number | null, total?: number) => void }) {
  const now = useNow(true, 250);
  const left = Math.min(total, secondsTo(ends, now));
  const more = () => { const to = Math.max(Date.now(), ends) + MORE_REST * 1000; onChange(to, Math.max(total, secondsTo(to, Date.now()))); };
  const label = { ...labelStyle, color: C.inkDust };
  return (
    <div style={{ position: "relative", flexShrink: 0, background: C.raised, boxShadow: "0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)" }}>
      <div aria-hidden style={{ position: "absolute", inset: 0, background: C.fill, transformOrigin: "left", transform: `scaleX(${total > 0 ? left / total : 0})`, transition: "transform 260ms cubic-bezier(0.23, 1, 0.32, 1)" }} />
      <div style={{ position: "relative", padding: "14px 24px max(30px, env(safe-area-inset-bottom))", display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ minWidth: 70 }}>
          <div style={label}>{left ? "Rest" : "Rest over"}</div>
          <div role="timer" style={{ ...heroNum(36), marginTop: 4 }}>{fmtClock(left)}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={label}>Next</div>
          <div style={{ fontSize: 15, lineHeight: "20px", marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{next}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <GhostButton onClick={more}>+30 s</GhostButton>
          <GhostButton onClick={() => onChange(null)}>{left ? "Skip" : "Close"}</GhostButton>
        </div>
      </div>
    </div>
  );
}

/** Above the tabs while a workout runs behind them. */
export function MiniSessionBar() {
  const s = usePeak();
  const a = s.activeSession;
  const show = !!a && !s.activeOpen;
  const now = useNow(show, 500);
  if (!show) return null;
  const { done } = tally(a.exercises, s.data.unitSystem, null, true);
  const left = a.restEndsAt != null ? secondsTo(a.restEndsAt, now) : null;
  return <MiniBar title={a.title || "Workout in progress"} onClick={() => s.set({ activeOpen: true })}
    line={`${left == null ? fmtClock(secondsSince(a.startedAt, now)) : left ? `Rest ${fmtClock(left)}` : "Rest over"} · ${done} set${done === 1 ? "" : "s"} done`} />;
}

export function MiniBar({ title, line, action = "Resume", onClick }: { title: string; line: string; action?: string; onClick: () => void }) {
  return (
    <button className="pk-press" onClick={onClick} style={{
      position: "absolute", left: 12, right: 12, bottom: "calc(env(safe-area-inset-bottom) + 84px)", zIndex: Z_INDEX.miniBar, display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
      borderRadius: radius.lg, border: "none", background: C.overlay, boxShadow: "0 12px 32px -12px rgba(0,0,0,0.7)", cursor: "pointer", textAlign: "left",
    }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: C.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
        <span style={{ ...nums, display: "block", fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{line}</span>
      </span>
      <span style={{ fontSize: 15, fontWeight: 600, color: C.ink, flexShrink: 0 }}>{action}</span>
    </button>
  );
}
