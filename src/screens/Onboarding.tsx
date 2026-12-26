// Peak — the first run: a welcome, your build, your weight and a few first tests. Only the build is needed.

import { useState, type CSSProperties, type ReactNode } from "react";
import { usePeak } from "../store";
import { BENCHMARKS, eventNeedsHours } from "../data/benchmarks";
import { variantsForLeaf } from "../data/benchmarkVariants";
import { LEAF_BY_ID, isDimensionEnabled } from "../data/capabilityTree";
import type { BenchmarkProtocol, LeafId, Sex, UnitSystem } from "../types";
import { buildRaw, valueField, type BenchEntry } from "../engine/benchmarkInput";
import { C } from "../theme";
import {
  Chip,
  DurationInput,
  GhostButton,
  Info,
  PrimaryButton,
  Sheet,
  UnitToggle,
  fieldLabelStyle,
  h2Style,
  heroNum,
  inputStyle,
  nums,
  proseStyle,
} from "../components/ui";
import { Icon, IconButton } from "../components/Icon";
import { plain } from "../components/list";
import { LiftPanel, canShowLift } from "../viz/LiftPanel";
import { ANIMATIONS } from "../constants/ui";
import { readBackup } from "../data/migration";
import { pickText } from "../utils/file";
import { cmToFtIn, fmtClock, ftInToCm, kgToLb, lbToKg, lengthUnit, weightUnit } from "../units";

const STARTERS: BenchmarkProtocol[] = BENCHMARKS.filter(
  (b) => b.starter && isDimensionEnabled(b.dimension),
);
const STEPS = 3; // after the welcome: build, weight, first tests

const screen: CSSProperties = { position: "absolute", inset: 0, display: "flex", flexDirection: "column", animation: `scrIn ${ANIMATIONS.screenIn}` };
const foot: CSSProperties = { flexShrink: 0, padding: "12px 24px max(30px, env(safe-area-inset-bottom))" };
const tall: CSSProperties = { height: 52 };

export function Onboarding() {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [step, setStep] = useState(0);

  const [sex, setSex] = useState<Sex | null>(null);
  const [heightCm, setHeightCm] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [bodyweightKg, setBodyweightKg] = useState("");
  const [bodyFatPct, setBodyFatPct] = useState("");
  const [bench, setBench] = useState<Record<LeafId, BenchEntry>>({});

  if (step === 0) return <Welcome onStart={() => setStep(1)} />;

  const benchmarks = STARTERS.flatMap((p) => {
    const raw = buildRaw(p, bench[p.leafId] ?? {}, sys);
    return raw ? [{ leafId: p.leafId, raw }] : [];
  });
  const finish = () => s.completeOnboarding({
    sex: sex ?? "unspecified",
    heightCm: Number(heightCm),
    birthDate,
    bodyweightKg: bodyweightKg !== "" ? Number(bodyweightKg) : null,
    bodyFatPct: bodyFatPct !== "" ? Number(bodyFatPct) : null,
    compMethod: bodyFatPct !== "" ? "bia" : "none",
    benchmarks,
  });

  return (
    <div style={screen}>
      <header style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 14, height: 100, padding: "52px 24px 4px" }}>
        <span style={{ width: 24 }}><IconButton name="back" label="Back" size={24} onClick={() => setStep(step - 1)} style={{ marginLeft: -18, color: C.ink }} /></span>
        <div role="progressbar" aria-label="Setting up" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step} style={{ flex: 1, display: "flex", gap: 6, padding: "0 16px" }}>
          {Array.from({ length: STEPS }, (_, i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < step ? C.accent : C.line2 }} />)}
        </div>
        <span style={{ width: 24, display: "flex", justifyContent: "flex-end" }}>
          {step === 2 && <Info title="Weight"><p style={{ ...proseStyle, margin: 0 }}>Weight and body fat are for goals. Only pull-up ranks use your weight, because it's what you lift. With body fat too, Peak can show what's healthy for you to weigh.</p></Info>}
        </span>
      </header>

      <div key={step} style={{ flex: 1, overflowY: "auto", padding: "8px 24px 24px" }}>
        {step === 1 && <Build sex={sex} setSex={setSex} heightCm={heightCm} setHeightCm={setHeightCm} birthDate={birthDate} setBirthDate={setBirthDate} />}
        {step === 2 && <Weight bodyweightKg={bodyweightKg} setBodyweightKg={setBodyweightKg} bodyFatPct={bodyFatPct} setBodyFatPct={setBodyFatPct} />}
        {step === 3 && <FirstTests bench={bench} setBench={setBench} />}
      </div>

      <div style={foot}>
        {step === 1 && <PrimaryButton onClick={() => setStep(2)} disabled={!(sex && Number(heightCm) > 50 && birthDate)}>Continue</PrimaryButton>}
        {step === 2 && (
          <div style={{ display: "flex", gap: 8 }}>
            <GhostButton style={{ ...tall, width: 112 }} onClick={() => { setBodyweightKg(""); setBodyFatPct(""); setStep(3); }}>Skip</GhostButton>
            <PrimaryButton style={{ flex: 1 }} onClick={() => setStep(3)} disabled={!bodyweightKg && !bodyFatPct}>Continue</PrimaryButton>
          </div>
        )}
        {step === 3 && (benchmarks.length
          ? <PrimaryButton onClick={finish}>See my ranks</PrimaryButton>
          : <GhostButton style={{ ...tall, width: "100%" }} onClick={finish}>Skip</GhostButton>)}
      </div>
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  const s = usePeak();
  const [notBackup, setNotBackup] = useState(false);
  const restore = async () => {
    const text = await pickText(".json,application/json");
    const backup = text == null ? null : readBackup(text);
    setNotBackup(text != null && !backup);
    if (backup) s.replaceData(backup, "Backup restored");
  };
  return (
    <div style={screen}>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column", paddingTop: 52 }}>
        <div style={{ margin: "auto 0" }}>
          {/* Wider than the phone: the lift is framed for a wide box, and this fills the screen with it. */}
          {/* 14.3% is the part of the box past each edge: it brings Pause back onto the screen. */}
          <style>{".pk-lead button{right:calc(14.3% + 12px)!important}"}</style>
          {canShowLift("barbell-bench-press") ? <div className="pk-lead" style={{ width: "140%", marginLeft: "-20%" }}><LiftPanel exerciseId="barbell-bench-press" height={420} background="none" /></div> : <CoralPeak />}
          <div style={{ padding: "20px 24px 0" }}>
            <h1 style={{ ...heroNum(64), margin: 0 }}>Peak</h1>
            <p style={{ ...proseStyle, fontSize: 17, lineHeight: "24px" }}>Lifts and runs, ranked</p>
          </div>
        </div>
      </div>
      <div style={foot}>
        <PrimaryButton onClick={onStart}>Start</PrimaryButton>
        <button type="button" className="pk-press" onClick={() => void restore()} style={{ ...plain, display: "block", width: "100%", minHeight: 44, marginTop: 6, textAlign: "center", fontSize: 15, fontWeight: 600, color: C.inkDust }}>Restore a backup</button>
        {notBackup && <p role="alert" style={{ ...proseStyle, maxWidth: "none", margin: 0, textAlign: "center", color: C.error }}>Not a backup from Peak</p>}
      </div>
    </div>
  );
}

/** Home's peak, big, for a phone that can't draw the lift. */
const CoralPeak = () => (
  <svg viewBox="1.5 0 53 43" width="240" aria-hidden style={{ display: "block", margin: "0 auto" }}>
    <path d="M4 40L27 6L37 22.5L41 17L52 40Z" fill={C.action} stroke={C.action} strokeWidth={5} strokeLinejoin="round" />
  </svg>
);

/** A field's name, with its unit switch across from it. */
const Labelled = ({ label, unit, children }: { label: string; unit?: ReactNode; children: ReactNode }) => (
  <div style={{ marginTop: 24, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 22, marginBottom: 6 }}>
      <span style={{ ...fieldLabelStyle, margin: 0 }}>{label}</span>
      {unit}
    </div>
    {children}
  </div>
);

/** A number with its unit inside the box. */
function NumberBox({ value, onChange, unit, label, placeholder, decimal }: { value: string; onChange: (v: string) => void; unit: string; label: string; placeholder?: string; decimal?: boolean }) {
  return (
    <div style={{ flex: 1, minWidth: 0, position: "relative" }}>
      <input className="pk-cell" style={{ ...inputStyle, ...nums, paddingRight: 36 }} type="number" inputMode={decimal ? "decimal" : "numeric"} aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      <span aria-hidden style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 15, color: C.inkWorn, pointerEvents: "none" }}>{unit}</span>
    </div>
  );
}

const SEXES: [Sex, string][] = [["male", "Male"], ["female", "Female"], ["unspecified", "Rather not say"]];

function Build({ sex, setSex, heightCm, setHeightCm, birthDate, setBirthDate }: {
  sex: Sex | null; setSex: (s: Sex) => void;
  heightCm: string; setHeightCm: (s: string) => void;
  birthDate: string; setBirthDate: (s: string) => void;
}) {
  // Height is always kept in cm; the unit system only changes how it's typed.
  const imp = usePeak().data.unitSystem === "imperial";
  // ft and in keep their own text, so typing doesn't jitter through a lossy cm round trip.
  const from = Number(heightCm) > 50 ? cmToFtIn(Number(heightCm)) : null;
  const [feet, setFeet] = useState(from ? String(from.ft) : "");
  const [inches, setInches] = useState(from ? String(from.inch) : "");
  const [was, setWas] = useState(imp);
  if (was !== imp) {
    setWas(imp);
    if (imp && from) { setFeet(String(from.ft)); setInches(String(from.inch)); }
  }
  const ftIn = (f: string, i: string) => {
    setFeet(f);
    setInches(i);
    const cm = f === "" && i === "" ? 0 : ftInToCm(Number(f) || 0, Number(i) || 0);
    setHeightCm(cm > 0 ? String(cm) : "");
  };

  return (
    <>
      <h1 style={h2Style}>Your build</h1>
      <p style={{ ...proseStyle, marginTop: 4 }}>Sets who you're compared with</p>
      <Labelled label="Sex">
        <div role="group" aria-label="Sex" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SEXES.map(([id, name]) => <Chip key={id} active={sex === id} onClick={() => setSex(id)}>{name}</Chip>)}
        </div>
      </Labelled>
      <Labelled label="Height" unit={<UnitToggle kind="height" />}>
        <div style={{ display: "flex", gap: 8 }}>
          {imp ? (
            <>
              <NumberBox label="Height, feet" unit="ft" placeholder="5" value={feet} onChange={(v) => ftIn(v, inches)} />
              <NumberBox label="Height, inches" unit="in" placeholder="10" value={inches} onChange={(v) => ftIn(feet, v)} />
            </>
          ) : <NumberBox label="Height, cm" unit="cm" placeholder="178" value={heightCm} onChange={setHeightCm} />}
        </div>
      </Labelled>
      <Labelled label="Birth date">
        <input className="pk-cell" style={{ ...inputStyle, colorScheme: "dark" }} type="date" max="2012-12-31" aria-label="Birth date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
      </Labelled>
    </>
  );
}

const w1 = (n: number): number => Math.round(n * 10) / 10;
const asLb = (kg: string) => (Number(kg) > 0 ? String(w1(kgToLb(Number(kg)))) : "");

function Weight({ bodyweightKg, setBodyweightKg, bodyFatPct, setBodyFatPct }: {
  bodyweightKg: string; setBodyweightKg: (s: string) => void;
  bodyFatPct: string; setBodyFatPct: (s: string) => void;
}) {
  // Weight is always kept in kg; lb keeps its own text while you type.
  const sys = usePeak().data.unitSystem;
  const imp = sys === "imperial";
  const [lb, setLb] = useState(() => asLb(bodyweightKg));
  const [was, setWas] = useState(imp);
  if (was !== imp) {
    setWas(imp);
    if (imp) setLb(asLb(bodyweightKg));
  }
  const typeLb = (v: string) => {
    setLb(v);
    setBodyweightKg(Number(v) > 0 && isFinite(Number(v)) ? String(w1(lbToKg(Number(v)))) : "");
  };

  return (
    <>
      <h1 style={h2Style}>Your body</h1>
      <Labelled label="Weight" unit={<UnitToggle kind="weight" />}>
        <NumberBox decimal label={`Weight, ${weightUnit(sys)}`} unit={weightUnit(sys)} value={imp ? lb : bodyweightKg} onChange={imp ? typeLb : setBodyweightKg} />
      </Labelled>
      <Labelled label="Body fat">
        <NumberBox decimal label="Body fat, percent" unit="%" value={bodyFatPct} onChange={setBodyFatPct} />
      </Labelled>
    </>
  );
}

const isClock = (p: BenchmarkProtocol) => ["hold_duration", "balance_hold", "time_for_distance", "sprint_time"].includes(p.measure);

/** What's been typed for a test, in one line. */
function entered(p: BenchmarkProtocol, e: BenchEntry, sys: UnitSystem): string | null {
  if (!buildRaw(p, e, sys)) return null;
  if (p.measure === "max_load") return `${e.a} ${weightUnit(sys)} × ${Number(e.b) >= 1 ? Math.round(Number(e.b)) : 1}`;
  if (isClock(p)) return fmtClock(e.durSec!);
  if (p.measure === "jump_height") return `${e.a} ${lengthUnit(sys)}`;
  return p.measure === "rep_max" ? `${e.a} reps` : `${e.a}`;
}

function FirstTests({ bench, setBench }: { bench: Record<LeafId, BenchEntry>; setBench: (b: Record<LeafId, BenchEntry>) => void }) {
  const sys = usePeak().data.unitSystem;
  const [open, setOpen] = useState<BenchmarkProtocol | null>(null);
  return (
    <>
      <h1 style={{ ...h2Style, marginBottom: 12 }}>First tests</h1>
      {STARTERS.map((p) => {
        const value = entered(p, bench[p.leafId] ?? {}, sys);
        return (
          <button key={p.leafId} type="button" className="pk-press" onClick={() => setOpen(p)} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 52, fontSize: 16 }}>
            <span style={{ flex: 1, minWidth: 0, fontWeight: 560 }}>{LEAF_BY_ID[p.leafId]?.label ?? p.leafId}</span>
            {value ? <span style={{ fontWeight: 600, color: C.accent }}>{value}</span> : <span style={{ color: C.inkWorn }}><Icon name="plus" size={20} /></span>}
          </button>
        );
      })}
      {open && <TestSheet p={open} entry={bench[open.leafId] ?? {}} onChange={(patch) => setBench({ ...bench, [open.leafId]: { ...bench[open.leafId], ...patch } })} onClose={() => setOpen(null)} />}
    </>
  );
}

function TestSheet({ p, entry, onChange, onClose }: { p: BenchmarkProtocol; entry: BenchEntry; onChange: (patch: Partial<BenchEntry>) => void; onClose: () => void }) {
  const sys = usePeak().data.unitSystem;
  const variants = p.measure === "max_load" ? variantsForLeaf(p.leafId) : [];
  const variant = variants.find((v) => v.id === entry.variantId) ?? variants[0];
  const field = valueField(p, sys);
  const box = (key: "a" | "b", label: string, placeholder: string, unit = "", decimal = true) => (
    <NumberBox decimal={decimal} label={unit ? `${label}, ${unit}` : label} unit={unit} placeholder={placeholder} value={entry[key] ?? ""} onChange={(v) => onChange({ [key]: v })} />
  );
  const load = variant?.entry === "perHand" ? "Each hand" : "Load";

  return (
    <Sheet title={LEAF_BY_ID[p.leafId]?.label ?? p.leafId} onClose={onClose}>
      {variants.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {variants.map((v) => <Chip key={v.id} active={variant?.id === v.id} onClick={() => onChange({ variantId: v.id })}>{v.label}</Chip>)}
        </div>
      )}
      {isClock(p) ? (
        <DurationInput valueSec={entry.durSec ?? null} onChange={(durSec) => onChange({ durSec })} showHours={p.measure === "time_for_distance" && eventNeedsHours(p.leafId)} />
      ) : p.measure === "max_load" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Labelled label={load}>{box("a", load, variant?.entry === "perHand" ? "20" : "100", weightUnit(sys))}</Labelled>
          <Labelled label="Reps">{box("b", "Reps", "1", "", false)}</Labelled>
        </div>
      ) : (
        <Labelled label={field.label}>{box("a", field.label, field.ph)}</Labelled>
      )}
      <PrimaryButton style={{ marginTop: 24 }} onClick={onClose}>Done</PrimaryButton>
      {entered(p, entry, sys) && <GhostButton style={{ width: "100%", height: 48, marginTop: 8, background: "none", color: C.inkDust }} onClick={() => { onChange({ a: "", b: "", durSec: null }); onClose(); }}>Clear</GhostButton>}
    </Sheet>
  );
}
