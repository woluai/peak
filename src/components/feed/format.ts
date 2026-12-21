// Peak — turns the feed's canonical numbers into the words and units on screen.

import type { RawMeasurement, UnitSystem } from "../../types";
import type { Best, FeedStat, LadderSet, Note } from "../../engine/feed";
import { distanceUnit, fmtClock, kgToDisplay, kmToDisplay, metersToLengthDisplay, lengthUnit, weightUnit, KM_PER_MI } from "../../units";

import type { ReactNode } from "react";
export type Figure = { value: string; unit?: string };
/** A figure whose value can be a drawn mark, like a rank letter. */
export type StatFigure = { value: ReactNode; unit?: string };

const month = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
/** "Dec 8" */
export const fmtShort = (at: string | Date): string => month(new Date(at));
/** "Thu Dec 17" */
export const fmtDay = (at: string): string => `${new Date(at).toLocaleDateString(undefined, { weekday: "short" })} ${fmtShort(at)}`;
/** "Thu Dec 17 · 07:00" */
export const fmtWhen = (at: string): string =>
  `${fmtDay(at)} · ${new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

/** "40 min", "1 h 20" — durations are written for humans. */
export function figMin(min: number): Figure {
  const m = Math.round(min);
  if (m < 60) return { value: String(m), unit: "min" };
  return { value: `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}` };
}

export const figKm = (km: number, sys: UnitSystem): Figure => ({ value: kmToDisplay(km, sys, 1).toFixed(1), unit: distanceUnit(sys) });

const perUnit = (secPerKm: number, sys: UnitSystem): number => (sys === "imperial" ? secPerKm * KM_PER_MI : secPerKm);
export const figPace = (secPerKm: number, sys: UnitSystem): Figure => ({ value: fmtClock(perUnit(secPerKm, sys)), unit: `/${distanceUnit(sys)}` });

export const figKg = (kg: number, sys: UnitSystem, dp = 0): Figure => ({ value: kgToDisplay(kg, sys, dp).toLocaleString(), unit: weightUnit(sys) });

export const joinFig = (f: Figure): string => (f.unit ? `${f.value}\u00a0${f.unit}` : f.value);

export function figStat(s: FeedStat, sys: UnitSystem): Figure {
  switch (s.unit) {
    case "min": return figMin(s.value);
    case "km": return figKm(s.value, sys);
    case "pace": return figPace(s.value, sys);
    case "kg": return figKg(s.value, sys);
    case "bpm": return { value: String(Math.round(s.value)), unit: "bpm" };
    case "count": return { value: String(s.value) };
  }
}

/** "80 kg × 6", "BW × 8", "BW+10 kg × 5", "12 reps". */
export function setLabel(set: LadderSet, bodyweight: boolean, sys: UnitSystem, perArm = false): string {
  const load = set.kg != null && set.kg > 0 ? joinFig(figKg(set.kg, sys, 1)) : null;
  if (bodyweight) return `${load ? `BW+${load}` : "BW"} × ${set.reps}`;
  return load ? `${load}${perArm ? "/arm" : ""} × ${set.reps}` : `${set.reps} reps`;
}

const kg = (v: number, sys: UnitSystem) => joinFig(figKg(v, sys, 1));
const km = (v: number, sys: UnitSystem) => joinFig(figKm(v, sys));
const pace = (v: number, sys: UnitSystem) => joinFig(figPace(v, sys));

export function bestLine(b: Best, sys: UnitSystem): string {
  switch (b.kind) {
    case "est1rm": return `${b.name}: best est. 1RM ${kg(b.kg, sys)}, up from ${kg(b.prevKg, sys)}`;
    case "reps": return `${b.name}: best set ${b.reps} reps, up from ${b.prevReps}`;
    case "longest": return `Longest ${b.noun} so far: ${km(b.km, sys)}, up from ${km(b.prevKm, sys)}`;
    case "longestTime": return `Longest ${b.noun} so far: ${joinFig(figMin(b.min))}, up from ${joinFig(figMin(b.prevMin))}`;
    case "fastest": return `Fastest ${b.noun} so far: ${pace(b.secPerKm, sys)}, was ${pace(b.prevSecPerKm, sys)}`;
  }
}

export function noteLine(n: Note, sys: UnitSystem): string {
  switch (n.kind) {
    case "allUp": return `${n.name}: every set beat last time${n.reps === 1 ? " by a rep" : n.reps ? ` by ${n.reps} reps` : ""}.`;
    case "matched": return `${n.name}: matched last time.`;
    case "topSet": {
      const f = (s: LadderSet) => (n.bodyweight && !s.kg ? `${s.reps} reps` : setLabel(s, n.bodyweight, sys));
      return `${n.name}: top set ${f(n.set)}, up from ${f(n.prev)}.`;
    }
    case "pace": {
      const d = Math.round(perUnit(n.diffSecPerKm, sys));
      if (d === 0) return `Same pace as your last ${n.noun}.`;
      return `${Math.abs(d)}\u00a0s/${distanceUnit(sys)} ${d < 0 ? "faster" : "slower"} than your last ${n.noun}.`;
    }
  }
}

/** A test result as it was captured. */
export function testFigure(raw: RawMeasurement, sys: UnitSystem): Figure {
  switch (raw.kind) {
    case "max_load": return { value: `${kgToDisplay(raw.load.value, sys, 1)} ${weightUnit(sys)} × ${raw.reps}` };
    case "rep_max": return { value: String(raw.reps), unit: "reps" };
    case "time_for_distance": return { value: fmtClock(raw.duration.value) };
    case "distance_in_time": return { value: String(raw.distance.value), unit: "m" };
    case "vo2_proxy": return { value: String(raw.vo2.value), unit: "ml/kg/min" };
    case "hold_duration":
    case "balance_hold": return { value: fmtClock(raw.duration.value) };
    case "rom": return { value: `${raw.angle.value}°` };
    case "composition": return { value: `${Math.round(raw.bodyFatPct.value * (raw.bodyFatPct.unit === "fraction01" ? 100 : 1))}%`, unit: "body fat" };
    case "jump_height": return { value: String(metersToLengthDisplay(raw.height.value, sys)), unit: lengthUnit(sys) };
    case "reach_distance": return { value: String(metersToLengthDisplay(raw.distance.value, sys)), unit: lengthUnit(sys) };
    case "throw_distance": return { value: String(raw.distance.value), unit: "m" };
    case "sprint_time":
    case "agility_time": return { value: raw.duration.value.toFixed(2), unit: "s" };
  }
}
