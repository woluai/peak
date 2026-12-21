// Peak — design tokens (DESIGN.md): flat dark teal, soft white ink, one coral. Coral
// is buttons and your own data; the six rank colours only ever mean a rank.
//
// The first block is the palette. The keys under "older names" map onto it so
// existing screens follow along; new code should use the first block.
const INK = "#F1F6F5", SOFT = "#9DB8BF", QUIET = "#86A2AB", GROUND = "#0B212D", PANEL = "#10303B", DISC = "#1D414E", RING = "#55747F", CORAL = "#FF9C78";
const GOOD = "#5CC79E", WARN = "#E9B65A", BAD = "#F2787A", LINE = "rgba(221,240,242,0.13)", FILL = "rgba(221,240,242,0.1)";

export const C = {
  ground: GROUND,      // the screen
  panel: PANEL,        // behind a picture: graphs, lifts, routes
  raised: "#12303C",   // sheets
  field: "#17333F",    // inputs, the selected day
  overlay: DISC,       // icon discs, popovers, selected segment
  overlay2: "#28505E", // a disc on a tinted row
  body: "#234A57",     // the figure where nothing worked
  easy: "#2C5A68",     // easy effort, and earlier efforts beside today's
  ink: INK,            // main text
  inkDust: SOFT,       // second line
  inkWorn: QUIET,      // labels, idle tabs
  ghost: RING,         // rings and dashes for what hasn't happened; never text
  fill: FILL,          // quiet button
  hair: LINE,          // hairlines and bar tracks
  action: "#FA8D64",   // the main button
  onAction: "#26110A", // text on coral
  accent: CORAL,       // your own data: lines, bars, done marks
  focus: "#DDF0F2",
  positive: GOOD,
  caution: WARN,
  error: BAD,

  // ── older names ──
  mint: GOOD,
  blue: CORAL,
  orange: WARN,
  red: BAD,
  redAlt: BAD,
  screen: GROUND,
  card: PANEL,
  inner: GROUND,
  innerAlt: GROUND,
  lockCard: PANEL,
  ink2: INK,
  ink3: "#D5E2E3",
  sub: SOFT,
  muted: QUIET,
  muted2: QUIET,
  line: LINE,
  line2: LINE,
  line3: LINE,
  untested: "#1B3B47",
  silhouette: "#234A57",
} as const;

// One typeface. Numbers get tabular lining figures globally (styles.css).
export const sans = "'Archivo', -apple-system, system-ui, sans-serif";
export const mono = sans;

// Corners: 8 cells, 12 buttons and rows, 14 selected areas, 24 sheets.
export const radius = { sm: 8, md: 12, lg: 14, xl: 14, xxl: 24, pill: 30 } as const;

// Nothing glows. These stay callable so old call sites compile, but draw nothing.
export const glow = {
  drop: (_c: string, _r = 9) => "none",
  box: (_c: string, _r = 14) => "none",
};

// Rank colours, E D C B A S: brighter is stronger, then gold for S. Any 0–100 score is drawn in the colour of its rank.
export const RANK_COLORS = ["#738A99", "#43A4BA", "#45C2AB", "#80DD8F", "#D6EA83", "#FFC645"] as const;
export const CAPABILITY_RAMP = RANK_COLORS;
export function heat(s: number): string {
  const r = CAPABILITY_RAMP;
  return r[s >= 85 ? 5 : s >= 70 ? 4 : s >= 55 ? 3 : s >= 40 ? 2 : s >= 20 ? 1 : 0];
}

// Work done and tiredness: from the plain body to full coral.
export const FATIGUE_RAMP = ["#234A57", "#4F5A5D", "#7B6B64", "#A77B6A", "#D38C71", "#FF9C78"] as const;

import type { WorkoutType } from "./types";

// Workout types no longer own colours (no category colour); the record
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
