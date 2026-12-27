// Peak — Today, on Food: the day against its targets, then its four meals.

import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { GhostButton, PrimaryButton, cardStyle, nums } from "../components/ui";
import { Icon, IconButton } from "../components/Icon";
import { MealArt, Ring } from "../components/Art";
import { LinkRow, RowText, plain } from "../components/list";
import { fmtDay } from "../components/feed/format";
import { MACRO_COLOR, MacroRing } from "../viz/MacroRing";
import { FROM_AGE, MACROS, MEALS, addDays, amountText, mealAt, targetsOf, totals } from "../engine/food";
import { foodWeek, leadOf } from "../engine/today";
import { keyToDate } from "../engine/feed";
import { localDayKey } from "../utils/date";
import { DayColumn, dayName } from "./Train";
import type { Macros, MealId } from "../types";

/** A day's name, or its date once that says more. */
const dayTitle = (day: string, today: string) => (day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : fmtDay(keyToDate(day).getTime()));

/** The same strip of days as Train's, each a ring as full as that day was, with a way to the weeks before. */
export function FoodWeek() {
  const s = usePeak(), { data } = s, today = localDayKey(), day = s.foodDay ?? today;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `today` stands in for now
  const days = useMemo(() => foodWeek(data, day, new Date()), [data, day, today]);
  const go = (to: string) => s.set({ foodDay: to >= today ? null : to });
  const unit = leadOf(data) === "protein" ? "grams of protein" : "calories";
  const arrow = (name: "back" | "right", label: string, by: number) => (
    <button type="button" className="pk-press" aria-label={label} onClick={() => go(addDays(day, by))}
      style={{ ...plain, position: "absolute", top: 0, bottom: 0, [name === "back" ? "left" : "right"]: 0, display: "flex", alignItems: "center", justifyContent: name === "back" ? "flex-start" : "flex-end", width: 24, paddingTop: 24, color: C.inkWorn }}><Icon name={name} size={18} /></button>
  );
  return (
    <>
      {days.map((d) => (
        <DayColumn key={d.day} letter={dayName(d.day)[0]} today={d.day === today} on={d.day === day} disabled={d.day > today} onClick={() => go(d.day)}
          label={`${dayName(d.day)}${d.day === today ? ", today" : ""}: ${Math.round(d.eaten).toLocaleString()} ${unit}`}>
          <svg width="36" height="36" viewBox="0 0 36 36" style={{ display: "block" }}><Ring at={18} r={14} w={4.5} share={d.share} color={MACRO_COLOR.carbs} /></svg>
        </DayColumn>
      ))}
      {arrow("back", "Week before", -7)}
      {days[6].day < today && arrow("right", "Week after", 7)}
    </>
  );
}

/** A day as a ring, and beside it how much of each macro. The coach's chat shows it too. */
export function Eaten({ eaten, targets, lead }: { eaten: Macros; targets: Macros | null; lead: "kcal" | "protein" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 22 }}>
      <MacroRing eaten={eaten} target={targets?.[lead]} lead={lead} size={lead === "protein" ? 168 : 126} />
      {lead === "kcal" && (
        <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 11 }}>
          {MACROS.map(([id, name]) => (
            <div key={id} style={nums}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14, lineHeight: "20px" }}>
                <span style={{ color: C.inkDust }}>{name}</span>
                <span style={{ whiteSpace: "nowrap" }}><b style={{ fontWeight: 600 }}>{Math.round(eaten[id])}</b><span style={{ color: C.inkWorn }}>{targets ? ` / ${targets[id]}` : ""} g</span></span>
              </div>
              <div style={{ height: 5, marginTop: 3, borderRadius: 3, background: targets ? C.field : "none", overflow: "hidden" }}>
                <div style={{ width: targets ? `${Math.min(100, (eaten[id] / Math.max(1, targets[id])) * 100)}%` : eaten[id] ? 24 : 0, height: 5, borderRadius: 3, background: MACRO_COLOR[id] }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Food() {
  const s = usePeak(), { data } = s;
  const today = localDayKey(), day = s.foodDay ?? today;
  const lead = leadOf(data), { track } = data.foodPlan, unit = lead === "protein" ? " g" : "";
  const [open, setOpen] = useState<MealId | null>(null);
  const entries = useMemo(() => data.foodLog.filter((e) => e.day === day), [data.foodLog, day]);
  const eaten = totals(entries);
  // Today's targets, on any day: what they were back then isn't kept.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `today` stands in for now
  const targets = useMemo(() => (track === "none" ? null : targetsOf(data, new Date())), [data, today]);
  const build = data.biometric?.build;

  return (
    <>
      {day !== today && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "2px 0 0 12px" }}>
          <h2 style={{ margin: 0, fontSize: 20, lineHeight: "26px", fontWeight: 600, letterSpacing: "-0.01em" }}>{dayTitle(day, today)}</h2>
          <GhostButton onClick={() => s.set({ foodDay: null })}>Today</GhostButton>
        </div>
      )}
      <div style={{ padding: "8px 12px 0" }}><Eaten eaten={eaten} targets={targets} lead={lead} /></div>
      {track !== "none" && build && !build.bodyweightKg && build.ageYears >= FROM_AGE && (
        <GhostButton onClick={() => s.set({ measureOpen: true })} style={{ marginTop: 16, width: "100%", height: 44 }}>Add your weight for targets</GhostButton>
      )}

      <PrimaryButton style={{ marginTop: 14 }} onClick={() => s.set({ foodAdd: mealAt(new Date().getHours()) })}>Add food</PrimaryButton>

      <div style={{ ...cardStyle, marginTop: 10 }}>
        {MEALS.map(([meal, name], i) => {
          const had = entries.filter((e) => e.meal === meal), add = () => s.set({ foodAdd: meal });
          const shown = open === meal && had.length > 0;
          return (
            <section key={meal} style={{ position: "relative" }}>
              {i > 0 && <span aria-hidden style={{ position: "absolute", top: 0, left: 68, right: 0, height: 1, background: C.hair }} />}
              <div style={{ display: "flex", alignItems: "center", gap: 14, paddingRight: 18 }}>
                <button type="button" className="pk-press" aria-label={had.length ? `${name}, ${Math.round(totals(had)[lead]).toLocaleString()}${unit}` : `Add to ${name.toLowerCase()}`} aria-expanded={had.length ? shown : undefined}
                  onClick={() => (had.length ? setOpen(shown ? null : meal) : add())} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, minHeight: 60, padding: "0 0 0 12px" }}>
                  <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 44, height: 44, borderRadius: radius.lg, background: C.field }}><MealArt meal={meal} on={had.length > 0} /></span>
                  <RowText title={name} sub={had.map((e) => e.name.split(",")[0]).join(", ")} />
                  {had.length > 0 && <span style={{ ...nums, fontSize: 15 }}>{Math.round(totals(had)[lead]).toLocaleString()}{unit}</span>}
                </button>
                <IconButton name="plus" label={`Add to ${name.toLowerCase()}`} onClick={add} />
              </div>
              {shown && <div style={{ padding: "0 18px 8px 68px" }}>
                {had.map((e) => (
                  <button key={e.id} type="button" className="pk-press" onClick={() => s.set({ foodEdit: e.id })} style={{ ...plain, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 48 }}>
                    <RowText title={e.name} sub={amountText(e)} />
                    <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>{Math.round(e[lead]).toLocaleString()}{unit}</span>
                  </button>
                ))}
              </div>}
            </section>
          );
        })}
      </div>

      <div style={{ marginTop: 14, padding: "0 10px" }}>
        <LinkRow onClick={() => s.set({ foodPast: true })}>Averages and vitamins</LinkRow>
        <LinkRow onClick={() => s.set({ foodTargets: true })}>Targets</LinkRow>
      </div>
    </>
  );
}
