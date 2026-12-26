// Peak — the new-goal sheet, on the area the store's goalOpen names: a test and the result you're after,
// or the weight or body fat you want.
import { useState } from "react";
import { usePeak } from "../../store";
import { Sheet, Field, Chip, Dot, DurationInput, Info, PrimaryButton, fieldLabelStyle, nums, proseStyle } from "../ui";
import { rangeText, testGap, testName, testValue, weeksText } from "../game";
import { C } from "../../theme";
import { LEAF_BY_ID, leavesForDimension } from "../../data/capabilityTree";
import { BENCHMARK_BY_LEAF, eventNeedsHours } from "../../data/benchmarks";
import { STATS, testStanding, type StatDef } from "../../engine/game";
import { healthyFat, healthyKg, isAdult, leanKg, leastFat, leastKg, usualKg, weeksTo, weightAt } from "../../engine/composition";
import type { BodyMeasure } from "../../engine/goalLadder";
import type { BuildSnapshot, LeafId, UnitSystem } from "../../types";
import { kgToDisplay, lengthToMeters, weightToKg, weightUnit } from "../../units";
import { nowISO } from "../../utils/date";
import { uid } from "../../utils/id";
import { NumInput, num } from "./shared";

const chips = { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 } as const;

export function GoalSheet() {
  const s = usePeak();
  const area = s.goalOpen, build = s.data.biometric?.build;
  if (!area || !build) return null;
  const stat = STATS.find((x) => x.dimension === area);
  const areas = [...STATS.map((x) => [x.dimension, x.name] as const), ...(isAdult(build) ? [["body_composition", "Body"] as const] : [])];
  return (
    <Sheet title="New goal" onClose={() => s.set({ goalOpen: null })}>
      <div role="group" aria-label="Area" style={chips}>{areas.map(([id, name]) => <Chip key={id} active={area === id} onClick={() => s.set({ goalOpen: id })}>{name}</Chip>)}</div>
      {stat ? <SkillGoal key={area} stat={stat} /> : <BodyGoal build={build} />}
    </Sheet>
  );
}

/** A goal named from its choice: "Bench press 100 kg", "5 km in 24:00", "30 push-ups". */
function named(id: LeafId, value: number, sys: UnitSystem): string {
  const v = testValue(id, value, sys, "target"), name = testName(id), unit = LEAF_BY_ID[id].unit;
  if (unit === "reps") return `${v} ${name.toLowerCase()}`;
  if (unit === "sec") return `${name} ${id.endsWith(".plank") ? "for" : "in"} ${v}`;
  return `${name} ${v}`;
}

/** One test and the result you're after, or the whole area. */
function SkillGoal({ stat }: { stat: StatDef }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const [pick, setPick] = useState<LeafId | "all" | null>(null);
  const [more, setMore] = useState(false);
  const [typed, setTyped] = useState("");
  const [sec, setSec] = useState<number | null>(null);
  const rest = leavesForDimension(stat.dimension).filter((l) => !l.deferred && BENCHMARK_BY_LEAF[l.id] && !stat.tests.includes(l.id)).map((l) => l.id);
  const leaf = pick && pick !== "all" ? LEAF_BY_ID[pick] : null;
  const unit = leaf?.unit;
  // The unit you type in, as results read: "kg" or "lb", "cm", "in" or "m".
  const suffix = !leaf ? "" : unit === "reps" ? "reps" : unit === "degree" ? "degrees" : testValue(leaf.id, 1, sys).split("\u00a0")[1] ?? unit;
  const v = unit === "sec" ? sec : num(typed);
  const value = v == null || v <= 0 ? null : unit === "kg" ? weightToKg(v, sys) : unit === "m" && suffix !== "m" ? lengthToMeters(v, sys) : v;
  const at = leaf && testStanding(leaf.id, s.data);

  const choose = (id: LeafId | "all") => { setPick(id); setTyped(""); setSec(null); };
  const save = () => s.addGoal({
    name: !leaf ? stat.name : value == null ? testName(leaf.id) : named(leaf.id, value, sys),
    dimension: stat.dimension,
    target: leaf ? { nodeId: leaf.id, ...(value != null && { targetQuantity: { value, unit: leaf.unit } }) } : undefined,
  });
  return (
    <>
      <div role="group" aria-label="Test" style={chips}>
        {[...stat.tests, ...(more ? rest : [])].map((id) => <Chip key={id} active={pick === id} onClick={() => choose(id)}>{testName(id)}</Chip>)}
        {!more && rest.length > 0 && <Chip onClick={() => setMore(true)}>More</Chip>}
        <Chip active={pick === "all"} onClick={() => choose("all")}>All tests</Chip>
      </div>
      {leaf && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ ...nums, display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span style={fieldLabelStyle}>{unit === "sec" ? "Target" : `Target, ${suffix}`}</span>
            {at && <span style={fieldLabelStyle}>Now {testValue(leaf.id, at.value, sys)}</span>}
          </div>
          {unit === "sec"
            ? <DurationInput key={leaf.id} valueSec={sec} onChange={setSec} showHours={eventNeedsHours(leaf.id)} />
            : <NumInput label={`Target, ${suffix}`} value={typed} onChange={setTyped} placeholder={unit === "kg" ? (sys === "imperial" ? "225" : "100") : "–"} />}
        </div>
      )}
      <PrimaryButton disabled={!pick} onClick={save}>Set goal</PrimaryButton>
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

  const range = healthy && rangeText(id, healthy, sys);
  const says = tooLow ? `Too low. Under ${testValue(id, isWeight ? weightToKg(least, sys) : least, sys)} ${isWeight ? "is underweight" : "isn't safe"}.`
    : under ? `Under healthy: ${range}`
    : range ? `Healthy: ${range}`
    : !isWeight ? `Healthy: ${(["male", "female"] as const).map((x) => `${rangeText(id, healthyFat(x, build.ageYears)!, sys)} ${x === "male" ? "men" : "women"}`).join(", ")}`
    : `Usual: ${rangeText("weight", usualKg(build.sex, build.heightCm), sys)}`;
  const takes = ready && kg && goalKg && `${isWeight ? `${testGap(id, now!, goal!, sys)} to ${down ? "lose" : "gain"}` : `About ${kgToDisplay(goalKg, sys, 0)}\u00a0${weightUnit(sys)}`}, ${weeksText(weeksTo(kg, goalKg))}`;
  const about = [
    isWeight && !range ? "Usual is the middle half of people your height who do strength work." : isWeight ? "Healthy is what you'd weigh at a healthy body fat with the muscle you have now." : "The healthy range is for your age.",
    "Weeks assume a healthy pace: losing 0.5 to 1% of your weight a week, or gaining 0.25 to 0.5%.",
    ...(isWeight ? ["Peak won't aim under a weight that's underweight for your height."] : ["The weight assumes you keep the muscle you have now.", "Home scales can be several points off, so measure the same way each time.", "Peak won't aim under 5% for men or 12% for women, the least college wrestling allows."]),
  ];

  const save = () => {
    if (now !== kept) s.saveMeasurement({ id: uid("body"), at: nowISO(), values: { [id]: now! } });
    s.addGoal({ name: "", dimension: "body_composition", target: { nodeId: id, targetQuantity: { value: goal!, unit: isWeight ? "kg" : "percent" } } });
  };
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <div role="group" aria-label="Measure" style={{ display: "flex", gap: 6 }}>
          {(["weight", "fat"] as const).map((x) => <Chip key={x} active={id === x} onClick={() => { setId(x); setTyped(null); setTo(""); }}>{x === "weight" ? "Weight" : "Body fat"}</Chip>)}
        </div>
        <Info title="These ranges">{about.map((x) => <p key={x} style={{ ...proseStyle, margin: "0 0 12px" }}>{x}</p>)}</Info>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Now"><NumInput label={`Now, ${unit}`} value={typed ?? (kept ? lastText : "")} onChange={setTyped} placeholder={lastText || "–"} step="0.1" /></Field>
        <Field label="Goal"><NumInput label={`Goal, ${unit}`} value={to} onChange={setTo} placeholder="–" step="0.1" /></Field>
      </div>
      <div aria-live="polite" style={{ ...proseStyle, ...nums, minHeight: 44, maxWidth: "none", margin: "0 0 14px" }}>
        <div>{(tooLow || under) && <span style={{ display: "inline-block", marginRight: 8, verticalAlign: 2 }}><Dot color={C.caution} /></span>}{says}</div>
        <div>{takes}</div>
      </div>
      <PrimaryButton disabled={!ready} onClick={save}>Set goal</PrimaryButton>
    </>
  );
}
