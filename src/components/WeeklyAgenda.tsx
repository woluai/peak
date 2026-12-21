// Peak — the "This week" group on Today: three totals, seven day columns and the
// training status row. Planned is a ghost outline, done is chalk. With no plan
// and nothing logged it is one quiet sentence; nothing is pre-filled or faked.

import { C } from "../theme";
import { Section, StatusRow, proseStyle } from "./ui";
import { DayColumns, Stats } from "./feed/visuals";
import { figKm, figMin } from "./feed/format";
import { weekTotals, mondayKey } from "../engine/feed";
import { ROUTINE_BY_ID } from "../data/routines";
import type { WeekStatus } from "../engine/weeklyPlan";
import type { RoutineDef, Session, UnitSystem, WeeklyPlanItem } from "../types";

/** A plan item's live display: routine names and exercise counts stay fresh;
 *  renamed or deleted routines fall back to the stored title. */
export function resolvePlanItem(item: WeeklyPlanItem, routines: RoutineDef[]): { title: string; detail?: string } {
  if (item.routineId) {
    const r = ROUTINE_BY_ID[item.routineId] ?? routines.find((x) => x.id === item.routineId);
    if (r) {
      const n = r.exercises.length;
      return { title: r.name, detail: `${n} exercise${n === 1 ? "" : "s"}` };
    }
  }
  return { title: item.title, detail: item.detail };
}

export function ThisWeek({ week, sessions, sys }: { week: WeekStatus; sessions: Session[]; sys: UnitSystem }) {
  const totals = weekTotals(sessions, mondayKey(week.days[0].dateKey));
  const range = week.weekRangeLabel;

  if (!week.hasPlan && totals.sessions === 0) {
    return (
      <Section name="This week" aside={range} top={32}>
        <p style={{ ...proseStyle, marginTop: 0 }}>Nothing logged this week yet.</p>
      </Section>
    );
  }

  const missed = week.days.filter((d) => d.kind === "missed").length;
  return (
    <Section name="This week" aside={range} top={32}>
      <Stats
        items={[
          { label: "Sessions", value: week.planCount ? `${week.doneCount} of ${week.planCount}` : String(totals.sessions) },
          { label: "Time", ...figMin(totals.minutes) },
          ...(totals.km > 0 ? [{ label: "Distance", ...figKm(totals.km, sys) }] : []),
        ]}
      />
      <div style={{ marginTop: 4 }}>
        <DayColumns
          days={week.days.map((d, i) => ({
            letter: d.dayLetter,
            isToday: d.isToday,
            minutes: totals.dayMinutes[i],
            state: totals.dayActive[i] || d.done ? "done" : d.isRest ? "rest" : d.isToday ? "today" : "planned",
          }))}
        />
      </div>
      {week.hasPlan && (
        <div style={{ marginTop: 12 }}>
          <StatusRow
            label="Training"
            value={`${week.doneCount} of ${week.planCount} planned days`}
            tone={missed ? C.caution : C.positive}
            word={missed ? `${missed} missed` : week.doneCount === week.planCount ? "done" : "on track"}
          />
        </div>
      )}
    </Section>
  );
}
