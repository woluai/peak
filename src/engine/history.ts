// Peak — training added up: week by week or month by month, and by part of the body. PURE.

import type { MuscleGroup, Session } from "../types";
import { keyToDate, mondayKey, sessionMinutes } from "./feed";
import { cardioOf, exerciseRow, type SessionMuscleShare } from "./sessionDetail";
import { localDayKey } from "../utils/date";

export type Totals = { sessions: number; minutes: number; volumeKg: number; sets: number; km: number };
export type Period = Totals & { start: string /* its first day */ };

/** Every week or month from the first one logged to the one `now` is in, oldest first, empty ones included. */
export function spans(sessions: Session[], by: "week" | "month", now: Date): { start: string; sessions: Session[] }[] {
  const startOf = (day: string) => (by === "week" ? mondayKey(day) : `${day.slice(0, 7)}-01`);
  const today = localDayKey(now);
  const first = sessions.reduce((a, s) => (s.localDay < a ? s.localDay : a), today);
  const out = new Map<string, Session[]>();
  for (let start = startOf(first); start <= today; ) {
    out.set(start, []);
    const d = keyToDate(start);
    start = localDayKey(by === "week" ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7) : new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }
  for (const s of sessions) out.get(startOf(s.localDay))?.push(s); // one dated ahead of now has no place
  return [...out].map(([start, inIt]) => ({ start, sessions: inIt }));
}

export function totalsOf(sessions: Session[]): Totals {
  const t: Totals = { sessions: sessions.length, minutes: 0, volumeKg: 0, sets: 0, km: 0 };
  for (const s of sessions) {
    t.minutes += sessionMinutes(s);
    t.km += cardioOf(s).reduce((n, c) => n + c.km, 0);
    for (const e of s.entries) {
      const row = exerciseRow(e, s.build.bodyweightKg);
      t.volumeKg += row.volumeKg;
      t.sets += row.log === "cardio" ? 0 : row.sets.length;
    }
  }
  return t;
}
/** Every week or month, added up. */
export const periods = (sessions: Session[], by: "week" | "month", now: Date): Period[] => spans(sessions, by, now).map((x) => ({ start: x.start, ...totalsOf(x.sessions) }));

/** The body in nine parts, clockwise from the top the way it's drawn: the front down the right, the back up the left. */
const PARTS: [name: string, muscles: MuscleGroup[]][] = [
  ["Chest", ["chest"]], ["Shoulders", ["front_delt", "side_delt", "rear_delt"]], ["Arms", ["biceps", "triceps", "forearms"]], ["Core", ["abs", "obliques"]],
  ["Quads", ["quads"]], ["Calves", ["calves", "tibialis"]], ["Hamstrings", ["hamstrings"]], ["Glutes", ["glutes"]], ["Back", ["lat", "trap", "lower_back"]],
];
/** Each part's share of the sets, 0 to 1. */
export const partShares = (work: SessionMuscleShare[]): { name: string; share: number }[] =>
  PARTS.map(([name, muscles]) => ({ name, share: work.reduce((n, m) => n + (muscles.includes(m.group) ? m.share : 0), 0) }));
