// Peak — sets told to the coach in words, to look over and add. A model says what was lifted and on what; which of Peak's
// exercises that is gets decided here, so the right one's history, records and rank take it. PURE.

import type { LogEntryInput, LogSetInput } from "../engine/workoutDraft";
import type { Show } from "../screens/coachReplies";
import type { ExerciseDef, PeakData, UnitSystem } from "../types";
import { carryToM, loadToDisplay, mToCarry, weightToKg } from "../units";
import { equipmentLabel, fullName, gearFor, logKindOf, normalizeSearchText, rowsOf, usual, worked } from "./exerciseCatalog";
import { EXERCISES, EXERCISE_BY_ID } from "./exercises";
import { matchTitle } from "./hevy";
import { MOVEMENTS, movementOf } from "./movements";

const GEARED = new Set<string>(["barbell", "dumbbell", "kettlebell", "cable", "machine"]);
/** "Bench Press (Barbell, Dumbbell, Machine, Smith machine)", and every other one with what it's done with, unless its name says. */
const NAMES = rowsOf(EXERCISES.filter((e) => logKindOf(e) !== "cardio")).map(({ name, of: [{ id, equipment }] }) => {
  const gear = movementOf(id)?.gear.map(([, label]) => label) ?? (GEARED.has(equipment) && !name.toLowerCase().includes(equipment) ? [equipmentLabel(equipment)] : []);
  return gear.length ? `${name} (${gear.join(", ")})` : name;
}).join("; ");
const GEAR = /\b(barbell|dumbbell|kettlebell|cable|machine|smith|ez|pec deck|military)\b/;

/** What the coach is told about it. */
export const LIFTS = `Sets to add
This is for sets they already did: they say so, and give the numbers. A plan, a target or a question about a lift gets a normal answer, without JSON. When the reps or a weight are missing, ask for them.
Write one short sentence, then this JSON on its own line, and nothing after it:
{"lifts":[{"exercise":string,"sets":[{"weight":number,"reps":number}]}]}
Peak shows it as a card, where they check it and add it to their workout. So don't repeat its numbers, and never say it's logged.
- "exercise": its name from the list below. Where the list has equipment in brackets, give the one they said, as in "Bench Press (Dumbbell)". Each has its own records, so leave the brackets out when they didn't say which: Peak takes the one they used last. When the list doesn't have the exercise, or not with that equipment, use their own words for it. Never a near one.
- One entry in "sets" for each set: 3 sets of 8 is three entries.
- "weight": in their units. For dumbbells and kettlebells it's one of them, not both together. For a bodyweight exercise it's only what was added, for an assisted one the help. Leave it out when there was none.
- A hold has "sec" in place of "reps", a carry has "distance" in metres, or yards if they use lb.
- When they correct a card or add to it, send the whole JSON again: the new card takes the old one's place. One with "added":true is in their log already. Never send those sets again; to change them, they open the workout.
- One card to a message. If they also ate something, send only the sets, and ask them to send the food again by itself.
- The card is for today and for lifting only. Anything else they log under Today, Train.
The list: ${NAMES}.`;

export type Lifted = Pick<LogEntryInput, "exerciseId" | "sets">;

/** The exercise it means. Without equipment that's the one they did last. */
export function exerciseFor(title: string, data: Pick<PeakData, "sessions" | "customExercises">): ExerciseDef | undefined {
  const own = data.customExercises.filter((e) => !e.archived), t = normalizeSearchText(title);
  const mine = own.find((e) => normalizeSearchText(e.name) === t);
  if (mine) return mine;
  // Nothing looser than a name it goes by: a near one would put the sets in another lift's records.
  const named = matchTitle(title, own), movement = MOVEMENTS.find((m) => normalizeSearchText(m.name) === t) ?? (named && !GEAR.test(t) ? movementOf(named.id) : undefined);
  if (movement) return usual(gearFor(movement.gear[0][0]), data.sessions.flatMap((s) => s.entries.map((e) => e.exerciseId)));
  return named;
}

const num = (v: unknown, most: number): number => { const n = typeof v === "string" ? parseFloat(v) : v; return typeof n === "number" && Number.isFinite(n) && n > 0 && n <= most ? n : 0; };

/** Its answer as exercises and sets, and the names Peak has nothing for. Null when that isn't an answer at all. */
export function readLifts(text: string, data: Pick<PeakData, "sessions" | "customExercises" | "unitSystem">): { rows: Lifted[]; missing: string[] } | null {
  let said: unknown;
  try { said = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)).lifts; } catch { return null; }
  if (!Array.isArray(said)) return null;
  const rows: Lifted[] = [], missing: string[] = [], sys = data.unitSystem;
  for (const x of said.slice(0, 20)) {
    const title = typeof x?.exercise === "string" ? x.exercise.trim().slice(0, 80) : "", ex = exerciseFor(title, data), log = logKindOf(ex);
    if (!title) continue;
    if (!ex || log === "cardio") { missing.push(title); continue; }
    const sets = (Array.isArray(x.sets) ? x.sets.slice(0, 30) : []).map((st: Record<string, unknown> | null): LogSetInput => {
      const kg = weightToKg(num(Math.abs(Number(st?.weight ?? 0)), 2000), sys);
      return {
        weightKg: kg ? kg * (ex.assisted ? -1 : 1) : null, reps: log === "reps" ? Math.floor(num(st?.reps, 1000)) : 0,
        ...(log === "time" && { durationSec: Math.round(num(st?.sec, 36_000)) }), ...(log === "distance" && { distanceM: carryToM(num(st?.distance, 10_000), sys) }),
      };
    }).filter(worked);
    if (!sets.length) continue;
    const same = rows.find((r) => r.exerciseId === ex.id);
    if (same) same.sets.push(...sets); else rows.push({ exerciseId: ex.id, sets });
  }
  return { rows, missing };
}

/** The card back in the form it came, as it stands now, for the model to correct. */
export const liftsText = ({ rows, added }: Extract<Show, { show: "lifts" }>, sys: UnitSystem): string => JSON.stringify({
  ...(added && { added: true }),
  lifts: rows.map(({ exerciseId, sets }) => ({
    exercise: EXERCISE_BY_ID[exerciseId] ? fullName(EXERCISE_BY_ID[exerciseId]) : exerciseId,
    sets: sets.map((st) => ({
      ...(st.weightKg && { weight: loadToDisplay(Math.abs(st.weightKg), sys) }), ...(st.reps && { reps: st.reps }),
      ...(st.durationSec && { sec: st.durationSec }), ...(st.distanceM && { distance: mToCarry(st.distanceM, sys) }),
    })),
  })),
});
