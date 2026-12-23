// Peak — your body over time: weight, body fat and tape measurements, each with its own line.

import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, PrimaryButton, Section, inputStyle, nums, proseStyle } from "./ui";
import { Page } from "./Page";
import { plain } from "./list";
import { WhenFields } from "./workout/When";
import { axisOf, fmtDay, joinFig } from "./feed/format";
import { Trend } from "../viz/Trend";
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

export function Body() {
  const s = usePeak();
  return s.bodyOpen ? <Measurements /> : null;
}

function Measurements() {
  const s = usePeak();
  const { measurements: log, unitSystem: sys } = s.data;
  const [picked, setPicked] = useState<MeasureId>("weight");
  const [editing, setEditing] = useState<Measurement | "new" | null>(null);
  const [all, setAll] = useState(false);
  const has = MEASURES.filter(([id]) => log.some((m) => m.values[id] != null));
  const [id, name] = has.find(([x]) => x === picked) ?? has[0] ?? MEASURES[0];
  const axis = axisFor(id, sys);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `axis` follows from the measure and the unit
  const points = useMemo(() => log.filter((m) => m.values[id] != null).map((m) => ({ at: m.at, value: axis.of(m.values[id]!) })).reverse(), [log, id, sys]);

  return (
    <>
      <Page z={Z_INDEX.page} back="You" onBack={() => s.set({ bodyOpen: false })} title="Weight and measurements"
        foot={<PrimaryButton onClick={() => setEditing("new")}>Add measurements</PrimaryButton>}>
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
      {editing && <Entry of={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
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
