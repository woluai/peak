import { describe, expect, test } from "bun:test";
import { matchItems, missedLately, planGrid, weekStreak } from "./weeklyPlan";
import { localDayKey } from "../utils/date";
import type { Session, WeeklyPlan, WeeklyPlanItem } from "../types";

const NOW = new Date(2026, 11, 18, 17); // a Friday
const item = (title: string, routineId?: string): WeeklyPlanItem => ({ id: title, type: routineId ? "Gym" : "Cardio", title, routineId });
const PUSH = item("Push", "r.push"), INTERVALS = item("Intervals"), LONG = item("Long run");
const plan = (days: Record<number, WeeklyPlanItem[]>): WeeklyPlan => ({ days: Array.from({ length: 7 }, (_, i) => days[i] ?? []), completions: [], createdAt: new Date(2026, 9, 5).toISOString(), updatedAt: "" });
/** Done on `dow` (Mon = 0), `w` weeks before this one. */
const did = (w: number, dow: number, x: WeeklyPlanItem) =>
  ({ id: `${w}-${dow}-${x.id}`, type: x.type, title: x.title, programId: x.routineId, localDay: localDayKey(new Date(2026, 11, 14 - 7 * w + dow)) }) as Session;

describe("matchItems", () => {
  test("two sessions on one day each find their own item, whatever the order", () => {
    const [run, push] = matchItems([INTERVALS, PUSH], [did(0, 4, PUSH), did(0, 4, INTERVALS)]);
    expect([run?.title, push?.title]).toEqual(["Intervals", "Push"]);
  });
  test("one run doesn't tick the gym, and strict wants the same run", () => {
    expect(matchItems([INTERVALS, PUSH], [did(0, 4, LONG)]).map((x) => x?.title ?? null)).toEqual(["Long run", null]);
    expect(matchItems([INTERVALS], [did(0, 4, LONG)], true)).toEqual([null]);
  });
});

describe("weekStreak", () => {
  const p = plan({ 0: [PUSH], 4: [INTERVALS] });
  const kept = (w: number) => [did(w, 0, PUSH), did(w, 4, INTERVALS)];
  test("counts whole weeks back; an unfinished week doesn't break it", () => {
    expect(weekStreak({ weeklyPlan: p, sessions: [...kept(1), ...kept(2), did(0, 0, PUSH)] }, NOW)).toBe(2);
    expect(weekStreak({ weeklyPlan: p, sessions: [...kept(0), ...kept(1), ...kept(2)] }, NOW)).toBe(3);
  });
  test("a missed day ends it unless it was made up that week", () => {
    expect(weekStreak({ weeklyPlan: p, sessions: [...kept(1), did(2, 0, PUSH), ...kept(3)] }, NOW)).toBe(1);
    expect(weekStreak({ weeklyPlan: p, sessions: [...kept(1), did(2, 0, PUSH), did(2, 5, INTERVALS), ...kept(3)] }, NOW)).toBe(3);
  });
  test("nothing logged is no streak", () => expect(weekStreak({ weeklyPlan: null, sessions: [] }, NOW)).toBe(0));
});

describe("missedLately", () => {
  const p = plan({ 1: [PUSH], 4: [INTERVALS] });
  const pushes = [0, 1, 2, 3].map((w) => did(w, 1, PUSH));
  test("names the session missed two weeks running", () => {
    const hit = missedLately({ weeklyPlan: p, sessions: [...pushes, did(3, 4, INTERVALS)] }, NOW);
    expect(hit?.row.item.title).toBe("Intervals");
    expect(hit?.row.cells.slice(-4)).toEqual(["done", "missed", "missed", "todo"]);
  });
  test("one miss, or doing it this week, is not worth a message", () => {
    expect(missedLately({ weeklyPlan: p, sessions: [...pushes, did(1, 4, INTERVALS)] }, NOW)).toBeNull();
    expect(missedLately({ weeklyPlan: p, sessions: [...pushes, did(0, 4, INTERVALS)] }, NOW)).toBeNull();
  });
  test("weeks before the plan existed are not misses", () => {
    const fresh = { ...p, createdAt: new Date(2026, 11, 16).toISOString() };
    expect(missedLately({ weeklyPlan: fresh, sessions: [] }, NOW)).toBeNull();
    expect(planGrid({ weeklyPlan: fresh, sessions: [] }, NOW)!.rows.map((r) => r.cells.at(-1))).toEqual(["none", "todo"]);
  });
});
