// Peak's MuscleGroup → the 3D fit figure's muscle names (fit.js MUSCLE_NAMES), plus the
// figure's pale-body colours. The figure's serratus and adductors have no Peak data
// and stay plain body.
import type { ExerciseDef, MuscleGroup, MuscleRegion } from "../../types";
import { regionWeightsForExercise, REGION_TO_GROUP } from "../../data/muscleRegions";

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

// On the white body coral deepens with strength (light = starting, deep = your ceiling).
export const FIG_RAMP: [string, string, string] = ["#F6D3C5", "#FF9C78", "#E0663D"];
export const FIG_BODY = "#E9F0EF";
export const FIG_UNTESTED = "#8FA6AC";
export const FIG_LOOK = { body: FIG_BODY, ramp: FIG_RAMP, glow: 0, rim: 0.04, ghostColor: FIG_UNTESTED };

const mixHex = (a: string, b: string, t: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

/** The colour the figure's shader paints at this score (0–100): three stops blended by score. */
export const figColor = (s: number) =>
  s < 50 ? mixHex(FIG_RAMP[0], FIG_RAMP[1], s / 50) : mixHex(FIG_RAMP[1], FIG_RAMP[2], (s - 50) / 50);

// Peak's muscle regions → the figure's muscles. Heads the figure doesn't draw apart share one; deep muscles
// (triceps medial head, deep core) have no skin to light.
const FIG_REGIONS: Partial<Record<MuscleRegion, string>> = {
  chest_upper: "upperChest", chest_mid: "midChest", chest_lower: "lowerChest",
  triceps_long: "tricepsLong", triceps_lateral: "tricepsLateral",
  biceps_long_head: "biceps", biceps_short_head: "biceps", biceps_brachialis: "biceps",
  lat_upper: "lats", lat_lower: "lats",
  trap_upper: "upperTraps", trap_mid: "midTraps", trap_lower: "lowerTraps",
  quads_rectus_femoris: "rectusFemoris", quads_vastus_lateralis: "outerQuad", quads_vastus_medialis: "innerQuad",
  hamstrings_lateral: "hamstrings", hamstrings_medial: "hamstrings",
  glutes_max_lower: "gluteMax", glutes_max_upper: "gluteMax", glutes_med_min: "gluteMed",
  abs_upper: "upperAbs", abs_lower: "lowerAbs",
  obliques_external: "obliques", obliques_internal: "obliques",
  forearms_flexors: "forearmFlexors", forearms_extensors: "forearmExtensors", forearms_brachioradialis: "forearmExtensors",
  calves_gastroc_medial: "calves", calves_gastroc_lateral: "calves", calves_soleus: "calves",
  front_delt: "frontDelts", side_delt: "sideDelts", rear_delt: "rearDelts", lower_back: "lowerBack", tibialis: "tibialis",
};

/** How hard an exercise works each of the figure's muscles (0–1), from the same split the "Muscles worked" list shows. */
export function liftHeat(ex: ExerciseDef): Record<string, number> {
  const work: Record<string, number> = {}, groupOf: Record<string, MuscleGroup> = {}, top: Partial<Record<MuscleGroup, number>> = {};
  for (const [region, w] of Object.entries(regionWeightsForExercise(ex)) as [MuscleRegion, number][]) {
    const m = FIG_REGIONS[region];
    if (!m) continue;
    const g = groupOf[m] = REGION_TO_GROUP[region];
    work[m] = (work[m] ?? 0) + w;
    top[g] = Math.max(top[g] ?? 0, work[m]);
  }
  const most = Math.max(...Object.values(ex.muscleWeights) as number[]);
  // The group's share of the lift sets the level and the head's share of its group shades it; the square root keeps assists visible.
  return Object.fromEntries(Object.entries(work).map(([m, w]) => [m, Math.sqrt((ex.muscleWeights[groupOf[m]]! / most) * (w / top[groupOf[m]]!))]));
}
