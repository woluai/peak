// Peak's MuscleGroup → the 3D fit figure's muscle names (fit.js MUSCLE_NAMES), plus the
// figure's chalk-body colours. The figure's serratus and adductors have no Peak data
// and stay plain body.
import type { MuscleGroup } from "../../types";

export const FIG_MUSCLES: Record<MuscleGroup, string[]> = {
  chest: ["upperChest", "midChest", "lowerChest"],
  front_delt: ["frontDelts"],
  side_delt: ["sideDelts"],
  rear_delt: ["rearDelts"],
  biceps: ["biceps"],
  triceps: ["tricepsLateral", "tricepsLong"],
  forearms: ["forearmFlexors", "forearmExtensors"],
  lat: ["lats"],
  trap: ["upperTraps", "midTraps", "lowerTraps"],
  lower_back: ["lowerBack"],
  abs: ["upperAbs", "lowerAbs"],
  obliques: ["obliques"],
  glutes: ["gluteMax", "gluteMed"],
  quads: ["rectusFemoris", "outerQuad", "innerQuad"],
  hamstrings: ["hamstrings"],
  calves: ["calves"],
  tibialis: ["tibialis"],
};

// On the white body blue deepens with strength (light = starting, deep = your ceiling).
export const FIG_RAMP: [string, string, string] = ["#a5d7ff", "#5eaceb", "#2f6fae"];
export const FIG_BODY = "#f1eee8";
export const FIG_UNTESTED = "#bdb8b0";
export const FIG_LOOK = { body: FIG_BODY, ramp: FIG_RAMP, glow: 0, rim: 0.04, ghostColor: FIG_UNTESTED };

const mixHex = (a: string, b: string, t: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

/** The colour the figure's shader paints at this score (0–100): three stops blended by score. */
export const figColor = (s: number) =>
  s < 50 ? mixHex(FIG_RAMP[0], FIG_RAMP[1], s / 50) : mixHex(FIG_RAMP[1], FIG_RAMP[2], (s - 50) / 50);
