// Peak — the line icons (24 grid, 1.5 stroke), a bare icon you can press, and the coach's head.
import type { CSSProperties, MouseEvent } from "react";
import { C } from "../theme";
import type { WorkoutType } from "../types";

const PATHS = {
  home: "M4 11l8-6.5 8 6.5v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z",
  gym: "M7.5 5.5v13M16.5 5.5v13M3.5 9v6M20.5 9v6M7.5 12h9",
  food: "M7.5 4v16.5M4.5 4v4.5a3 3 0 0 0 6 0V4M16.5 20.5V4c-2.3 1.3-3.5 4.2-3.5 7.5 0 1.4.7 2 2 2h1.5",
  run: "M14.25 4a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0ZM4 17l5 1 .75-1.5M15 21v-4l-4-3 1-6M7 12V9l5-1 3 3 3 1",
  stretch: "M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.5 10.5h11M12 9v6M8.5 20.5 12 15l3.5 5.5",
  sport: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM4.5 9.5c5 .5 9.5 4 11 9.5M9 4.6c.5 5 4 9 10.8 9.4",
  coach: "M4 5h16v11h-9l-4.5 4v-4H4z",
  person: "M12 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5.5 19.5c.8-3 3.4-4.5 6.5-4.5s5.7 1.5 6.5 4.5",
  check: "M5.5 12.5l4.5 4.5 8.5-10",
  right: "M9.5 6l6 6-6 6",
  out: "M8 16l8-8M9.5 8H16v6.5",
  back: "M14.5 6l-6 6 6 6",
  plus: "M12 5.5v13M5.5 12h13",
  play: "M8 5.5v13l10.5-6.5z",
  close: "M7 7l10 10M17 7L7 17",
  pause: "M8.5 6v12M15.5 6v12",
  grip: "M6 9.5h12M6 14.5h12",
  up: "M12 19V5.5M6 11l6-6 6 6",
  timer: "M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10v3.5M9.5 3.5h5",
  route: "M6 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM18 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16",
  target: "M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3",
  layers: "M12 4.5l8.5 4.5-8.5 4.5L3.5 9zM4 13.5l8 4.3 8-4.3",
  lock: "M6.5 11h11v8.5h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  search: "M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15 15l5 5",
  sliders: "M4 8h7.5M16.5 8H20M4 16h3.5M12.5 16H20M14 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM10 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  down: "M7 10l5 5 5-5",
  edit: "M5 19l.8-3.4L15.4 6a1.7 1.7 0 0 1 2.4 0l.2.2a1.7 1.7 0 0 1 0 2.4L8.4 18.2zM13.7 7.7l2.6 2.6",
  info: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 11.2v4.6M12 8.2v.1",
  camera: "M9 5.5h6l1.5 2.5H19A1.5 1.5 0 0 1 20.5 9.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V9.5A1.5 1.5 0 0 1 5 8h2.5zM12 9.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z",
  file: "M13.5 3.5H8A1.5 1.5 0 0 0 6.5 5v14A1.5 1.5 0 0 0 8 20.5h8a1.5 1.5 0 0 0 1.5-1.5V7.5zM13.5 3.5v4h4",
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

/** A bare icon you can press: 44 px to the finger, but only the icon's own size in the layout. */
export const IconButton = ({ name, label, onClick, size = 22, disabled, style }: { name: IconName; label: string; onClick: (e: MouseEvent<HTMLButtonElement>) => void; size?: number; disabled?: boolean; style?: CSSProperties }) => (
  <button type="button" className="pk-press" aria-label={label} disabled={disabled} onClick={onClick} style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 44, height: 44, margin: "-10px -11px", padding: 0, border: "none", background: "none", color: disabled ? C.ghost : C.inkDust, cursor: disabled ? "default" : "pointer", ...style }}>
    <Icon name={name} size={size} />
  </button>
);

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
