// Peak — HOME tab: your streak of weeks and this week's days, then the people you follow, or your own
// workouts until you follow someone.
import { usePeak } from "../store";
import { SCREEN_STYLE, STICKY_TOP, contentPad } from "./layoutPresets";
import { C } from "../theme";
import { GhostButton, nums } from "../components/ui";
import { CoachButton, IconDisc, WORKOUT_ICON } from "../components/Icon";
import { FeedList, PostEntry } from "../components/feed/FeedList";
import { computeWeekStatus, weekStreak, type WeekDayStatus } from "../engine";
import { planItemText } from "../engine/game";
import type { WorkoutType } from "../types";

export function Home() {
  const s = usePeak();
  const { data } = s;
  const now = new Date();
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, now);
  const weeks = weekStreak(data, now);
  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <h1 style={{ position: "absolute", width: 1, height: 1, margin: 0, overflow: "hidden", clipPath: "inset(50%)" }}>Home</h1>
        <div style={{ position: "sticky", top: STICKY_TOP, zIndex: 3, height: 44, marginBottom: -44, display: "flex", justifyContent: "flex-end", pointerEvents: "none" }}>
          <div style={{ pointerEvents: "auto" }}><CoachButton /></div>
        </div>

        {/* The right padding is the coach's room. */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 43px 0 0" }}>
          <Peak weeks={weeks} />
          <div style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
            {week.days.map((d) => {
              // One icon a day, the lifting first; Train shows the rest of a full day.
              const logged = data.sessions.filter((x) => x.localDay === d.dateKey);
              const did = logged.find((x) => x.type === "Gym") ?? logged[0];
              const item = d.items.find((x) => x.type === "Gym") ?? d.items[0];
              return <Day key={d.dateKey} d={d} type={did?.type ?? item?.type} title={did?.title ?? (item && planItemText(item, data.routines).title)} />;
            })}
          </div>
        </div>

        {!week.hasPlan && <GhostButton style={{ height: 44, marginTop: 12 }} onClick={() => s.openPlanEditor()}>Plan your week</GhostButton>}

        {s.following.length
          ? <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 12 }}>{s.following.map((p) => <PostEntry key={p.id} post={p} />)}</div>
          : <FeedList />}
      </div>
    </div>
  );
}

/** Weeks in a row, on a peak. Nothing kept yet is an outline, never a zero to feel bad about. */
function Peak({ weeks }: { weeks: number }) {
  const on = weeks > 0;
  return (
    <div role="img" aria-label={on ? `${weeks} ${weeks === 1 ? "week" : "weeks"} in a row` : "No full week yet"} style={{ flexShrink: 0, width: 46, textAlign: "center", fontSize: 13, lineHeight: "18px", color: C.inkDust }}>
      <svg viewBox="1.5 0 53 43" width="46" height="37" style={{ display: "block", marginBottom: 2 }}>
        <path d="M4 40L27 6L37 22.5L41 17L52 40Z" fill={on ? C.action : "none"} stroke={on ? C.action : C.ghost} strokeWidth={on ? 5 : 2} strokeLinejoin="round" />
        {on && <text x="28" y="36" textAnchor="middle" fontSize={weeks > 99 ? 16 : 22} fontWeight="700" fill={C.onAction}>{weeks}</text>}
      </svg>
      {weeks === 1 ? "week" : "weeks"}
    </div>
  );
}

/** The day's letter over its disc, as on Train's week: coral done, teal planned, a dash for rest. */
function Day({ d, type, title }: { d: WeekDayStatus; type?: WorkoutType; title?: string }) {
  const done = d.done || d.loggedSession;
  return (
    <div style={{ ...nums, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontSize: 13, lineHeight: "18px", color: d.isToday ? C.ink : C.inkDust, fontWeight: d.isToday ? 700 : 430 }}>
      <span aria-hidden>{d.dayLetter}</span>
      <span role="img" aria-label={`${d.dayShort}${d.isToday ? ", today" : ""}: ${type ? `${title}, ${done ? "done" : d.isPast ? "missed" : "planned"}` : "rest"}`} style={{ display: "grid", placeItems: "center", height: 30 }}>
        {type ? <IconDisc name={WORKOUT_ICON[type]} size={30} done={done} /> : <span style={{ width: 8, height: 1.25, background: C.ghost }} />}
      </span>
    </div>
  );
}
