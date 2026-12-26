// Peak — your body: weight and body fat on You with what's healthy and your goals for them, and everything
// you measure over time, each with its own line.

import { useMemo, useState, type CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, PrimaryButton, Row, Section, heroNum, inputStyle, labelStyle, nums, proseStyle, unitStyle } from "./ui";
import { Icon, IconButton } from "./Icon";
import { Menu, MenuItem } from "./Menu";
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
      <Section name="Weight">
        <GhostButton onClick={measure}>Add your weight</GhostButton>
      </Section>
    );
  }
  const weight = axisFor("weight", sys).fig(axisFor("weight", sys).of(kg));
  const adult = isAdult(build);
  const goals = data.goals.filter(bodyMeasureOf);
  const healthy = fat != null ? healthyKg(build, kg, fat) : null;
  const aside = !adult ? <IconButton name="plus" label="Weigh in" onClick={measure} /> : (
    <>
      <IconButton name="info" size={20} label="Where these ranges come from" onClick={() => s.set({ standards: ["body"] })} style={{ color: C.inkWorn }} />
      <Menu label="Add" trigger={<Icon name="plus" />} style={{ margin: "-6px -5px" }}>
        <MenuItem onClick={measure}>Weigh in</MenuItem>
        <MenuItem onClick={() => s.set({ goalOpen: "body_composition" })}>Set a goal</MenuItem>
      </Menu>
    </>
  );
  return (
    <Section name="Weight" aside={aside}>
      <div style={{ ...nums, display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={heroNum(40)}>{weight.value}</span><span style={unitStyle}>{weight.unit}</span>
        {fat != null && <span style={{ marginLeft: 10, fontSize: 17, color: C.inkDust }}>{measured("fat", fat, sys)} body fat</span>}
      </div>
      {adult && (
        <Track
          kg={kg} range={healthy ?? usualKg(sex, heightCm)} label={healthy ? "Healthy" : "Usual"} sys={sys}
          goals={goals.flatMap((g) => { const v = g.target!.targetQuantity!.value; return g.target!.nodeId === "weight" ? [v] : fat != null ? [weightAt(leanKg(kg, fat), v)] : []; })}
        />
      )}
      {adult && fat != null && (
        <Row>
          <span style={{ flex: 1 }}>Muscle for your height</span>
          <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>more than {Math.max(1, Math.min(9, Math.round(muscleAhead(sex, leanKg(kg, fat), heightCm) * 10)))} in 10</span>
        </Row>
      )}
      {adult && goals.map((g) => {
        const c = goalCourse(g, data);
        return <LinkRow key={g.id} value={!c ? undefined : c.progress < 1 ? `${testGap(c.leafId, c.current, c.target, sys)} to go` : "Reached"} onClick={() => s.set({ goalDetailId: g.id })}>{goalName(g, sys)}</LinkRow>;
      })}
    </Section>
  );
}

/** A range on a line, you as a coral dot, and a ring wherever a goal would put you. */
function Track({ kg, range, label, goals, sys }: { kg: number; range: Range; label: string; goals: number[]; sys: UnitSystem }) {
  const all = [...range, kg, ...goals], low = Math.min(...all), high = Math.max(...all), pad = (high - low) * 0.12;
  const x = (v: number) => ((v - low + pad) / (high - low + 2 * pad)) * 100;
  const mark = (v: number, style: CSSProperties) => <span key={v} style={{ position: "absolute", top: 3, left: `calc(${x(v)}% - 6px)`, width: 12, height: 12, borderRadius: 6, boxSizing: "border-box", ...style }} />;
  const said = `${label} ${rangeText("weight", range, sys)}`;
  return (
    <div role="img" aria-label={`${measured("weight", kg, sys)}. ${said}`} style={{ ...labelStyle, ...nums, position: "relative", height: 40, marginTop: 16, marginBottom: 6 }}>
      <span style={{ position: "absolute", top: 6, left: 0, right: 0, height: 6, borderRadius: 3, background: C.hair }} />
      <span style={{ position: "absolute", top: 6, left: `${x(range[0])}%`, width: `${x(range[1]) - x(range[0])}%`, height: 6, borderRadius: 3, background: C.easy }} />
      {goals.map((v) => mark(v, { border: `2.5px solid ${C.ink}`, background: C.ground }))}
      {mark(kg, { background: C.accent, boxShadow: `0 0 0 2px ${C.ground}` })}
      {/* Under the band, and never off the page. */}
      <span style={{ position: "absolute", top: 20, left: `clamp(68px, ${(x(range[0]) + x(range[1])) / 2}%, calc(100% - 68px))`, transform: "translateX(-50%)", whiteSpace: "nowrap" }}>{said}</span>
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
  const entries = log.filter((m) => m.values[id] != null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `axis` follows from the measure and the unit
  const points = useMemo(() => entries.map((m) => ({ at: m.at, value: axis.of(m.values[id]!) })).reverse(), [log, id, sys]);

  return (
    <>
      <Page z={Z_INDEX.page} onBack={() => s.set({ bodyOpen: false })} title="Weight and measurements"
        foot={<PrimaryButton onClick={() => s.set({ measureOpen: true })}>Add measurements</PrimaryButton>}>
        {!points.length ? <p style={proseStyle}>Nothing measured yet</p> : (
          <>
            {has.length > 1 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
                {has.map(([x, label]) => <Chip key={x} active={x === id} onClick={() => setPicked(x)}>{label}</Chip>)}
              </div>
            )}
            <div style={{ marginTop: 20 }}><Trend key={id} points={points} axis={axis} label={`${name} over time`} did="Measured" /></div>
            <Section name="Entries" aside={entries.length}>
              {entries.slice(0, all ? undefined : FIRST).map((m) => (
                <button key={m.id} type="button" className="pk-press" onClick={() => setEditing(m)} style={{ ...plain, ...nums, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, width: "100%", minHeight: 44, fontSize: 16 }}>
                  <span>{fmtDay(m.at)}</span>
                  <span style={{ color: C.inkDust }}>{measured(id, m.values[id]!, sys)}</span>
                </button>
              ))}
              {!all && entries.length > FIRST && <GhostButton onClick={() => setAll(true)} style={{ marginTop: 10 }}>Show all {entries.length}</GhostButton>}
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
    <Page z={Z_INDEX.picker} cancel onBack={onClose} title={of ? "Edit measurements" : "Add measurements"} foot={<PrimaryButton disabled={!ready} onClick={save}>Save</PrimaryButton>}>
      <div style={{ marginTop: 12 }}>{MEASURES.slice(0, 2).map(field)}</div>
      {tape ? <div style={{ marginTop: 16 }}>{MEASURES.slice(2).map(field)}</div> : <GhostButton onClick={() => setTape(true)} style={{ marginTop: 14 }}>More</GhostButton>}
      <div style={{ marginTop: 24 }}><WhenFields value={{ start, min: null }} onChange={(w) => setStart(w.start)} took={false} /></div>
      {of && <GhostButton onClick={() => { s.removeMeasurement(of.id); onClose(); }} style={{ marginTop: 32, color: C.error }}>Delete entry</GhostButton>}
    </Page>
  );
}
