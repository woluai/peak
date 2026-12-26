// Peak — the line icons (24 grid, 1.5 stroke), a bare icon you can press, and the coach button that sits top right.
import type { CSSProperties, MouseEvent } from "react";
import { usePeak } from "../store";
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

const EYES = {
  ready: "M334 455C352.6 455 360.5 472.1 360.5 512C360.5 551.9 352.6 569 334 569C315.4 569 307.5 551.9 307.5 512C307.5 472.1 315.4 455 334 455ZM484 458C500.1 458 507 474.2 507 512C507 549.8 500.1 566 484 566C467.9 566 461 549.8 461 512C461 474.2 467.9 458 484 458Z",
  noticed: "M346 443C375.4 443 388 461.3 388 504C388 546.7 375.4 565 346 565C316.6 565 304 546.7 304 504C304 461.3 316.6 443 346 443ZM500 446C525.9 446 537 463.4 537 504C537 544.6 525.9 562 500 562C474.1 562 463 544.6 463 504C463 463.4 474.1 446 500 446Z",
};

/** The coach, in the cut for small sizes ("Coach head" in the Design app has the large one and more eyes). */
export function CoachHead({ eyes = "ready", size = 34 }: { eyes?: keyof typeof EYES; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="170 220 460 460" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <g transform="rotate(-4 400 460)">
        <path fill="#F2B384" d="M400 250C522 250 602 332 602 454C602 534 590 584 552 616C520 642 466 650 400 650C334 650 280 642 248 616C210 584 198 534 198 454C198 332 278 250 400 250Z" />
        <path fill="#1B191B" transform="translate(409 512) scale(1.14 1.06) translate(-409 -512)" d={EYES[eyes]} />
        <path fill="#3FA28F" stroke="#3FA28F" strokeWidth={18} strokeLinejoin="round" d="M231 326Q400 358 569 326C586 352 595 380 598 398Q400 432 202 398C205 380 214 352 231 326Z" />
      </g>
    </svg>
  );
}

/** The way to the coach, top right on every tab. Wide eyes and a dot mean the coach noticed something. */
export function CoachButton() {
  const s = usePeak();
  return (
    <button
      className="pk-press"
      onClick={() => s.set({ coachOpen: true, coachSeen: true })}
      aria-label={s.coachNews ? "Coach, one new message" : "Coach"}
      style={{ position: "relative", width: 44, height: 44, margin: "0 -7px 0 0", padding: 0, flexShrink: 0, display: "grid", placeItems: "center", border: "none", background: "none", color: C.ink, cursor: "pointer" }}
    >
      <CoachHead eyes={s.coachNews ? "noticed" : "ready"} />
      {s.coachNews && <span style={{ position: "absolute", top: 3, right: 2, width: 12, height: 12, boxSizing: "border-box", border: `2px solid ${C.ground}`, borderRadius: 6, background: C.action }} />}
    </button>
  );
}
