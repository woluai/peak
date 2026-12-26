// Peak — the sheet that records a test result (§4.1, §4.2). Gated on the store's benchOpen
// flag. How to do the test is on the rank test page.
import { useEffect, useState } from "react";
import { usePeak } from "../../store";
import { Sheet, Field, Chip, PrimaryButton, UnitToggle, DurationInput } from "../ui";
import { C } from "../../theme";
import { testMax } from "../../engine/ranks";
import { BENCHMARK_BY_LEAF, standardDistanceKm, eventNeedsHours } from "../../data/benchmarks";
import { variantsForLeaf } from "../../data/benchmarkVariants";
import { testName } from "../game";
import type { RawMeasurement, Unit, Quantity } from "../../types";
import {
  kgToDisplay, lengthToMeters, lengthUnit, paceLabel, weightToKg, weightUnit,
} from "../../units";
import { NumInput, num } from "./shared";

export function BenchmarkSheet() {
  return usePeak().benchOpen ? <ResultSheet /> : null;
}

function ResultSheet() {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const leafId = s.benchLeaf;
  const proto = leafId ? BENCHMARK_BY_LEAF[leafId] : undefined;
  const variants = leafId ? variantsForLeaf(leafId) : [];

  // One capture slot per shape: a load+reps (with a variant), a clock, or a value.
  const [variantId, setVariantId] = useState("");
  const [load, setLoad] = useState("");
  const [reps, setReps] = useState("");
  const [durSec, setDurSec] = useState<number | null>(null);
  const [val, setVal] = useState(""); // max reps / vo2 / length / rom / distance (m)

  const resetFields = () => { setVariantId(""); setLoad(""); setReps(""); setDurSec(null); setVal(""); };

  // Whenever the targeted benchmark changes, clear the form.
  useEffect(() => { resetFields(); }, [leafId]);

  if (!proto || !leafId) return null;

  const close = () => { resetFields(); s.set({ benchOpen: false, benchLeaf: null }); };
  const imp = sys === "imperial";
  const activeVariant = variants.find((v) => v.id === variantId) ?? variants[0];
  const perHand = activeVariant?.entry === "perHand";

  const q = (value: number, u: Unit): Quantity => ({ value, unit: u });
  const build = (): RawMeasurement | null => {
    switch (proto.measure) {
      case "max_load": {
        const L = num(load);
        if (L == null || L <= 0) return null;
        const total = perHand ? L * 2 : L;        // dumbbell entry = one bell × 2
        const r = num(reps);
        return {
          kind: "max_load",
          load: q(weightToKg(total, sys), "kg"),
          reps: r != null && r > 0 ? Math.round(r) : 1,
          variantId: activeVariant?.id,
          equipment: activeVariant?.equipment,
        };
      }
      case "rep_max": {
        const v = num(val);
        return v != null && v >= 0 ? { kind: "rep_max", reps: Math.round(v) } : null;
      }
      case "hold_duration":
        return durSec && durSec > 0 ? { kind: "hold_duration", duration: q(durSec, "sec") } : null;
      case "balance_hold":
        return durSec && durSec > 0 ? { kind: "balance_hold", duration: q(durSec, "sec") } : null;
      case "time_for_distance":
        return durSec && durSec > 0
          ? { kind: "time_for_distance", distance: q(standardDistanceKm(leafId), "km"), duration: q(durSec, "sec") }
          : null;
      case "sprint_time": {
        const d = leafId === "anaerobic.sprint_repeats" ? 40 : 400;
        return durSec && durSec > 0 ? { kind: "sprint_time", distance: q(d, "m"), duration: q(durSec, "sec") } : null;
      }
      case "distance_in_time": {
        const d = num(val);
        return d != null && d > 0 ? { kind: "distance_in_time", distance: q(d, "m"), duration: q(60, "sec") } : null;
      }
      case "vo2_proxy": {
        const v = num(val);
        return v != null && v > 0 ? { kind: "vo2_proxy", vo2: q(v, "ml/kg/min") } : null;
      }
      case "jump_height": {
        const v = num(val);
        return v != null && v > 0 ? { kind: "jump_height", height: q(lengthToMeters(v, sys), "m") } : null;
      }
      case "throw_distance": {
        const v = num(val);
        return v != null && v > 0 ? { kind: "throw_distance", distance: q(lengthToMeters(v, sys), "m") } : null;
      }
      case "reach_distance": {
        const v = num(val);
        return v != null ? { kind: "reach_distance", distance: q(lengthToMeters(v, sys), "m") } : null;
      }
      case "rom": {
        const v = num(val);
        return v != null && v > 0 ? { kind: "rom", angle: q(v, "degree") } : null;
      }
      default:
        return null;
    }
  };

  const raw = build();
  const onSave = () => { if (raw) { s.addBenchmark(leafId, raw); resetFields(); } };

  // What a converted variant (a dumbbell bench) comes to on the lift it ranks.
  let equivNote: string | null = null;
  if (raw && activeVariant && !activeVariant.isStandard) {
    const kg = testMax(raw, s.data.biometric?.build.sex ?? "unspecified");
    if (kg) equivNote = `≈ ${kgToDisplay(kg, sys, 0)} ${weightUnit(sys)} ${testName(proto.leafId).toLowerCase()}`;
  }

  const clock = proto.measure === "hold_duration" || proto.measure === "balance_hold" || proto.measure === "time_for_distance" || proto.measure === "sprint_time";
  const length = proto.measure === "jump_height" || proto.measure === "throw_distance" || proto.measure === "reach_distance";
  // A test with one number: its label is the unit, and the box holds an example.
  const small: [string, string, string] = [lengthUnit(sys), imp ? "22" : "55", imp ? "0.1" : "1"];
  const one: Partial<Record<typeof proto.measure, [label: string, example: string, step?: string]>> = {
    rep_max: ["Reps", "0"],
    distance_in_time: ["Meters", "250"],
    vo2_proxy: ["ml/kg/min", "45", "0.1"],
    jump_height: small,
    throw_distance: small,
    reach_distance: small,
    rom: ["Degrees", "120"],
  };
  const field = one[proto.measure];

  return (
    <Sheet title={`${testName(leafId)} result`} onClose={close}>
      {proto.measure === "max_load" && (
        <>
          {variants.length > 1 && (
            <div role="group" aria-label="Variant" style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
              {variants.map((v) => (
                <Chip key={v.id} active={activeVariant?.id === v.id} onClick={() => setVariantId(v.id)}>{v.label}</Chip>
              ))}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end" }}><UnitToggle kind="weight" /></div>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Field label={`${weightUnit(sys)}${perHand ? " per dumbbell" : ""}`} hint={equivNote ?? undefined}>
                <NumInput label={`Weight, ${weightUnit(sys)}`} value={load} onChange={setLoad} placeholder={imp ? (perHand ? "45" : "225") : (perHand ? "20" : "100")} step="0.5" />
              </Field>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Field label="Reps">
                <NumInput label="Reps" value={reps} onChange={setReps} placeholder="1" />
              </Field>
            </div>
          </div>
        </>
      )}

      {/* a clock names itself */}
      {clock && (
        <div style={{ marginBottom: 14 }}>
          <DurationInput valueSec={durSec} onChange={setDurSec} showHours={proto.measure === "time_for_distance" && eventNeedsHours(leafId)} />
          {raw?.kind === "time_for_distance" && <div style={{ fontSize: 13, color: C.muted, marginTop: 8 }}>{paceLabel(standardDistanceKm(leafId), durSec ?? 0, sys)}</div>}
        </div>
      )}

      {field && (
        <Field label={field[0]}>
          {length && <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><UnitToggle kind="length" /></div>}
          <NumInput label={field[0]} value={val} onChange={setVal} placeholder={field[1]} step={field[2]} />
        </Field>
      )}

      <PrimaryButton disabled={!raw} onClick={onSave}>Save</PrimaryButton>
    </Sheet>
  );
}
