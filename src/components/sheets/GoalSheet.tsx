// Peak — the new-goal sheet (§6.8), on the area the store's goalOpen names: something to get better at,
// or the weight or body fat you want.
import { useState } from "react";
import { usePeak } from "../../store";
import { Sheet, Field, Chip, Dot, PrimaryButton, inputStyle, nums, proseStyle } from "../ui";
import { rangeText, testGap, testName, testValue, weeksText } from "../game";
import { C } from "../../theme";
import { DIMENSIONS, isDimensionEnabled, leavesForDimension } from "../../data/capabilityTree";
import { healthyFat, healthyKg, isAdult, leanKg, leastFat, leastKg, usualKg, weeksTo, weightAt } from "../../engine/composition";
import type { BodyMeasure } from "../../engine/goalLadder";
import type { BuildSnapshot, DimensionId, LeafId } from "../../types";
import { kgToDisplay, weightToKg, weightUnit } from "../../units";
import { nowISO } from "../../utils/date";
import { uid } from "../../utils/id";
import { NumInput, num } from "./shared";

const chips = { display: "flex", flexWrap: "wrap", gap: 8 } as const;

export function GoalSheet() {
  const s = usePeak();
  const area = s.goalOpen, build = s.data.biometric?.build;
  if (!area || !build) return null;
  const areas = DIMENSIONS.filter((d) => isDimensionEnabled(d.id) && (d.performed || (d.id === "body_composition" && isAdult(build))));
  return (
    <Sheet title="New goal" onClose={() => s.set({ goalOpen: null })}>
      <Field label="Area">
        <div style={chips}>{areas.map((d) => <Chip key={d.id} active={area === d.id} onClick={() => s.set({ goalOpen: d.id })}>{d.label}</Chip>)}</div>
      </Field>
      {area === "body_composition" ? <BodyGoal build={build} /> : <SkillGoal key={area} area={area} />}
    </Sheet>
  );
}

/** One lift or test and how far to take it, or a whole area. */
function SkillGoal({ area }: { area: DimensionId }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const [leafId, setLeafId] = useState<LeafId | null>(null);
  const [target, setTarget] = useState("");
  const [name, setName] = useState("");
  const lifts = area === "strength"; // for strength it's one of the lifts, and the target a weight
  const v = num(target);
  const save = () => s.addGoal({
    name, dimension: area,
    target: leafId ? { nodeId: leafId, ...(v == null || v <= 0 ? {} : lifts ? { targetQuantity: { value: weightToKg(v, sys), unit: "kg" } } : { targetPercentileRaw: Math.min(0.99, v / 100) }) } : undefined,
  });
  return (
    <>
      <Field label={lifts ? "Lift (optional)" : "Test (optional)"}>
        <div style={chips}>
          {leavesForDimension(area).filter((l) => !l.deferred && !!l.viaMuscles === lifts).map((l) => (
            <Chip key={l.id} active={leafId === l.id} onClick={() => setLeafId(leafId === l.id ? null : l.id)}>{testName(l.id)}</Chip>
          ))}
        </div>
      </Field>
      {leafId && (lifts ? (
        <Field label={`Target for one rep, ${weightUnit(sys)} (optional)`} hint="It counts once a set you log, or a test, comes to this for one rep.">
          <NumInput value={target} onChange={setTarget} placeholder={sys === "imperial" ? "225" : "100"} />
        </Field>
      ) : (
        <Field label="Target percentile (optional)" hint="How many people of your sex, age and height you want to beat, out of 100.">
          <NumInput value={target} onChange={setTarget} placeholder="90" />
        </Field>
      ))}
      <Field label="Name">
        <input value={name} placeholder={lifts ? `e.g. Bench ${sys === "imperial" ? "225 lb" : "100 kg"}` : "e.g. 5 km in 24:00"} onChange={(e) => setName(e.target.value)} style={inputStyle} />
      </Field>
      <PrimaryButton disabled={!name.trim()} onClick={save}>Create goal</PrimaryButton>
    </>
  );
}

const RECENT_MS = 7 * 86_400_000;

/** Your weight or body fat now and where you want it, with what's healthy for you and how long that takes. */
function BodyGoal({ build }: { build: BuildSnapshot }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const [id, setId] = useState<BodyMeasure>("weight");
  const [typed, setTyped] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const isWeight = id === "weight", unit = isWeight ? weightUnit(sys) : "%";
  const read = (text: string) => { const v = num(text); return v == null || v <= 0 ? null : isWeight ? weightToKg(v, sys) : v; };

  // Measured this week, it's where the goal starts. Any older and it's only the grey hint, so nobody starts from a stale number.
  const last = s.data.measurements.find((m) => m.values[id] != null);
  const lastText = last ? String(isWeight ? kgToDisplay(last.values.weight!, sys) : last.values.fat) : "";
  const kept = last && Date.now() - Date.parse(last.at) < RECENT_MS ? last.values[id]! : null;
  const now = typed == null || typed === lastText ? kept ?? read(typed ?? "") : read(typed), goal = read(to);

  const kg = isWeight ? now : build.bodyweightKg, fat = isWeight ? build.bodyFatPct : now;
  const healthy = !isWeight ? healthyFat(build.sex, build.ageYears) : kg && fat ? healthyKg(build, kg, fat) : null;
  const goalKg = goal && (isWeight ? goal : kg && fat ? weightAt(leanKg(kg, fat), goal) : null);
  const down = !!now && !!goal && goal < now;
  // Compared as they read on screen, so the number a line names is itself fine.
  const least = isWeight ? kgToDisplay(leastKg(build.heightCm), sys) : leastFat(build.sex === "male" ? "male" : "female"); // the safer one when it isn't said
  const tooLow = down && num(to)! < least;
  const under = down && !!healthy && num(to)! < (isWeight ? kgToDisplay(healthy[0], sys, 0) : healthy[0]);
  const possible = (v: number) => (isWeight ? v > 20 && v < 700 : v >= 3 && v <= 70);
  const ready = !!now && !!goal && possible(now) && possible(goal) && testValue(id, now, sys) !== testValue(id, goal, sys) && !tooLow;

  const people = build.sex === "male" ? "men" : build.sex === "female" ? "women" : "people";
  const range = healthy && rangeText(id, healthy, sys);
  const says = tooLow ? `Peak won't aim under ${testValue(id, isWeight ? weightToKg(least, sys) : least, sys)}. ${isWeight ? "At your height, less than that is underweight." : `It's the least college wrestling lets ${build.sex === "male" ? "men" : "women"} compete at.`}`
    : under ? `That's under what's healthy ${isWeight ? "for you" : "at your age"}, ${range}.`
    : range ? `Healthy ${isWeight ? "for you" : "at your age"}: ${range}.`
    : !isWeight ? `Healthy at your age: ${(["male", "female"] as const).map((x) => `${rangeText(id, healthyFat(x, build.ageYears)!, sys)} for ${x === "male" ? "men" : "women"}`).join(", ")}.`
    : `Half the ${people} your height who train weigh ${rangeText("weight", usualKg(build.sex, build.heightCm), sys)}.`;
  const takes = ready && kg && goalKg && `${isWeight ? `${testGap(id, now!, goal!, sys)} to ${down ? "lose" : "gain"}` : `About ${kgToDisplay(goalKg, sys, 0)}\u00a0${weightUnit(sys)} with the muscle you have now`}, ${weeksText(weeksTo(kg, goalKg))} at a healthy pace.`;

  const save = () => {
    if (now !== kept) s.saveMeasurement({ id: uid("body"), at: nowISO(), values: { [id]: now! } });
    s.addGoal({ name: "", dimension: "body_composition", target: { nodeId: id, targetQuantity: { value: goal!, unit: isWeight ? "kg" : "percent" } } });
  };
  return (
    <>
      <Field label="Measure">
        <div style={chips}>
          {(["weight", "fat"] as const).map((x) => <Chip key={x} active={id === x} onClick={() => { setId(x); setTyped(null); setTo(""); }}>{x === "weight" ? "Weight" : "Body fat"}</Chip>)}
        </div>
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label={`Now, ${unit}`}><NumInput label={`Now, ${unit}`} value={typed ?? (kept ? lastText : "")} onChange={setTyped} placeholder={lastText || "–"} step="0.1" /></Field>
        <Field label={`Goal, ${unit}`}><NumInput label={`Goal, ${unit}`} value={to} onChange={setTo} placeholder="–" step="0.1" /></Field>
      </div>
      <div aria-live="polite" style={{ ...proseStyle, ...nums, minHeight: 66, maxWidth: "none", margin: "0 0 14px" }}>
        <div>{(tooLow || under) && <span style={{ display: "inline-block", marginRight: 8, verticalAlign: 2 }}><Dot color={C.caution} /></span>}{says}</div>
        <div>{takes || (!isWeight && "Home scales can be several points off, so measure the same way each time.")}</div>
      </div>
      <PrimaryButton disabled={!ready} onClick={save}>Create goal</PrimaryButton>
    </>
  );
}
