import { usePeak, type Tab } from "../store";
import { C } from "../theme";

// Four tabs, icon and word (DESIGN.md → Navigation). Logging is not a tab: Start
// lives on Today and a live session takes the whole screen.
// One single-weight line set, 1.5 stroke on a 24 grid; same paths as the mocks.
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" },
  { id: "plan", label: "Plan", icon: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 10h16M9 3v4M15 3v4" },
  { id: "stats", label: "Stats", icon: "M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.5 10.5h11M12 9v6M8.5 20.5 12 15l3.5 5.5" },
  { id: "coach", label: "Coach", icon: "M5 7h14M5 12h10M5 17h7" },
];

export function BottomNav() {
  const s = usePeak();
  if (!s.data.onboarded) return null;
  return (
    <nav
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        background: C.ground,
        display: "flex",
        padding: "10px 12px max(14px, env(safe-area-inset-bottom))",
        zIndex: 50,
      }}
    >
      {TABS.map((t) => {
        const on = s.tab === t.id;
        const col = on ? C.ink : C.inkWorn; // Worn Chalk: the 4.7:1 floor
        return (
          <button
            key={t.id}
            onClick={() => s.go(t.id)}
            aria-current={on ? "page" : undefined}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "4px 0", background: "none", border: "none", cursor: "pointer" }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <path d={t.icon} fill="none" stroke={col} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 11, fontWeight: on ? 600 : 500, color: col }}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
