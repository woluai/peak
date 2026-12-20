// Peak — "Chalk on Iron" tokens (DESIGN.md): warm graphite ground, chalk ink, one
// cobalt accent that only means "you, now, your ceiling". Colour carries data
// (capability, fatigue, status), never decoration or category.
//
// The first block is the DESIGN.md palette. The legacy keys below it (mint, blue,
// card, inner, sub, muted…) are kept so every existing surface migrates at once;
// they map onto the same palette. New code should use the DESIGN.md names.
export const C = {
  // ── DESIGN.md palette ──
  ground: "#110f0d", // Graphite Ground: the screen
  raised: "#191714", // Raised Graphite: pinned bars, sheets, input cells
  overlay: "#211f1c", // Overlay Graphite: popovers, selected segment, body silhouette
  ink: "#eeebe5", // Chalk: primary text, done marks, primary buttons (16.1:1)
  inkDust: "#a8a49e", // Dusty Chalk: secondary text (7.7:1)
  inkWorn: "#807d77", // Worn Chalk: labels, axis text, "Previous" (4.7:1, the floor)
  ghost: "#45423e", // Iron Ghost: planned outlines, tracks, untested; never text
  fill: "rgba(238,235,229,0.05)", // Chalk Dust: quiet button and segment track
  hair: "rgba(238,235,229,0.08)", // hairline, only where an edge must exist
  accent: "#5eaceb", // Cobalt: you, now, your ceiling. Never an action colour.
  positive: "#6fb880",
  caution: "#de8f57",
  error: "#e8594f",

  // ── legacy keys, mapped onto the palette ──
  mint: "#6fb880", // was the "good" green → positive
  blue: "#5eaceb", // → accent
  orange: "#de8f57", // → caution
  red: "#e8594f", // → error
  redAlt: "#e8594f",

  screen: "#110f0d", // → ground
  card: "#191714", // → raised
  inner: "#110f0d", // inset panels sit on ground inside a raised surface
  innerAlt: "#110f0d",
  lockCard: "#191714",

  ink2: "#eeebe5",
  ink3: "#d8d4cd",
  sub: "#a8a49e", // → inkDust
  muted: "#807d77", // → inkWorn
  muted2: "#807d77", // was below the contrast floor; now inkWorn

  line: "rgba(238,235,229,0.08)",
  line2: "rgba(238,235,229,0.08)",
  line3: "rgba(238,235,229,0.06)",

  untested: "#45423e", // untested muscle fill → ghost
  silhouette: "#211f1c", // body silhouette under the muscles → overlay
} as const;

// One typeface. Numbers get tabular lining figures globally (styles.css), so the
// old monospace alias now points at Archivo too; there is no monospace in Peak.
export const sans = "'Archivo', -apple-system, system-ui, sans-serif";
export const mono = sans;

// Radius scale (DESIGN.md → Shapes): 4 cells/keycaps, 6 buttons/rows, 10 popovers,
// 14 window-level sheets. The pill survives only on toggles.
export const radius = { sm: 4, md: 6, lg: 10, xl: 10, xxl: 14, pill: 30 } as const;

// The No Glow Rule: these stay callable so old call sites compile, but draw nothing.
export const glow = {
  drop: (_c: string, _r = 9) => "none",
  box: (_c: string, _r = 14) => "none",
};

// Capability ramp (DESIGN.md → Data ramps): one cobalt hue, dark at "starting" to
// light at "your ceiling", stepped. Strength fills and capability marks only.
export const CAPABILITY_RAMP = ["#21303c", "#2a4b66", "#326893", "#4086bd", "#5eaceb", "#a5d7ff"] as const;
export function heat(s: number): string {
  const r = CAPABILITY_RAMP;
  return r[s >= 85 ? 5 : s >= 70 ? 4 : s >= 55 ? 3 : s >= 40 ? 2 : s >= 20 ? 1 : 0];
}

// Fatigue ramp: one clay hue for "worked" and recovery, never red.
export const FATIGUE_RAMP = ["#282320", "#3d2f25", "#5c3f2c", "#8a5634", "#b56a3e", "#d77e49"] as const;

import type { WorkoutType } from "./types";

// Workout types no longer own colours (DESIGN.md: no category colour); the record
// shape stays so callers keep working.
const NEUTRAL_TYPE = { color: C.ink, tagBg: C.fill };
export const WORKOUT_THEME: Record<WorkoutType, { color: string; tagBg: string }> = {
  Gym: NEUTRAL_TYPE,
  Cardio: NEUTRAL_TYPE,
  Sport: NEUTRAL_TYPE,
  Mobility: NEUTRAL_TYPE,
};

// Goal categories don't own colours either.
export function catColor(_cat: string): string {
  return C.ink;
}

/** Hex color (#rrggbb) + alpha → rgba() string. */
export const hexA = (hex: string, alpha: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};
