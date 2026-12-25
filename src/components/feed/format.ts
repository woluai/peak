// Peak — turns the feed's canonical numbers into the words and units on screen.

import type { RawMeasurement, UnitSystem } from "../../types";
import { topOf, type Best, type FeedStat, type LadderSet, type Note, type SessionItem } from "../../engine/feed";
import { carryUnit, cmToDisplay, distanceUnit, fmtClock, kgToDisplay, KM_PER_MI, kmToDisplay, lengthUnit, loadToDisplay, metersToLengthDisplay, mToCarry, weightUnit } from "../../units";
import { DISTANCES } from "../../engine/run";
import type { SessionSetRow } from "../../engine/sessionDetail";

import type { ReactNode } from "react";
export type Figure = { value: string; unit?: string };
/** A figure whose value can be a drawn mark, like a rank letter. */
export type StatFigure = { value: ReactNode; unit?: string };

/** "1 set", "1,204 sets" */
export const count = (n: number, word: string): string => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

const LONG_AGO = 300 * 86_400_000;
/** "Dec 8", with its year once that could be mistaken for a nearer one. */
export const fmtShort = (at: string | number | Date): string => {
  const d = new Date(at);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(Math.abs(Date.now() - d.getTime()) > LONG_AGO ? { year: "numeric" } : {}) });
};
/** "Thu Dec 17" */
export const fmtDay = (at: string | number): string => `${new Date(at).toLocaleDateString(undefined, { weekday: "short" })} ${fmtShort(at)}`;
/** "Thu Dec 17 · 07:00" */
export const fmtWhen = (at: string | number): string =>
  `${fmtDay(at)} · ${new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

/** "40 min", "1 h 20" — durations are written for humans. */
export function figMin(min: number): Figure {
  const m = Math.round(min);
  if (m < 60) return { value: String(m), unit: "min" };
  return { value: `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}` };
}

/** Two decimals, for a distance the phone measured. */
export const figFar = (m: number, sys: UnitSystem): Figure => ({ value: kmToDisplay(m / 1000, sys, 2).toFixed(2), unit: distanceUnit(sys) });
/** Up and down, in metres or feet. */
export const climbToDisplay = (m: number, sys: UnitSystem): number => (sys === "imperial" ? m / 0.3048 : m);
export const figClimb = (m: number, sys: UnitSystem): Figure => ({ value: Math.round(climbToDisplay(m, sys)).toLocaleString(), unit: sys === "imperial" ? "ft" : "m" });
export const distanceName = (m: number): string => DISTANCES.find((x) => x.m === m)?.name ?? `${Math.round(m)}\u00a0m`;
export const figKm = (km: number, sys: UnitSystem): Figure => ({ value: kmToDisplay(km, sys, 1).toFixed(1), unit: distanceUnit(sys) });

const perUnit = (secPerKm: number, sys: UnitSystem): number => (sys === "imperial" ? secPerKm * KM_PER_MI : secPerKm);
export const figPace = (secPerKm: number, sys: UnitSystem): Figure => ({ value: fmtClock(perUnit(secPerKm, sys)), unit: `/${distanceUnit(sys)}` });

export const figKg = (kg: number, sys: UnitSystem, dp = 0): Figure => ({ value: kgToDisplay(kg, sys, dp).toLocaleString(), unit: weightUnit(sys) });

export const figLoad = (kg: number, sys: UnitSystem): Figure => ({ value: loadToDisplay(kg, sys).toLocaleString(), unit: weightUnit(sys) });

/** A charted number in the unit on screen: where it sits on the axis, and how it's written. */
export type Axis = { of: (v: number) => number; fig: (shown: number) => Figure; clock?: boolean; lower?: boolean /* less is better */ };
export function axisOf(unit: "kg" | "reps" | "sec" | "m" | "km" | "pace" | "cm" | "%", sys: UnitSystem): Axis {
  const plain = (unit: string, dp = 1) => (v: number): Figure => ({ value: (Math.round(v * 10 ** dp) / 10 ** dp).toLocaleString(), unit });
  switch (unit) {
    case "kg": return { of: (v) => kgToDisplay(v, sys, 1), fig: plain(weightUnit(sys)) };
    case "reps": return { of: (v) => v, fig: (v) => ({ value: String(Math.round(v)), unit: Math.round(v) === 1 ? "rep" : "reps" }) };
    case "sec": return { of: (v) => v, fig: (v) => ({ value: fmtClock(v) }), clock: true };
    case "m": return { of: (v) => mToCarry(v, sys), fig: plain(carryUnit(sys)) };
    case "km": return { of: (v) => kmToDisplay(v, sys, 1), fig: plain(distanceUnit(sys)) };
    case "pace": return { of: (v) => perUnit(v, sys), fig: (v) => ({ value: fmtClock(v), unit: `/${distanceUnit(sys)}` }), clock: true, lower: true };
    case "cm": return { of: (v) => cmToDisplay(v, sys, 1), fig: plain(lengthUnit(sys)) };
    case "%": return { of: (v) => v, fig: plain("%") };
  }
}

export const joinFig = (f: Figure): string => (f.unit ? `${f.value}${f.unit === "%" ? "" : "\u00a0"}${f.unit}` : f.value);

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

/** What one set was, whatever kind it is. `m` and `sec` belong to carries, holds and cardio. */
export type AnySet = LadderSet & { sec?: number; m?: number };
/** "80 kg × 6", "BW × 8", "BW+10 kg × 5", "BW−20 kg × 8", "12 reps", "1:30", "20 kg for 0:45", "40 kg over 50 m", "5.0 km in 24:30". */
export function setLabel(set: AnySet, bodyweight: boolean, sys: UnitSystem, perArm = false): string {
  const w = set.kg ? joinFig(figLoad(Math.abs(set.kg), sys)) : null;
  const load = !w ? null : `${set.kg! < 0 ? "BW−" : bodyweight ? "BW+" : ""}${w}${perArm ? "/arm" : ""}`;
  if (set.reps > 0) return load ? `${load} × ${set.reps}` : bodyweight ? `BW × ${set.reps}` : count(set.reps, "rep");
  const far = !set.m ? null : set.sec ? joinFig(figKm(set.m / 1000, sys)) : `${mToCarry(set.m, sys)}\u00a0${carryUnit(sys)}`;
  if (far) return set.sec ? `${far} in ${fmtClock(set.sec)}` : load ? `${load} over ${far}` : far;
  return set.sec ? (load ? `${load} for ${fmtClock(set.sec)}` : fmtClock(set.sec)) : load ?? "–";
}

/** Every set of an exercise in one line, a repeated load written once: "75 kg × 8, 7, 7 · 60 kg × 12". */
export function setsLine(sets: SessionSetRow[], sys: UnitSystem, perArm = false): string {
  const label = (s: SessionSetRow) => setLabel({ kg: s.weightKg, reps: s.reps, sec: s.sec, m: s.m }, s.bodyweight, sys, perArm);
  const runs: SessionSetRow[][] = [];
  for (const s of sets) {
    const run = runs[runs.length - 1];
    if (run && s.reps > 0 && run[0].reps > 0 && (run[0].weightKg ?? 0) === (s.weightKg ?? 0)) run.push(s);
    else runs.push([s]);
  }
  // Without a load the word comes last: "12, 10, 9 reps".
  return runs.map(([a, ...more]) => (more.length && / reps?$/.test(label(a)) ? `${[a, ...more].map((s) => s.reps).join(", ")} reps` : [label(a), ...more.map((s) => s.reps)].join(", "))).join(" · ");
}

const kg = (v: number, sys: UnitSystem) => joinFig(figKg(v, sys, 1));
const km = (v: number, sys: UnitSystem) => joinFig(figKm(v, sys));
const pace = (v: number, sys: UnitSystem) => joinFig(figPace(v, sys));

const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
export function bestLine(b: Best, sys: UnitSystem): string {
  switch (b.kind) {
    case "est1rm": return `${b.name}: best est. 1RM ${kg(b.kg, sys)}, up from ${kg(b.prevKg, sys)}`;
    case "reps": return `${b.name}: best set ${b.reps} reps, up from ${b.prevReps}`;
    case "hold": return `${b.name}: longest hold ${fmtClock(b.sec)}, up from ${fmtClock(b.prevSec)}`;
    case "longest": return `Longest ${b.noun} so far: ${km(b.km, sys)}, up from ${km(b.prevKm, sys)}`;
    case "longestTime": return `Longest ${b.noun} so far: ${joinFig(figMin(b.min))}, up from ${joinFig(figMin(b.prevMin))}`;
    case "fastest": return `Fastest ${b.noun} so far: ${pace(b.secPerKm, sys)}, was ${pace(b.prevSecPerKm, sys)}`;
    case "stretch": return `Fastest ${lower(distanceName(b.m))} so far: ${fmtClock(b.sec)}, was ${fmtClock(b.prevSec)}`;
  }
}

/** The one number a post leads with, and the stats left for the small row under it. */
export function heroOf(item: SessionItem, sys: UnitSystem): { fig: Figure; label?: string; rest: FeedStat[] } | null {
  const { stats, best, summary: { exercises } } = item;
  if (item.visual?.kind === "gym") {
    // The lift that set the record, else the first one done. An exercise can be entered twice.
    const lifts = exercises.filter((e) => e.log === "reps" && e.sets.length);
    const lift = lifts.find((e) => best && "name" in best && e.name === best.name) ?? lifts[0];
    const sets = exercises.filter((e) => e.exerciseId === lift.exerciseId).flatMap((e) => e.sets);
    const bodyweight = lift.sets[0]?.bodyweight ?? false;
    const top = topOf(sets.map((s) => ({ kg: s.weightKg, reps: s.reps })), bodyweight);
    const load = top.kg ? figLoad(Math.abs(top.kg), sys) : null;
    const fig = load ? { value: `${top.kg! < 0 ? "−" : bodyweight ? "+" : ""}${load.value}`, unit: `${load.unit} × ${top.reps}` } : { value: String(top.reps), unit: "reps" };
    return { fig, label: `${lift.name}, best set`, rest: stats };
  }
  const lead = stats.find((s) => s.unit === "km") ?? stats[0];
  return lead ? { fig: figStat(lead, sys), rest: stats.filter((s) => s !== lead) } : null;
}

/** A best as a title and how much it moved. `by` is null when the gain rounds to nothing. */
export function recordOf(b: Best, sys: UnitSystem): { title: string; by: string | null } {
  switch (b.kind) {
    case "est1rm": return { title: `Best ${b.name} so far`, by: `est. 1RM up ${kg(b.kg - b.prevKg, sys)}` };
    case "reps": { const n = b.reps - b.prevReps; return { title: `Best ${b.name} set so far`, by: `${n} more ${n === 1 ? "rep" : "reps"}` }; }
    case "hold": return { title: `Longest ${b.name} so far`, by: `${fmtClock(b.sec - b.prevSec)} longer` };
    case "longest": { const f = figKm(b.km - b.prevKm, sys); return { title: `Longest ${b.noun} so far`, by: Number(f.value) ? `${joinFig(f)} farther` : null }; }
    case "longestTime": return { title: `Longest ${b.noun} so far`, by: `${joinFig(figMin(b.min - b.prevMin))} longer` };
    case "fastest": return { title: `Fastest ${b.noun} so far`, by: `${Math.round(perUnit(b.prevSecPerKm - b.secPerKm, sys))}\u00a0s/${distanceUnit(sys)} faster` };
    case "stretch": return { title: `Fastest ${lower(distanceName(b.m))} so far`, by: `${fmtClock(b.sec)}, ${Math.round(b.prevSec - b.sec)}\u00a0s faster` };
  }
}

/** "Priya, Theo and 12 others liked this". */
export function likedLine(names: string[], total: number): string {
  const shown = names.slice(0, 2);
  const more = total - shown.length;
  if (!shown.length) return `${total} ${total === 1 ? "like" : "likes"}`;
  const who = more > 0 ? `${shown.join(", ")} and ${more} ${more === 1 ? "other" : "others"}` : shown.join(" and ");
  return `${who} liked this`;
}

export function noteLine(n: Note, sys: UnitSystem): string {
  switch (n.kind) {
    case "allUp": return `${n.name}: every set beat last time${n.reps === 1 ? " by a rep" : n.reps ? ` by ${n.reps} reps` : ""}.`;
    case "matched": return `${n.name}: matched last time.`;
    case "topSet": {
      const f = (s: LadderSet) => (n.bodyweight && !s.kg ? count(s.reps, "rep") : setLabel(s, n.bodyweight, sys));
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
    case "jump_height": return { value: String(metersToLengthDisplay(raw.height.value, sys)), unit: lengthUnit(sys) };
    case "reach_distance": return { value: String(metersToLengthDisplay(raw.distance.value, sys)), unit: lengthUnit(sys) };
    case "throw_distance": return { value: String(raw.distance.value), unit: "m" };
    case "sprint_time":
    case "agility_time": return { value: raw.duration.value.toFixed(2), unit: "s" };
  }
}
