// Peak — the "This week" group on Today: week strip, Mon–Sun agenda, status row
// and consistency line. Planned is a ghost outline behind chalk actuals. With no
// plan it is one quiet sentence; nothing is pre-filled or faked.

import { usePeak } from "../store";
import { C } from "../theme";
import { GhostButton, Row, Section, StatusRow, labelStyle, nums, proseStyle } from "./ui";
import { ROUTINE_BY_ID } from "../data/routines";
import type { WeekDayStatus, WeekStatus } from "../engine/weeklyPlan";
import type { RoutineDef, WeeklyPlanItem } from "../types";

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

export function WeeklyAgenda({ week }: { week: WeekStatus }) {
  const s = usePeak();
  const { consistency, routines } = s.data;

  if (!week.hasPlan) {
    return (
      <Section name="This week">
        <p style={{ ...proseStyle, marginTop: 0 }}>Your week shows up here once it has a plan.</p>
      </Section>
    );
  }

  const missed = week.days.filter((d) => d.kind === "missed").length;
  const aside = week.onPlanRate != null
    ? `${Math.round(week.onPlanRate * 100)}% on plan`
    : `${week.doneCount} of ${week.planCount} done`;

  return (
    <Section name="This week" aside={aside}>
      <WeekStrip days={week.days} />

      <div style={{ marginTop: 20 }}>
        {week.days.map((d) => {
          // Only past/today planned days can be ticked by hand, never a future day.
          const clickable = !d.isRest && !d.loggedSession && (d.isPast || d.isToday);
          return (
            <Row key={d.dateKey} current={d.isToday} onClick={clickable ? () => s.toggleDayDone(d.dateKey) : undefined}>
              <span style={{ ...nums, width: 48, flexShrink: 0, color: d.isToday ? C.ink : C.inkWorn, fontWeight: d.isToday ? 600 : 400 }}>
                {d.dayShort} {d.dateLabel.split(" ")[1]}
              </span>
              <div style={{ flex: 1, minWidth: 0, padding: "6px 0" }}>
                {d.isRest ? (
                  <span style={{ color: C.inkWorn }}>Rest</span>
                ) : (
                  d.items.map((it) => {
                    const r = resolvePlanItem(it, routines);
                    return (
                      <div key={it.id} style={{ fontWeight: d.isToday ? 600 : 400 }}>
                        {r.title}
                        {r.detail && <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 400, color: C.inkWorn }}>{r.detail}</span>}
                      </div>
                    );
                  })
                )}
              </div>
              {clickable ? (
                // No onClick of its own: the click bubbles to the Row, which toggles once.
                <button
                  className="pk-press"
                  aria-label={`${d.dayShort} done`}
                  aria-pressed={d.done}
                  style={{ width: 24, height: 24, padding: 0, flexShrink: 0, borderRadius: 4, border: `1.5px solid ${d.done ? "transparent" : C.ghost}`, background: "transparent", color: C.ink, fontSize: 14, cursor: "pointer" }}
                >
                  {d.done ? "✓" : ""}
                </button>
              ) : (
                d.done && <span aria-label="done" style={{ width: 24, flexShrink: 0, textAlign: "center", fontSize: 14 }}>✓</span>
              )}
            </Row>
          );
        })}
      </div>

      <div style={{ marginTop: 12 }}>
        <StatusRow
          label="Training"
          value={`${week.doneCount} of ${week.planCount} days`}
          tone={missed ? C.caution : C.positive}
          word={missed ? `${missed} missed` : week.doneCount === week.planCount ? "done" : "on track"}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 4 }}>
        <span style={{ ...nums, ...labelStyle }}>
          Momentum {Math.round(consistency.momentum * 100)} · longest streak {consistency.longestStreakDays} · active {consistency.activeDaysTrailing28} of 28 days
        </span>
        <GhostButton onClick={() => s.openPlanEditor()}>Edit plan</GhostButton>
      </div>
    </Section>
  );
}

/** Seven columns: ghost outline planned, chalk fill done, cobalt outline today, dash rest. */
function WeekStrip({ days }: { days: WeekDayStatus[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
      {days.map((d) => (
        <div key={d.dateKey} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div style={{ height: 40, display: "flex", alignItems: "flex-end" }}>
            {d.isRest ? (
              <div style={{ width: 12, height: 2, borderRadius: 1, background: C.ghost }} />
            ) : (
              <div style={{
                width: 20, height: d.items.length > 1 ? 40 : 28, borderRadius: 3, boxSizing: "border-box",
                background: d.done ? C.ink : "transparent",
                border: d.done ? "none" : `1.5px solid ${d.isToday ? C.accent : C.ghost}`,
              }} />
            )}
          </div>
          <span style={{ ...labelStyle, fontWeight: d.isToday ? 600 : 400, color: d.isToday ? C.ink : C.inkWorn }}>{d.dayLetter}</span>
        </div>
      ))}
    </div>
  );
}
