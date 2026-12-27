import { useMemo, type ReactNode } from "react";
import { usePeak, type Tab } from "../store";
import { C } from "../theme";
import { CoachHead } from "./CoachHead";
import { Icon, initials } from "./Icon";
import { Ring } from "./Art";
import { MACRO_COLOR } from "../viz/MacroRing";
import { todayNumbers } from "../engine/today";
import { localDayKey } from "../utils/date";

// Four tabs, a picture and a word (DESIGN.md → Navigation). Today is two rings, the week's sessions around the
// day's food; the coach is its own face; You is your initials. A live workout takes the whole screen.
export function BottomNav() {
  const s = usePeak();
  return s.data.onboarded ? <Tabs /> : null;
}

function Tabs() {
  const s = usePeak(), { data } = s;
  const day = localDayKey();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for now
  const now = useMemo(() => todayNumbers(data, new Date()), [data, day]);

  const tab = (id: Tab, label: string, picture: ReactNode, said?: string) => {
    const on = s.tab === id;
    return (
      <button
        key={id}
        onClick={() => s.go(id)}
        aria-current={on ? "page" : undefined}
        aria-label={said}
        style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "4px 0", background: "none", border: "none", cursor: "pointer", pointerEvents: "auto", color: on ? C.ink : C.inkWorn }}
      >
        <span aria-hidden style={{ position: "relative", display: "grid", placeItems: "center", height: 34 }}>{picture}</span>
        <span style={{ fontSize: 12, lineHeight: "16px", fontWeight: 500 }}>{label}</span>
      </button>
    );
  };

  return (
    <nav
      className="pk-tabs"
      style={{
        position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 50, display: "flex", pointerEvents: "none",
        background: `linear-gradient(rgba(11,33,45,0), ${C.ground} 26px)`, // the page fades out under the tabs
        padding: "26px 12px max(16px, env(safe-area-inset-bottom))",
      }}
    >
      {tab("home", "Home", <Icon name="home" size={24} />)}
      {tab("today", "Today", (
        <svg width="34" height="34" viewBox="0 0 34 34" style={{ display: "block" }}>
          <Ring at={17} r={15} w={3.6} share={now.of ? now.done / now.of : 0} color={C.accent} />
          <Ring at={17} r={9.5} w={3.6} share={now.share} color={MACRO_COLOR.carbs} />
        </svg>
      ), `Today${now.of ? `, ${now.done} of ${now.of} sessions this week` : ""}`)}
      {tab("coach", "Coach", <>
        <CoachHead mood={s.coachNews ? "noticed" : "ready"} still={!s.coachNews} />
        {s.coachNews && <span style={{ position: "absolute", top: -1, right: -3, width: 12, height: 12, boxSizing: "border-box", border: `2px solid ${C.ground}`, borderRadius: 6, background: C.action }} />}
      </>, s.coachNews ? "Coach, one new message" : undefined)}
      {tab("you", "You", s.name
        ? <span style={{ width: 26, height: 26, borderRadius: 13, display: "grid", placeItems: "center", background: s.tab === "you" ? C.ink : C.overlay2, color: s.tab === "you" ? C.ground : C.focus, fontSize: 10, lineHeight: 1, fontWeight: 680 }}>{initials(s.name)}</span>
        : <Icon name="person" size={24} />)}
    </nav>
  );
}
