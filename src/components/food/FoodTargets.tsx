// Peak — what a day of eating should come to: worked out from your body, your goal and your own log, or your own numbers.

import { useState } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { Z_INDEX } from "../../constants/ui";
import { GhostButton, Info, Row, Section, heroNum, inputStyle, nums, proseStyle, unitStyle } from "../ui";
import { Choice, MenuItem } from "../Menu";
import { Page } from "../Page";
import { LinkRow } from "../list";
import { Out } from "../Standards";
import { goalName } from "../game";
import { ACTIVITY, FROM_AGE, MACROS, targetsOf } from "../../engine/food";
import { bodyMeasureOf } from "../../engine/goalLadder";
import { numOf } from "../../engine/workoutDraft";
import type { FoodPlan } from "../../types";

const TRACK: [FoodPlan["track"], string][] = [["full", "Calories and protein"], ["protein", "Protein"], ["none", "No targets"]];

export function FoodTargets() {
  const s = usePeak();
  return s.foodTargets && <Targets />;
}

function Targets() {
  const s = usePeak(), { data } = s, plan = data.foodPlan, build = data.biometric?.build;
  const now = new Date(), t = targetsOf(data, now), auto = targetsOf(data, now, { ...plan, kcal: undefined, protein: undefined });
  const young = !!build && build.ageYears < FROM_AGE, goal = data.goals.find((g) => g.state === "active" && bodyMeasureOf(g));
  return (
    <Page z={Z_INDEX.food} title="Targets" onBack={() => s.set({ foodTargets: false })} aside={(
      <Info title="Targets">
        <p style={{ ...proseStyle, margin: "0 0 10px" }}>What you burn starts as an estimate from your body and your day. With a week of food and two weigh-ins it's corrected every Monday by what you ate and what your weight did.</p>
        <p style={{ ...proseStyle, margin: "0 0 10px" }}>A weight goal takes off, or adds, what its pace needs. Protein is 1.6 g a kg, fat 30% of calories, carbs the rest.</p>
        <p style={{ ...proseStyle, margin: "0 0 10px" }}>Not for pregnancy, breastfeeding or a medical diet.</p>
        <Out href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html" aside="what you burn">National Academies 2023</Out>
        <Out href="https://pubmed.ncbi.nlm.nih.gov/28698222/" aside="protein">Morton 2018</Out>
        <Out href="https://www.nature.com/articles/0803720" aside="energy in a kg">Hall 2008</Out>
        <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/" aside="pace">Helms 2014</Out>
      </Info>
    )}>
      {plan.track === "none" ? null : young ? <p style={proseStyle}>Targets start at {FROM_AGE}</p> : !t || !auto ? (
        <GhostButton onClick={() => s.set({ measureOpen: true })} style={{ marginTop: 16 }}>Add your weight</GhostButton>
      ) : (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={heroNum(64)}>{(plan.track === "protein" ? t.protein : t.kcal).toLocaleString()}</span><span style={unitStyle}>{plan.track === "protein" ? "g protein" : "kcal"}</span>
          </div>
          {plan.track === "full" && (
            <div style={{ ...nums, marginTop: 12, fontSize: 16, lineHeight: "24px", color: C.inkDust }}>{MACROS.map(([id, name]) => `${name} ${t[id]} g`).join(" · ")}</div>
          )}
        </div>
      )}

      <div style={{ marginTop: 28 }}>
        <Choice label="Track" value={TRACK.find(([id]) => id === plan.track)![1]}>
          {TRACK.map(([id, name]) => <MenuItem key={id} checked={id === plan.track} onClick={() => s.setFoodPlan({ track: id })}>{name}</MenuItem>)}
        </Choice>
        {plan.track === "full" && t && (
          <>
            <Choice label="Usual day" value={ACTIVITY[plan.activity]}>
              {ACTIVITY.map((name, i) => <MenuItem key={name} checked={i === plan.activity} onClick={() => s.setFoodPlan({ activity: i as FoodPlan["activity"] })}>{name}</MenuItem>)}
            </Choice>
            <Row style={{ minHeight: 48, fontWeight: 560 }}>
              <span style={{ flex: 1 }}>You burn</span>
              <span style={{ ...nums, fontWeight: 430, color: C.inkDust }}>{(Math.round(t.burn.kcal / 10) * 10).toLocaleString()} kcal, {t.burn.days ? "from your log" : "estimate"}</span>
            </Row>
            <LinkRow onClick={() => s.set(goal ? { goalDetailId: goal.id } : { goalOpen: "body_composition" })}>{goal ? goalName(goal, data.unitSystem) : "Set a weight goal"}</LinkRow>
          </>
        )}
      </div>

      {t && auto && plan.track !== "none" && (
        <Section name="Your own numbers" top={28}>
          {plan.track === "full" && <Own key={`k${plan.kcal}`} label="Calories" unit="kcal" value={plan.kcal} auto={auto.kcal} most={15_000} onSave={(kcal) => s.setFoodPlan({ kcal })} />}
          <Own key={`p${plan.protein}`} label="Protein" unit="g" value={plan.protein} auto={auto.protein} most={600} onSave={(protein) => s.setFoodPlan({ protein })} />
        </Section>
      )}
    </Page>
  );
}

/** A number of your own over the worked-out one, which shows through when it's empty. */
function Own({ label, unit, value, auto, most, onSave }: { label: string; unit: string; value?: number; auto: number; most: number; onSave: (v?: number) => void }) {
  const [typed, setTyped] = useState(value ? String(value) : "");
  const save = () => { const v = Math.round(numOf(typed)); const next = v > 0 && v <= most ? v : undefined; if (next !== value) onSave(next); else setTyped(value ? String(value) : ""); };
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48, fontSize: 16, fontWeight: 560 }}>
      <span style={{ flex: 1 }}>{label}</span>
      <input className="pk-cell" inputMode="numeric" enterKeyHint="done" value={typed} placeholder={String(auto)} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setTyped(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...inputStyle, ...nums, width: 92, height: 40, padding: "0 10px", textAlign: "center" }} />
      <span style={{ width: 32, fontSize: 15, fontWeight: 430, color: C.inkDust }}>{unit}</span>
    </label>
  );
}
