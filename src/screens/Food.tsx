// Peak — what you ate: the day against its targets, then each meal.

import { useMemo } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { GhostButton, PrimaryButton, Section, nums } from "../components/ui";
import { IconButton } from "../components/Icon";
import { LinkRow, RowText, plain } from "../components/list";
import { fmtDay } from "../components/feed/format";
import { MACRO_COLOR, MacroRing } from "../viz/MacroRing";
import { FROM_AGE, MACROS, MEALS, addDays, amountText, mealAt, targetsOf, totals } from "../engine/food";
import { keyToDate } from "../engine/feed";
import { localDayKey } from "../utils/date";
import { TopBar } from "./Train";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";

export function Food() {
  const s = usePeak(), { data } = s;
  const today = localDayKey(), day = s.foodDay ?? today;
  const { track } = data.foodPlan, lead = track === "protein" ? "protein" : "kcal", unit = lead === "protein" ? " g" : "";
  const entries = useMemo(() => data.foodLog.filter((e) => e.day === day), [data.foodLog, day]);
  const eaten = totals(entries);
  // Today's targets, on any day: what they were back then isn't kept.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `today` stands in for now
  const targets = useMemo(() => (track === "none" ? null : targetsOf(data, new Date())), [data, today]);
  const build = data.biometric?.build;
  const shift = (by: number) => { const to = addDays(day, by); s.set({ foodDay: to >= today ? null : to }); };
  const title = day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : fmtDay(keyToDate(day).getTime());

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <TopBar title={title}>
          <IconButton name="back" label="Day before" onClick={() => shift(-1)} style={{ margin: "-10px 0" }} />
          <IconButton name="right" label="Day after" disabled={day === today} onClick={() => shift(1)} style={{ margin: "-10px -4px -10px -12px" }} />
        </TopBar>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24, marginTop: 20 }}>
          <MacroRing eaten={eaten} target={targets?.[lead]} lead={lead} size={lead === "protein" ? 168 : undefined} />
          {lead === "kcal" && (
            <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 13 }}>
              {MACROS.map(([id, name]) => (
                <div key={id} style={nums}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 15, lineHeight: "20px" }}>
                    <span style={{ color: C.inkDust }}>{name}</span>
                    <span style={{ whiteSpace: "nowrap" }}><b style={{ fontWeight: 600 }}>{Math.round(eaten[id])}</b><span style={{ color: C.inkWorn }}>{targets ? ` / ${targets[id]}` : ""} g</span></span>
                  </div>
                  <div style={{ height: 5, marginTop: 5, borderRadius: 3, background: targets ? C.field : "none", overflow: "hidden" }}>
                    <div style={{ width: targets ? `${Math.min(100, (eaten[id] / Math.max(1, targets[id])) * 100)}%` : eaten[id] ? 24 : 0, height: 5, borderRadius: 3, background: MACRO_COLOR[id] }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {track !== "none" && build && !build.bodyweightKg && build.ageYears >= FROM_AGE && (
          <GhostButton onClick={() => s.set({ measureOpen: true })} style={{ marginTop: 20, width: "100%", height: 44 }}>Add your weight for targets</GhostButton>
        )}

        <PrimaryButton style={{ marginTop: 24 }} onClick={() => s.set({ foodAdd: mealAt(new Date().getHours()) })}>Add food</PrimaryButton>

        {MEALS.map(([meal, name], i) => {
          const had = entries.filter((e) => e.meal === meal);
          return (
            <Section key={meal} name={name} top={i ? 24 : 32} aside={<>
              {had.length > 0 && <span>{Math.round(totals(had)[lead]).toLocaleString()}{unit}</span>}
              <IconButton name="plus" label={`Add to ${name.toLowerCase()}`} onClick={() => s.set({ foodAdd: meal })} />
            </>}>
              {had.length > 0 && <div style={{ marginTop: -8 }}>
                {had.map((e) => (
                  <button key={e.id} type="button" className="pk-press" onClick={() => s.set({ foodEdit: e.id })} style={{ ...plain, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 52 }}>
                    <RowText title={e.name} sub={amountText(e)} />
                    <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>{Math.round(e[lead]).toLocaleString()}{unit}</span>
                  </button>
                ))}
              </div>}
            </Section>
          );
        })}

        <div style={{ marginTop: 28 }}>
          <LinkRow onClick={() => s.set({ foodPast: true })}>Averages and vitamins</LinkRow>
          <LinkRow onClick={() => s.set({ foodTargets: true })}>Targets</LinkRow>
        </div>
      </div>
    </div>
  );
}
