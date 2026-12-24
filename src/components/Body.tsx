// Peak — your body: weight and body fat on You with what's healthy and your goals for them, and everything
// you measure over time, each with its own line.

import { useMemo, useState, type CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, PrimaryButton, Section, heroNum, inputStyle, labelStyle, nums, proseStyle, unitStyle } from "./ui";
import { goalName, rangeText, testGap } from "./game";
import { Page } from "./Page";
import { LinkRow, plain } from "./list";
import { WhenFields } from "./workout/When";
import { axisOf, fmtDay, joinFig } from "./feed/format";
import { Trend } from "../viz/Trend";
import { healthyKg, isAdult, leanKg, muscleAhead, usualKg, weightAt, type Range } from "../engine/composition";
import { bodyMeasureOf, goalCourse } from "../engine/goalLadder";
import { numOf } from "../engine/workoutDraft";
import { lengthToCm, weightToKg } from "../units";
import { uid } from "../utils/id";
import { Z_INDEX } from "../constants/ui";
import type { MeasureId, Measurement, UnitSystem } from "../types";

export const MEASURES: [MeasureId, string][] = [
  ["weight", "Weight"], ["fat", "Body fat"],
  ["neck", "Neck"], ["shoulders", "Shoulders"], ["chest", "Chest"], ["armLeft", "Left arm"], ["armRight", "Right arm"], ["forearmLeft", "Left forearm"], ["forearmRight", "Right forearm"],
  ["waist", "Waist"], ["abdomen", "Abdomen"], ["hips", "Hips"], ["thighLeft", "Left thigh"], ["thighRight", "Right thigh"], ["calfLeft", "Left calf"], ["calfRight", "Right calf"],
];
const axisFor = (id: MeasureId, sys: UnitSystem) => axisOf(id === "weight" ? "kg" : id === "fat" ? "%" : "cm", sys);
export const measured = (id: MeasureId, v: number, sys: UnitSystem): string => { const a = axisFor(id, sys); return joinFig(a.fig(a.of(v))); };
const FIRST = 10; // rows before "Show all"

// ── On You ───────────────────────────────────────────────────────────────────
/** Your weight and body fat beside what's healthy for you, and your goals for them. Never a rank. */
export function BodySection() {
  const s = usePeak();
  const { data } = s, sys = data.unitSystem, build = data.biometric?.build;
  if (!build) return null;
  const { bodyweightKg: kg, bodyFatPct: fat, sex, heightCm } = build;
  const measure = () => s.set({ measureOpen: true });
  if (!kg) {
    return (
      <Section name="Weight and body fat">
        <p style={{ ...proseStyle, margin: "0 0 14px" }}>Add your weight to see how it compares at your height, and to set a goal for it.</p>
        <GhostButton onClick={measure}>Add your weight</GhostButton>
      </Section>
    );
  }
  const weight = axisFor("weight", sys).fig(axisFor("weight", sys).of(kg));
  const people = sex === "male" ? "men" : sex === "female" ? "women" : "people";
  const goals = data.goals.filter(bodyMeasureOf);
  const usual = usualKg(sex, heightCm), healthy = fat != null ? healthyKg(build, kg, fat) : null;
  return (
    <Section name="Weight and body fat" aside={<GhostButton onClick={measure} style={{ margin: "-6px 0" }}>Update</GhostButton>}>
      <div style={{ ...nums, display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={heroNum(40)}>{weight.value}</span><span style={unitStyle}>{weight.unit}</span>
        {fat != null && <span style={{ marginLeft: 10, fontSize: 17, color: C.inkDust }}>{measured("fat", fat, sys)} body fat</span>}
      </div>
      {isAdult(build) && (
        <>
          <Track
            kg={kg} range={healthy ?? usual} label={healthy ? "healthy for you" : "usual at your height"} sys={sys}
            goals={goals.flatMap((g) => { const v = g.target!.targetQuantity!.value; return g.target!.nodeId === "weight" ? [v] : fat != null ? [weightAt(leanKg(kg, fat), v)] : []; })}
          />
          <p style={{ ...proseStyle, ...nums, marginBottom: 8 }}>
            {fat != null
              ? `More muscle for your height than about ${Math.max(1, Math.min(9, Math.round(muscleAhead(sex, leanKg(kg, fat), heightCm) * 10)))} in 10 ${sex === "female" ? "women" : "men"} who train.`
              : `Half the ${people} your height who train weigh ${rangeText("weight", usual, sys)}. Add your body fat to see how much of yours is muscle.`}
          </p>
          {goals.map((g) => {
            const c = goalCourse(g, data);
            return <LinkRow key={g.id} value={!c ? undefined : c.progress < 1 ? `${testGap(c.leafId, c.current, c.target, sys)} to go` : "Reached"} onClick={() => s.set({ goalDetailId: g.id })}>{goalName(g, sys)}</LinkRow>;
          })}
          <LinkRow onClick={() => s.set({ goalOpen: "body_composition" })}>Set a goal</LinkRow>
          <LinkRow onClick={() => s.set({ standards: ["body"] })}>Where these ranges come from</LinkRow>
        </>
      )}
    </Section>
  );
}

/** A range on a line, you as a coral dot, and a ring wherever a goal would put you. */
function Track({ kg, range, label, goals, sys }: { kg: number; range: Range; label: string; goals: number[]; sys: UnitSystem }) {
  const all = [...range, kg, ...goals], low = Math.min(...all), high = Math.max(...all), pad = (high - low) * 0.12;
  const x = (v: number) => ((v - low + pad) / (high - low + 2 * pad)) * 100;
  const mark = (v: number, style: CSSProperties) => <span key={v} style={{ position: "absolute", top: 25, left: `calc(${x(v)}% - 6px)`, width: 12, height: 12, borderRadius: 6, boxSizing: "border-box", ...style }} />;
  const text = (top: number): CSSProperties => ({ position: "absolute", top, left: `${(x(range[0]) + x(range[1])) / 2}%`, transform: "translateX(-50%)", whiteSpace: "nowrap" });
  return (
    <div role="img" aria-label={`${measured("weight", kg, sys)}. ${label}: ${rangeText("weight", range, sys)}`} style={{ ...labelStyle, ...nums, position: "relative", height: 62, marginTop: 20 }}>
      <span style={text(0)}>{label}</span>
      <span style={{ position: "absolute", top: 28, left: 0, right: 0, height: 6, borderRadius: 3, background: C.hair }} />
      <span style={{ position: "absolute", top: 28, left: `${x(range[0])}%`, width: `${x(range[1]) - x(range[0])}%`, height: 6, borderRadius: 3, background: C.easy }} />
      {goals.map((v) => mark(v, { border: `2.5px solid ${C.ink}`, background: C.ground }))}
      {mark(kg, { background: C.accent, boxShadow: `0 0 0 2px ${C.ground}` })}
      <span style={{ ...text(44), color: C.inkDust }}>{rangeText("weight", range, sys)}</span>
    </div>
  );
}

// ── Over time ────────────────────────────────────────────────────────────────
export function Body() {
  const s = usePeak();
  return <>{s.bodyOpen && <Measurements />}{s.measureOpen && <Entry onClose={() => s.set({ measureOpen: false })} />}</>;
}

function Measurements() {
  const s = usePeak();
  const { measurements: log, unitSystem: sys } = s.data;
  const [picked, setPicked] = useState<MeasureId>("weight");
  const [editing, setEditing] = useState<Measurement | null>(null);
  const [all, setAll] = useState(false);
  const has = MEASURES.filter(([id]) => log.some((m) => m.values[id] != null));
  const [id, name] = has.find(([x]) => x === picked) ?? has[0] ?? MEASURES[0];
  const axis = axisFor(id, sys);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `axis` follows from the measure and the unit
  const points = useMemo(() => log.filter((m) => m.values[id] != null).map((m) => ({ at: m.at, value: axis.of(m.values[id]!) })).reverse(), [log, id, sys]);

  return (
    <>
      <Page z={Z_INDEX.page} back="You" onBack={() => s.set({ bodyOpen: false })} title="Weight and measurements"
        foot={<PrimaryButton onClick={() => s.set({ measureOpen: true })}>Add measurements</PrimaryButton>}>
        {!points.length ? <p style={proseStyle}>Weigh yourself or get the tape out, and the changes show up here.</p> : (
          <>
            {has.length > 1 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
                {has.map(([x, label]) => <Chip key={x} active={x === id} onClick={() => setPicked(x)}>{label}</Chip>)}
              </div>
            )}
            <div style={{ marginTop: 20 }}><Trend key={id} points={points} axis={axis} label={`${name} over time`} did="Measured" /></div>
            <Section name="Entries" aside={log.length}>
              {log.slice(0, all ? undefined : FIRST).map((m) => (
                <button key={m.id} type="button" className="pk-press" onClick={() => setEditing(m)} style={{ ...plain, display: "block", width: "100%", padding: "7px 0" }}>
                  <span style={{ display: "block", fontSize: 16, lineHeight: "21px", color: C.ink }}>{fmtDay(m.at)}</span>
                  <span style={{ display: "block", marginTop: 1, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{MEASURES.filter(([x]) => m.values[x] != null).map(([x, label]) => (x === "weight" || x === "fat" ? "" : `${label.toLowerCase()} `) + measured(x, m.values[x]!, sys)).join(" · ")}</span>
                </button>
              ))}
              {!all && log.length > FIRST && <GhostButton onClick={() => setAll(true)} style={{ marginTop: 10 }}>Show all {log.length}</GhostButton>}
            </Section>
          </>
        )}
      </Page>
      {editing && <Entry of={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

/** What was measured at one time. A blank box is something you didn't measure. */
function Entry({ of, onClose }: { of?: Measurement; onClose: () => void }) {
  const s = usePeak();
  const { measurements: log, unitSystem: sys } = s.data;
  const [start, setStart] = useState(() => (of ? Date.parse(of.at) : Date.now()));
  const shown = (id: MeasureId, v: number | undefined) => (v == null ? "" : String(axisFor(id, sys).of(v)));
  const [cells, setCells] = useState<Partial<Record<MeasureId, string>>>({});
  const [tape, setTape] = useState(() => !!of && MEASURES.slice(2).some(([id]) => of.values[id] != null));
  const cell = (id: MeasureId) => cells[id] ?? shown(id, of?.values[id]);

  const values: Measurement["values"] = {};
  for (const [id] of MEASURES) {
    const typed = numOf(cell(id));
    // An untouched box keeps what was stored, to the last decimal.
    if (typed > 0) values[id] = cells[id] == null ? of?.values[id] : id === "fat" ? typed : id === "weight" ? weightToKg(typed, sys) : lengthToCm(typed, sys);
  }
  const ready = Object.keys(values).length > 0 && (values.fat ?? 0) < 100 && (values.weight ?? 0) < 700;
  const save = () => { s.saveMeasurement({ id: of?.id ?? uid("body"), at: new Date(Math.min(start, Date.now())).toISOString(), values }); onClose(); };

  const field = ([id, label]: (typeof MEASURES)[number]) => {
    const last = log.find((m) => m !== of && m.values[id] != null)?.values[id];
    return (
      <label key={id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48, fontSize: 16, fontWeight: 560, color: C.ink }}>
        <span style={{ flex: 1 }}>{label}</span>
        <input className="pk-cell" inputMode="decimal" value={cell(id)} placeholder={shown(id, last) || "–"} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setCells({ ...cells, [id]: e.target.value })} style={{ ...inputStyle, ...nums, width: 84, height: 40, padding: "0 10px", textAlign: "center" }} />
        <span style={{ width: 22, fontSize: 15, fontWeight: 430, color: C.inkDust }}>{axisFor(id, sys).fig(0).unit}</span>
      </label>
    );
  };
  return (
    <Page z={Z_INDEX.picker} back="Cancel" onBack={onClose} title={of ? "Edit measurements" : "Add measurements"} foot={<PrimaryButton disabled={!ready} onClick={save}>Save</PrimaryButton>}>
      <div style={{ marginTop: 12 }}>{MEASURES.slice(0, 2).map(field)}</div>
      {tape ? <div style={{ marginTop: 16 }}>{MEASURES.slice(2).map(field)}</div> : <GhostButton onClick={() => setTape(true)} style={{ marginTop: 14 }}>Add tape measurements</GhostButton>}
      <div style={{ marginTop: 24 }}><WhenFields value={{ start, min: null }} onChange={(w) => setStart(w.start)} took={false} /></div>
      {of && <GhostButton onClick={() => { s.removeMeasurement(of.id); onClose(); }} style={{ marginTop: 32, color: C.error }}>Delete entry</GhostButton>}
    </Page>
  );
}
