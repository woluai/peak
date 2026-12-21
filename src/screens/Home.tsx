// Peak — HOME tab: your streak of weeks and this week's days, then the people you follow.
import { usePeak } from "../store";
import { SCREEN_STYLE, STICKY_TOP, contentPad } from "./layoutPresets";
import { C } from "../theme";
import { GhostButton, nums, proseStyle } from "../components/ui";
import { CoachButton, Icon } from "../components/Icon";
import { PostEntry } from "../components/feed/FeedList";
import { computeWeekStatus, weekStreak, type WeekDayStatus } from "../engine";
import { planItemText } from "../engine/game";

const heading = { margin: 0, fontSize: 16, lineHeight: "44px", fontWeight: 600, color: C.ink } as const;

export function Home() {
  const s = usePeak();
  const { data } = s;
  const now = new Date();
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, now);
  const weeks = weekStreak(data, now);
  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <div style={{ position: "sticky", top: STICKY_TOP, zIndex: 3, height: 44, display: "flex", justifyContent: "flex-end", pointerEvents: "none" }}>
          <div style={{ pointerEvents: "auto" }}><CoachButton /></div>
        </div>

        <h1 style={{ ...heading, marginTop: -44 }}>Your streak</h1>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 20, paddingBottom: 10 }}>
          <Peak weeks={weeks} />
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginRight: -4 }}>
            {week.days.map((d) => <Day key={d.dateKey} d={d} word={week.hasPlan ? wordFor(d, data.routines) : ""} />)}
          </div>
        </div>

        {!week.hasPlan && <GhostButton style={{ height: 44, margin: "6px 0 8px" }} onClick={() => s.openPlanEditor()}>Choose your training days</GhostButton>}

        <h2 style={{ ...heading, position: "sticky", top: STICKY_TOP, zIndex: 2, margin: "10px -24px 0", padding: "0 24px", background: C.ground }}>Following</h2>
        {s.following.length
          ? <div style={{ display: "flex", flexDirection: "column", gap: 34, marginTop: 8 }}>{s.following.map((p) => <PostEntry key={p.id} post={p} />)}</div>
          : <p style={{ ...proseStyle, marginTop: 4 }}>Workouts from people you follow will show up here. Following isn't ready yet; your own workouts are on You.</p>}
      </div>
    </div>
  );
}

/** Weeks in a row, on a peak. Nothing kept yet is an outline, never a zero to feel bad about. */
function Peak({ weeks }: { weeks: number }) {
  const on = weeks > 0;
  return (
    <div role="img" aria-label={on ? `${weeks} ${weeks === 1 ? "week" : "weeks"} in a row` : "No full week yet"} style={{ flexShrink: 0, textAlign: "center", fontSize: 13, lineHeight: "18px", color: C.inkDust }}>
      <svg viewBox="1.5 0 53 43" width="53" height="43" style={{ display: "block", marginBottom: 4 }}>
        <path d="M4 40L27 6L37 22.5L41 17L52 40Z" fill={on ? C.action : "none"} stroke={on ? C.action : C.ghost} strokeWidth={on ? 5 : 2} strokeLinejoin="round" />
        {on && <text x="28" y="36" textAnchor="middle" fontSize={weeks > 99 ? 15 : 20} fontWeight="700" fill={C.onAction}>{weeks}</text>}
      </svg>
      {weeks === 1 ? "week" : on ? "weeks" : "this week"}
    </div>
  );
}

function Day({ d, word }: { d: WeekDayStatus; word: string }) {
  const done = d.done || d.loggedSession;
  return (
    <div style={{ minWidth: 0, textAlign: "center", fontSize: 13, lineHeight: "18px", color: d.isToday ? C.ink : C.inkDust, fontWeight: d.isToday ? 600 : 430 }}>
      <span style={nums}>{d.dayLetter}</span>
      <span role="img" aria-label={done ? "done" : d.isRest ? "rest" : d.isPast ? "missed" : "planned"} style={{ display: "grid", placeItems: "center", height: 40 }}>
        {done
          ? <span style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 15, background: C.overlay, color: C.ink }}><Icon name="check" size={18} stroke={2} /></span>
          : d.isRest
            ? <span style={{ width: 8, height: 1.25, background: C.ghost }} />
            : <span style={{ width: 30, height: 30, borderRadius: 15, boxSizing: "border-box", border: `${d.isToday ? 1.75 : 1.25}px solid ${d.isToday ? C.ink : C.ghost}` }} />}
      </span>
      <span style={{ display: "block", overflow: "hidden", whiteSpace: "nowrap" }}>{word}</span>
    </div>
  );
}

/** One short word under a day: "Push", "Run", "Rest". */
function wordFor(d: WeekDayStatus, own: Parameters<typeof planItemText>[1]): string {
  if (!d.items.length) return "Rest";
  const item = d.items.find((x) => x.type === "Gym") ?? d.items[0]; // Train shows the rest of a full day
  if (item.type === "Cardio") return /\brun\b/i.test(item.title) ? "Run" : item.title.split(" ")[0].slice(0, 6);
  return planItemText(item, own).title.split(" ")[0].slice(0, 6);
}
