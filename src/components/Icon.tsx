// Peak — the line icons (24 grid, 1.5 stroke) and the coach button that sits top right.
import { usePeak } from "../store";
import { C } from "../theme";
import type { WorkoutType } from "../types";

const PATHS = {
  home: "M4 11l8-6.5 8 6.5v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z",
  gym: "M7.5 5.5v13M16.5 5.5v13M3.5 9v6M20.5 9v6M7.5 12h9",
  run: "M14.25 4a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0ZM4 17l5 1 .75-1.5M15 21v-4l-4-3 1-6M7 12V9l5-1 3 3 3 1",
  stretch: "M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.5 10.5h11M12 9v6M8.5 20.5 12 15l3.5 5.5",
  sport: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM4.5 9.5c5 .5 9.5 4 11 9.5M9 4.6c.5 5 4 9 10.8 9.4",
  coach: "M4 5h16v11h-9l-4.5 4v-4H4z",
  person: "M12 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5.5 19.5c.8-3 3.4-4.5 6.5-4.5s5.7 1.5 6.5 4.5",
  check: "M5.5 12.5l4.5 4.5 8.5-10",
  right: "M9.5 6l6 6-6 6",
  back: "M14.5 6l-6 6 6 6",
  plus: "M12 5.5v13M5.5 12h13",
  up: "M12 19V5.5M6 11l6-6 6 6",
  timer: "M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10v3.5M9.5 3.5h5",
  route: "M6 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM18 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16",
  heart: "M12 19.5S4.5 15 4.5 9.7A4 4 0 0 1 12 7.8a4 4 0 0 1 7.5 1.9C19.5 15 12 19.5 12 19.5Z",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, stroke = 1.5, fill }: { name: IconName; size?: number; stroke?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <path d={PATHS[name]} />
    </svg>
  );
}

export const WORKOUT_ICON: Record<WorkoutType, IconName> = { Gym: "gym", Cardio: "run", Mobility: "stretch", Sport: "sport" };

/** A round icon. `done` fills it coral. */
export function IconDisc({ name, size = 34, done, on }: { name: IconName; size?: number; done?: boolean; on?: boolean }) {
  return (
    <span style={{ width: size, height: size, borderRadius: size / 2, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: done ? C.accent : on ? C.overlay2 : C.overlay, color: done ? C.onAction : C.accent }}>
      <Icon name={name} size={Math.round(size * 0.56)} stroke={1.6} />
    </span>
  );
}

export const initials = (name: string): string => {
  const w = name.trim().split(/\s+/);
  return ((w[0]?.[0] ?? "") + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase();
};

/** The way to the coach, top right on every tab. The dot means the coach noticed something. */
export function CoachButton() {
  const s = usePeak();
  return (
    <button
      className="pk-press"
      onClick={() => s.set({ coachOpen: true, coachSeen: true })}
      aria-label={s.coachNews ? "Coach, one new message" : "Coach"}
      style={{ position: "relative", width: 44, height: 44, margin: "0 -11px 0 0", padding: 0, flexShrink: 0, display: "grid", placeItems: "center", border: "none", background: "none", color: C.ink, cursor: "pointer" }}
    >
      <Icon name="coach" size={23} />
      {s.coachNews && <span style={{ position: "absolute", top: 8, right: 8, width: 11, height: 11, boxSizing: "border-box", border: `2px solid ${C.ground}`, borderRadius: 6, background: C.action }} />}
    </button>
  );
}
