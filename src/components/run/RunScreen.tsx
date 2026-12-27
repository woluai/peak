// Peak — recording a run (DESIGN.md → Timed efforts and live runs): the map with you on it, then one number,
// two figures and Pause. It keeps going with the screen off, minimized, or closed and opened again.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePeak, type ActiveRun, type RunPlan } from "../../store";
import { C, radius } from "../../theme";
import { GhostButton, PrimaryButton, Sheet, heroNum, labelStyle, nums, proseStyle, unitStyle } from "../ui";
import { Choice, Menu, MenuItem } from "../Menu";
import { Icon, IconDisc } from "../Icon";
import { MiniBar } from "../ActiveSession";
import { figFar, figMin, figPace, joinFig, type Figure } from "../feed/format";
import { LEAD_MS } from "../workout/EffortTimer";
import { readySound, ring, useAwake, useNow } from "../workout/live";
import { paceNow, splitsOf } from "../../engine/run";
import { openPhoneSettings } from "../../gps";
import { KM_PER_MI, distanceUnit, fmtClock } from "../../units";
import { Z_INDEX } from "../../constants/ui";
import type { CardioActivity, UnitSystem } from "../../types";
import { StreetMap } from "./StreetMap";
import { SaveRun } from "./SaveRun";
import { useLive, type Live } from "./useLive";

const WEAK = 20;          // m: worse than this and the distance suffers
const LOST = 8;           // seconds without a reading
const SPLIT_FOR = 12;     // seconds a new split is shown

export const unitM = (sys: UnitSystem) => (sys === "imperial" ? KM_PER_MI * 1000 : 1000);

export function RunScreen() {
  const s = usePeak();
  return s.runOpen && s.recorder ? <Run key={s.activeRun?.startedAt ?? "ready"} /> : null;
}

function Run() {
  const s = usePeak();
  const { activeRun: run, recorder, data: { settings } } = s;
  const live = useLive(true);
  const [saving, setSaving] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [locked, setLocked] = useState(false);
  useAwake(settings.keepAwake && !live.paused);
  // The GPS warms up while you choose, and stops if you leave without starting.
  useEffect(() => {
    if (run) return;
    void recorder!.watch();
    return () => void recorder!.unwatch();
  }, [run, recorder]);

  const close = () => s.set({ runOpen: false, runPlan: null });
  const last = live.points[live.points.length - 1];
  const here = !live.paused && live.seen?.here ? live.seen.here : last ?? null;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.activeSession, background: C.ground, color: C.ink, display: "flex", flexDirection: "column", animation: "sheetUp .28s cubic-bezier(.2,.8,.2,1)" }}>
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        <StreetMap route={live.route} here={here} live streets={settings.streets} color={C.ink} label={run ? "Your run so far" : "Where you are"} />
        <div style={{ position: "absolute", top: "max(54px, calc(env(safe-area-inset-top) + 8px))", left: 24, right: 24, display: locked ? "none" : "flex", justifyContent: "space-between" }}>
          <button type="button" className="pk-press" onClick={close} aria-label={run ? "Minimize" : "Close"} style={overMap}><Icon name={run ? "down" : "close"} size={20} /></button>
          <Menu label="Run options" width={264} style={overMap}>
            <MenuItem checked={settings.autoPause} onClick={() => s.setSettings({ autoPause: !settings.autoPause })}>Pause when I stop</MenuItem>
            {recorder!.native && !run && <MenuItem checked={settings.runVoice} onClick={() => s.setSettings({ runVoice: !settings.runVoice })}>Say each {s.data.unitSystem === "imperial" ? "mile" : "kilometer"}</MenuItem>}
            <MenuItem checked={settings.keepAwake} onClick={() => s.setSettings({ keepAwake: !settings.keepAwake })}>Keep the screen on</MenuItem>
            {run && <MenuItem danger onClick={() => setDropping(true)}>Discard {run.activity}</MenuItem>}
          </Menu>
        </div>
        {locked && <div style={{ position: "absolute", inset: 0, zIndex: 2 }} />}
      </div>
      {run ? <Going run={run} live={live} locked={locked} setLocked={setLocked} onFinish={() => setSaving(true)} /> : <Ready live={live} plan={s.runPlan} />}
      {saving && run && <SaveRun run={run} live={live} onBack={() => setSaving(false)} />}
      {dropping && (
        <Sheet title={`Discard this ${run?.activity}?`} onClose={() => setDropping(false)}>
          <p style={{ ...proseStyle, ...nums, margin: 0 }}>{joinFig(figFar(live.m, s.data.unitSystem))}, {fmtClock(live.sec)}. This can't be undone.</p>
          <GhostButton onClick={s.discardRun} style={{ width: "100%", height: 52, marginTop: 20, color: C.error }}>Discard</GhostButton>
          <GhostButton onClick={() => setDropping(false)} style={{ width: "100%", height: 48, marginTop: 8, background: "none", color: C.inkDust }}>Keep going</GhostButton>
        </Sheet>
      )}
    </div>
  );
}
export const overMap = { display: "grid", placeItems: "center", width: 44, height: 44, padding: 0, border: "none", borderRadius: radius.lg, background: C.ground, color: C.ink, cursor: "pointer" } as const;
const panel = { ...nums, flexShrink: 0, padding: "20px 24px max(30px, env(safe-area-inset-bottom))" } as const;

// ── Before ───────────────────────────────────────────────────────────────────
const FAR = [1, 3, 5, 10, 15], LONG = [20, 30, 45, 60, 90];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

/** What a run aims for, in words: "5 km", "40 min". */
function goalText(g: Pick<RunPlan, "m" | "sec">, sys: UnitSystem): string | null {
  if (g.m) {
    const v = Math.round((g.m / unitM(sys)) * 10) / 10;
    return Math.abs(g.m - 21097.5) < 60 ? "Half marathon" : Math.abs(g.m - 42195) < 100 ? "Marathon" : `${v}\u00a0${distanceUnit(sys)}`;
  }
  return g.sec ? joinFig(figMin(g.sec / 60)) : null;
}

function Ready({ live, plan }: { live: Live; plan: RunPlan | null }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [activity, setActivity] = useState<CardioActivity>(plan?.activity ?? "run");
  const [goal, setGoal] = useState<Pick<RunPlan, "m" | "sec">>({ m: plan?.m, sec: plan?.sec });
  const [from, setFrom] = useState<number | null>(null); // when the clock starts, a few seconds ahead
  const now = useNow(from != null, 200);
  const lead = from == null ? 0 : Math.ceil((from - now) / 1000);
  const begun = useRef(false);
  const begin = () => {
    if (begun.current) return;
    begun.current = true;
    ring(s.data.settings.restSound);
    s.beginRun({ activity, title: plan?.title, ...goal });
  };
  useEffect(() => { if (from != null && lead <= 0) begin(); }, [from, lead]);

  const { access, here } = live.seen ?? { access: "ask", here: null };
  const aim = goalText(goal, sys), noun = cap(activity);
  const same = (g: typeof goal) => goal.m === g.m && goal.sec === g.sec;
  return (
    <div style={panel}>
      <h1 style={{ margin: 0, fontSize: 26, lineHeight: "32px", fontWeight: 600, letterSpacing: "-0.018em" }}>{plan?.title || `Record a ${activity}`}</h1>
      {access === "denied" || access === "rough" ? (
        <>
          <p role="alert" style={{ ...proseStyle, marginBottom: 20 }}>{access === "rough" ? "Precise Location is off" : s.recorder!.native ? "Location is off for Peak" : "Allow Location in your browser"}</p>
          {s.recorder!.native && <PrimaryButton onClick={() => void openPhoneSettings()}>Open settings</PrimaryButton>}
        </>
      ) : (
        <>
          <div role="status" style={{ fontSize: 15, lineHeight: "22px", color: C.inkDust, marginTop: 2 }}>
            {!here ? "Finding you" : here.acc > WEAK ? "Weak GPS signal" : "GPS ready"}
          </div>
          <div style={{ margin: "10px 0 14px" }}>
            <Choice label="Activity" value={noun}>
              {(["run", "walk"] as const).map((x) => <MenuItem key={x} checked={x === activity} onClick={() => setActivity(x)}>{cap(x)}</MenuItem>)}
            </Choice>
            <Choice label="Target" value={aim ?? "None"}>
              <MenuItem checked={!aim} onClick={() => setGoal({})}>None</MenuItem>
              {[...FAR.map((n) => ({ m: n * unitM(sys) })), { m: 21097.5 }, { m: 42195 }, ...LONG.map((n) => ({ sec: n * 60 }))].map((g) => (
                <MenuItem key={JSON.stringify(g)} checked={same({ m: undefined, sec: undefined, ...g })} onClick={() => setGoal(g)}>{goalText(g, sys)}</MenuItem>
              ))}
            </Choice>
          </div>
          <PrimaryButton onClick={() => { readySound(); setFrom(Date.now() + LEAD_MS); }}>Start {activity}</PrimaryButton>
        </>
      )}
      {from != null && lead > 0 && (
        <div role="dialog" aria-label={`${noun} starting`} style={{ position: "absolute", inset: 0, zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 24px", background: "rgba(11,33,45,0.72)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
          <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600 }}>{aim ? `${aim} ${activity}` : noun}</div>
          <div role="timer" aria-live="assertive" style={{ ...heroNum(170), margin: "28px 0 40px" }}>{lead}</div>
          <div style={{ display: "flex", gap: 10 }}>
            <GhostButton onClick={() => setFrom(null)} style={{ height: 48 }}>Cancel</GhostButton>
            <GhostButton onClick={begin} style={{ height: 48 }}>Start now</GhostButton>
          </div>
        </div>
      )}
    </div>
  );
}

// ── During ───────────────────────────────────────────────────────────────────
function Going({ run, live, locked, setLocked, onFinish }: { run: ActiveRun; live: Live; locked: boolean; setLocked: (on: boolean) => void; onFinish: () => void }) {
  const s = usePeak();
  const sys = s.data.unitSystem, unit = unitM(sys);
  const { seen, points, m, sec, paused, still } = live;
  const pace = paused || still ? (m > 20 ? sec / (m / 1000) : null) : paceNow(points);
  const far = figFar(m, sys), timed = !!run.sec;
  const goal = run.m ? m / run.m : run.sec ? sec / run.sec : null;

  const time: Figure & { label: string } = { label: "Time", value: fmtClock(sec) };
  const dist = { label: "Distance", ...far };
  const paceFig = { label: paused || still ? "Average pace" : "Pace", value: pace ? figPace(pace, sys).value : "–", unit: figPace(300, sys).unit };

  return (
    <div style={panel}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span role="timer" aria-label={timed ? "Time" : "Distance"} style={heroNum(timed && sec >= 3600 ? 80 : 104)}>{timed ? time.value : far.value}</span>
        {!timed && <span style={{ ...unitStyle, fontSize: 20 }}>{far.unit}</span>}
      </div>
      {goal != null && (
        <div aria-hidden style={{ height: 4, marginTop: 14, borderRadius: 2, background: C.hair, overflow: "hidden" }}>
          <div style={{ height: "100%", background: C.ink, transformOrigin: "left", transform: `scaleX(${Math.min(1, goal)})`, transition: "transform 260ms cubic-bezier(0.23, 1, 0.32, 1)" }} />
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 16 }}>
        {[timed ? dist : time, paceFig].map((f: Figure & { label: string }) => (
          <div key={f.label}>
            <div style={labelStyle}>{f.label}</div>
            <div style={{ ...heroNum(32), marginTop: 6 }}>{f.value}{f.unit && <span style={{ fontSize: 16, fontWeight: 500, color: C.inkDust, letterSpacing: 0 }}>{"\u00a0"}{f.unit}</span>}</div>
          </div>
        ))}
      </div>
      <Said {...{ run, live, unit, sys, seen }} />
      {locked ? <Unlock onOpen={() => setLocked(false)} /> : paused ? (
        <>
          <PrimaryButton onClick={() => void s.recorder!.resume()}>Resume</PrimaryButton>
          <GhostButton onClick={onFinish} style={{ width: "100%", height: 48, marginTop: 8 }}>Finish</GhostButton>
        </>
      ) : (
        <div style={{ display: "flex", gap: 8 }}>
          <span style={{ flex: 1 }}><PrimaryButton onClick={() => void s.recorder!.pause()}>Pause</PrimaryButton></span>
          <button type="button" className="pk-press" onClick={() => setLocked(true)} aria-label="Lock the screen" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, height: 52, padding: "0 18px", border: "none", borderRadius: radius.md, background: C.fill, color: C.ink, fontSize: 16, fontWeight: 600, cursor: "pointer" }}><Icon name="lock" size={20} />Lock</button>
        </div>
      )}
    </div>
  );
}
const hidden = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" } as const;

/** One line: what matters most right now. */
function Said({ run, live: { seen, points, m, sec, paused, still }, unit, sys }: { run: ActiveRun; live: Live; unit: number; sys: UnitSystem }) {
  const here = seen?.here, last = points[points.length - 1];
  const n = Math.floor(m / unit), split = n ? splitsOf(points, unit)[n - 1] : null;
  const since = split && last ? points.length - points.findIndex((p) => p.d >= n * unit) : Infinity; // a point a second
  const word = sys === "imperial" ? "Mile" : "Kilometer";
  const left = run.m ? run.m - m : run.sec ? run.sec - sec : null;
  let text: ReactNode = null;
  if (seen && (seen.access === "denied" || seen.access === "rough")) text = <span style={{ color: C.caution }}>Location is off. Nothing is measured.</span>;
  else if (paused) text = "Paused";
  else if (still) text = "Waiting for you to move";
  else if (seen && (!here || here.age > LOST)) text = <span style={{ color: C.caution }}>No GPS signal</span>;
  else if (here && here.acc > WEAK) text = <span style={{ color: C.caution }}>Weak GPS signal</span>;
  else if (split && since <= SPLIT_FOR) text = <span style={{ color: C.ink, fontWeight: 600 }}>{word} {n} in {fmtClock(split.sec)}</span>;
  else if (left != null) text = left > 0 ? (run.m ? `${joinFig(figFar(left, sys))} to go` : `${fmtClock(left)} to go`) : "Target reached";
  return <div role="status" style={{ minHeight: 22, margin: "14px 0", fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{text}</div>;
}

const HOLD_MS = 900;
/** Sweat, rain and pockets can't press it. A keyboard or a screen reader presses it like any button. */
function Unlock({ onOpen }: { onOpen: () => void }) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!down) return;
    const id = setTimeout(onOpen, HOLD_MS);
    return () => clearTimeout(id);
  }, [down]);
  const up = () => setDown(false);
  return (
    <>
      <div onPointerDown={() => setDown(true)} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} aria-hidden
        style={{ position: "relative", display: "grid", placeItems: "center", height: 52, borderRadius: radius.lg, overflow: "hidden", background: C.fill, fontSize: 17, fontWeight: 600, userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "none" }}>
        <div style={{ position: "absolute", inset: 0, background: C.overlay2, transformOrigin: "left", transform: `scaleX(${down ? 1 : 0})`, transition: `transform ${down ? `${HOLD_MS}ms linear` : "160ms ease-out"}` }} />
        <span style={{ position: "relative" }}>Hold to unlock</span>
      </div>
      <button type="button" onClick={onOpen} style={hidden}>Unlock</button>
    </>
  );
}

/** Above the tabs while a run goes on behind them. */
export function MiniRunBar() {
  const s = usePeak();
  const show = !!s.activeRun && !s.runOpen;
  const { m, sec, paused, seen } = useLive(show);
  if (!show) return null;
  const title = s.activeRun!.title || cap(s.activeRun!.activity);
  return <MiniBar name={title} line={!seen ? "\u00a0" : `${joinFig(figFar(m, s.data.unitSystem))}${paused ? " · paused" : ""}`} clock={seen ? fmtClock(sec) : ""}
    picture={<IconDisc name="run" size={44} />} label={`${paused ? "Resume" : "Open"} ${title}`} onClick={() => s.openRun()} />;
}
