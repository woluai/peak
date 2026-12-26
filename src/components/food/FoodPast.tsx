// Peak — an average day of eating: over a week or a month, each day in it, and the vitamins and minerals that came with it.

import { useMemo, useState } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { Z_INDEX } from "../../constants/ui";
import { Chip, GhostButton, Info, Section, heroNum, labelStyle, nums, proseStyle, unitStyle } from "../ui";
import { Page } from "../Page";
import { Out } from "../Standards";
import { count, fmtDay, fmtShort } from "../feed/format";
import { useFoods } from "./AddFood";
import { NUTRIENTS } from "../../data/foods";
import { MACROS, MOST_SAT_FAT, MOST_SODIUM, needsOf, pastOf, targetsOf } from "../../engine/food";
import { keyToDate } from "../../engine/feed";
import { MACRO_COLOR } from "../../viz/MacroRing";
import { Grid, W, axisText, chart, gutter, reader, ticksFor } from "../../viz/Trend";
import { localDayKey } from "../../utils/date";
import type { Macros } from "../../types";

export function FoodPast() {
  const s = usePeak();
  return s.foodPast && <Past />;
}

const FIRST = 8; // rows before "Show all"
const round = (v: number) => Math.round(v).toLocaleString();

function Past() {
  const s = usePeak(), { data } = s, { track } = data.foodPlan, lead = track === "protein" ? "protein" : "kcal";
  const [length, setLength] = useState(7);
  const [at, setAt] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const { foods, ready } = useFoods();
  const today = localDayKey();
  const known = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
  const past = useMemo(() => pastOf(data.foodLog, known, today, length), [data.foodLog, known, today, length]);
  const target = track === "none" ? undefined : targetsOf(data, new Date())?.[lead];
  const build = data.biometric?.build;
  const shown = at != null ? past.days[at] : null, eaten = shown ? shown.eaten : past.average;

  const needs = (build ? needsOf(build) : []).map(([id, need]) => ({ id, share: (past.nutrients[id] ?? 0) / need })).sort((a, b) => a.share - b.share);
  const name = (id: string) => NUTRIENTS.find(([x]) => x === id)![1];
  const most: [string, number, number, string][] = [["Sodium", past.nutrients.sodium ?? 0, MOST_SODIUM, "mg"], ["Saturated fat", past.nutrients.satFat ?? 0, (past.average.kcal * MOST_SAT_FAT) / 9, "g"]];

  return (
    <Page z={Z_INDEX.food} title="Averages and vitamins" onBack={() => s.set({ foodPast: false })} aside={(
      <Info title="Averages and vitamins">
        <p style={{ ...proseStyle, margin: "0 0 10px" }}>The average is over days with food logged, without today. 100% covers what nearly everyone your age needs in a day. Supplements aren't in it unless you log them.</p>
        <Out href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html" aside="needs, sodium">Dietary Reference Intakes</Out>
        <Out href="https://medlineplus.gov/ency/patientinstructions/000838.htm" aside="saturated fat">Dietary Guidelines</Out>
        <Out href="https://fdc.nal.usda.gov" aside="what's in food">USDA FoodData Central</Out>
        {data.foods.some((f) => f.id.startsWith("off.")) && <Out href="https://world.openfoodfacts.org" aside="packaged foods, ODbL">Open Food Facts</Out>}
      </Info>
    )}>
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>{[7, 30].map((n) => <Chip key={n} active={n === length} onClick={() => { setAt(null); setLength(n); }}>{n} days</Chip>)}</div>
      {!past.logged ? <p style={proseStyle}>Nothing logged yet</p> : (
        <>
          <div aria-live="polite" style={{ marginTop: 22 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
              <span style={heroNum(34)}>{eaten ? round(eaten[lead]) : "–"}</span><span style={unitStyle}>{lead === "kcal" ? "kcal" : "g protein"}{shown ? "" : " a day"}</span>
            </div>
            <div style={{ ...nums, marginTop: 6, minHeight: 22, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>
              {shown ? fmtDay(keyToDate(shown.day).getTime()) : `Average of ${count(past.logged, "day")}`}
            </div>
          </div>
          <div style={{ marginTop: 16 }}><Days days={past.days} lead={lead} target={target} at={at} onAt={setAt} /></div>
          {lead === "kcal" && (
            <div style={{ ...nums, display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 15, lineHeight: "20px" }}>
              {MACROS.map(([id, label]) => (
                <span key={id} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 3, background: MACRO_COLOR[id] }} /><span style={{ color: C.inkDust }}>{label}</span> {eaten ? `${round(eaten[id])} g` : "–"}
                </span>
              ))}
            </div>
          )}

          {needs.length > 0 && ready && (
            <Section name="Vitamins and minerals">
              {needs.slice(0, all ? undefined : FIRST).map(({ id, share }) => <Bar key={id} name={name(id)} share={share} value={`${round(share * 100)}%`} />)}
              {!all && <GhostButton onClick={() => setAll(true)} style={{ marginTop: 10 }}>Show all {needs.length}</GhostButton>}
              {past.unknown > 0 && <p style={{ ...labelStyle, margin: "12px 0 0" }}>{past.unknown} {past.unknown === 1 ? "food doesn't" : "foods don't"} list any</p>}
            </Section>
          )}
          {needs.length > 0 && ready && (
            <Section name="Stay under">
              {most.map(([label, v, limit, unit]) => <Bar key={label} name={label} share={v / Math.max(1, limit)} value={`${round(v)} / ${round(limit)} ${unit}`} wide />)}
            </Section>
          )}
        </>
      )}
    </Page>
  );
}

const Bar = ({ name, share, value, wide }: { name: string; share: number; value: string; wide?: boolean }) => (
  <div style={{ ...nums, display: "flex", alignItems: "center", gap: 12, minHeight: 36, fontSize: 15 }}>
    <span style={{ width: 124, flexShrink: 0 }}>{name}</span>
    <span aria-hidden style={{ flex: 1, height: 6, borderRadius: 3, background: C.field, overflow: "hidden" }}><span style={{ display: "block", width: `${Math.min(100, share * 100)}%`, height: 6, borderRadius: 3, background: C.accent }} /></span>
    <span style={{ width: wide ? 118 : 48, textAlign: "right", color: C.inkDust, whiteSpace: "nowrap" }}>{value}</span>
  </div>
);

/** A bar a day, split into protein, carbs and fat, and the target across them. */
function Days({ days, lead, target, at, onAt, h = 150 }: { days: { day: string; eaten: Macros | null }[]; lead: "kcal" | "protein"; target?: number; at: number | null; onAt: (i: number | null) => void; h?: number }) {
  const ticks = ticksFor(0, Math.max(target ?? 0, 1, ...days.map((d) => d.eaten?.[lead] ?? 0)));
  const tick = (v: number) => v.toLocaleString(), L = gutter(ticks, tick), slot = (W - L) / days.length, w = Math.min(26, slot * 0.7);
  const x = (i: number) => L + slot * (i + 0.5), y = (v: number) => h - (v / ticks[ticks.length - 1]) * (h - 6);
  const said = (i: number) => `${fmtDay(keyToDate(days[i].day).getTime())}, ${days[i].eaten ? round(days[i].eaten![lead]) : "nothing logged"}`;
  return (
    <svg viewBox={`0 0 ${W} ${h + 20}`} width="100%" aria-label="Each day" {...reader(days.map((_, i) => x(i)), at, onAt, said)} style={chart(true)}>
      <Grid ticks={ticks} y={y} L={L} tick={tick} />
      {days.map(({ day, eaten }, i) => {
        if (!eaten) return null;
        const parts = lead === "protein" ? [["protein", eaten.protein] as const] : MACROS.map(([id, , per]) => [id, eaten[id] * per] as const);
        const sum = parts.reduce((n, [, v]) => n + v, 0) || 1;
        let from = h;
        return (
          <g key={day} opacity={at == null || at === i ? 1 : 0.4}>
            {parts.map(([id, v]) => { const tall = (v / sum) * (h - y(eaten[lead])); from -= tall; return <rect key={id} x={x(i) - w / 2} y={from} width={w} height={Math.max(0, tall - (slot > 20 ? 1 : 0))} rx={1.5} fill={MACRO_COLOR[id]} />; })}
          </g>
        );
      })}
      {target != null && <line x1={L} x2={W} y1={y(target)} y2={y(target)} stroke={C.ink} strokeWidth={1.5} strokeDasharray="3 4" />}
      {days.length <= 7
        ? days.map(({ day }, i) => <text key={day} x={x(i)} y={h + 16} textAnchor="middle" style={axisText}>{keyToDate(day).toLocaleDateString(undefined, { weekday: "narrow" })}</text>)
        : <><text x={L} y={h + 16} style={axisText}>{fmtShort(keyToDate(days[0].day))}</text><text x={W} y={h + 16} textAnchor="end" style={axisText}>Today</text></>}
    </svg>
  );
}
