import { usePeak, type Tab } from "../store";
import { C } from "../theme";
import { Icon, initials, type IconName } from "./Icon";

// Four tabs, icon and word (DESIGN.md → Navigation). You is your initials. The coach is
// a chat, opened from the top right; a live workout takes the whole screen.
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "train", label: "Train", icon: "gym" },
  { id: "food", label: "Food", icon: "food" },
  { id: "you", label: "You", icon: "person" },
];

export function BottomNav() {
  const s = usePeak();
  if (!s.data.onboarded) return null;
  return (
    <nav
      style={{
        position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 50, display: "flex", pointerEvents: "none",
        background: `linear-gradient(rgba(11,33,45,0), ${C.ground} 26px)`, // the page fades out under the tabs
        padding: "26px 12px max(16px, env(safe-area-inset-bottom))",
      }}
    >
      {TABS.map((t) => {
        const on = s.tab === t.id;
        const me = t.id === "you" && s.data.name;
        return (
          <button
            key={t.id}
            onClick={() => s.go(t.id)}
            aria-current={on ? "page" : undefined}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "4px 0", background: "none", border: "none", cursor: "pointer", pointerEvents: "auto", color: on ? C.ink : C.inkWorn }}
          >
            {me
              ? <span aria-hidden style={{ width: 24, height: 24, margin: "-1px 0", borderRadius: 12, display: "grid", placeItems: "center", background: on ? C.ink : C.overlay2, color: on ? C.ground : C.focus, fontSize: 10, lineHeight: 1, fontWeight: 680 }}>{initials(me)}</span>
              : <Icon name={t.icon} />}
            <span style={{ fontSize: 12, lineHeight: "16px", fontWeight: 500 }}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
