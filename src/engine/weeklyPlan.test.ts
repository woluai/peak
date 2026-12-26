import { describe, expect, test } from "bun:test";
import { BUILTIN_ROUTINES } from "../data/routines";
import { routineMuscles } from "./sessionDetail";
import { backToBack, matchItems, missedLately, moveItem, planGrid, weekStreak } from "./weeklyPlan";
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

describe("moveItem", () => {
  const days = plan({ 0: [PUSH], 4: [INTERVALS, LONG] }).days;
  const on = (d: WeeklyPlanItem[][]) => d.map((x) => x.map((y) => y.title).join("+")).join("|");
  test("to another day, at a place in it", () => {
    expect(on(moveItem(days, "Push", 4, 1))).toBe("||||Intervals+Push+Long run||");
    expect(on(moveItem(days, "Intervals", 5))).toBe("Push||||Long run|Intervals|");
  });
  test("within its own day, and an unknown one changes nothing", () => {
    expect(on(moveItem(days, "Intervals", 4, 1))).toBe("Push||||Long run+Intervals||");
    expect(moveItem(days, "nope", 1)).toBe(days);
  });
});

describe("backToBack", () => {
  const legs = [{ label: "Quads", share: 0.6 }, { label: "Calves", share: 0.4 }];
  const push = [{ label: "Chest", share: 1 }];
  const w = (d: Record<number, (typeof legs)[]>) => Array.from({ length: 7 }, (_, i) => d[i] ?? []);
  test("finds the same muscles on neighbouring days, Sunday into Monday too", () => {
    expect(backToBack(w({ 6: [push, legs], 0: [legs], 1: [push] }))).toEqual([null, null, null, null, null, null, "Quads"]);
  });
  test("a day between, or different muscles, is fine", () => {
    expect(backToBack(w({ 0: [legs], 1: [push], 2: [legs] })).some(Boolean)).toBe(false);
  });
  test("the ready-made routines that overlap, and the ones that don't", () => {
    const day = (id: string) => [routineMuscles(BUILTIN_ROUTINES.find((r) => r.id === `routine.${id}`)!)];
    const next = (a: string, b: string) => backToBack([day(a), day(b), [], [], [], [], []])[0];
    expect(["push", "pull", "fullbody"].map((x) => !!next(x, "upper"))).toEqual([true, true, true]);
    expect([next("push", "pull"), next("pull", "legs"), next("legs", "push"), next("upper", "lower")]).toEqual([null, null, null, null]);
  });
});
