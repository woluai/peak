// Peak — training added up: week by week or month by month, and muscle by muscle. PURE.

import { EXERCISE_BY_ID } from "../data/exercises";
import { logKindOf, muscleLabel } from "../data/exerciseCatalog";
import type { MuscleGroup, Session } from "../types";
import { keyToDate, mondayKey, sessionMinutes } from "./feed";
import { cardioOf, exerciseRow, type SessionMuscleShare } from "./sessionDetail";
import { localDayKey } from "../utils/date";

export type Period = { start: string /* its first day */; sessions: number; minutes: number; volumeKg: number; sets: number; km: number };

/** Every week or month from the first one logged to the one `now` is in, oldest first, empty ones included. */
export function periods(sessions: Session[], by: "week" | "month", now: Date): Period[] {
  const startOf = (day: string) => (by === "week" ? mondayKey(day) : `${day.slice(0, 7)}-01`);
  const today = localDayKey(now);
  const first = sessions.reduce((a, s) => (s.localDay < a ? s.localDay : a), today);
  const out = new Map<string, Period>();
  for (let start = startOf(first); start <= today; ) {
    out.set(start, { start, sessions: 0, minutes: 0, volumeKg: 0, sets: 0, km: 0 });
    const d = keyToDate(start);
    start = localDayKey(by === "week" ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7) : new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }
  for (const s of sessions) {
    const p = out.get(startOf(s.localDay));
    if (!p) continue; // dated ahead of now
    p.sessions += 1;
    p.minutes += sessionMinutes(s);
    p.km += cardioOf(s).reduce((n, c) => n + c.km, 0);
    for (const e of s.entries) {
      const row = exerciseRow(e, s.build.bodyweightKg);
      p.volumeKg += row.volumeKg;
      p.sets += row.log === "cardio" ? 0 : row.sets.length;
    }
  }
  return [...out.values()];
}

/** The sets each muscle got since a day, most first: a whole one where it does the work, half where it helps. */
export function muscleSets(sessions: Session[], since: string): (SessionMuscleShare & { sets: number })[] {
  const got = new Map<MuscleGroup, number>();
  for (const s of sessions) {
    if (s.localDay < since) continue;
    for (const e of s.entries) {
      const def = EXERCISE_BY_ID[e.exerciseId];
      if (!def || logKindOf(def) === "cardio") continue;
      for (const m of def.primaryMuscles) got.set(m, (got.get(m) ?? 0) + e.sets.length);
      for (const m of def.secondaryMuscles) got.set(m, (got.get(m) ?? 0) + e.sets.length / 2);
    }
  }
  const all = [...got.values()].reduce((a, b) => a + b, 0);
  return [...got].filter(([, sets]) => sets > 0).map(([group, sets]) => ({ group, label: muscleLabel(group), sets, share: sets / all })).sort((a, b) => b.sets - a.sets);
}
