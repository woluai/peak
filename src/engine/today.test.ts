// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { test, expect } from "bun:test";
import { foodWeek, todayNumbers, trainWeek } from "./today";
import type { FoodEntry, PeakData, Session, WeeklyPlanItem } from "../types";

const NOW = new Date(2026, 11, 18, 12); // a Friday
const item = (id: string, title: string): WeeklyPlanItem => ({ id, type: "Gym", title }) as WeeklyPlanItem;
const session = (id: string, localDay: string, title: string) => ({ id, localDay, title, type: "Gym", createdAt: `${localDay}T10:00:00.000Z`, entries: [] }) as unknown as Session;
const food = (day: string, kcal: number) => ({ id: day + kcal, day, meal: "lunch", foodId: "x", name: "Rice", g: 100, kcal, protein: 10, carbs: 0, fat: 0 }) as FoodEntry;
const data = (over: Partial<PeakData>) => ({
  sessions: [], weeklyPlan: null, foodLog: [], goals: [], measurements: [], foodPlan: { track: "all", activity: 1, kcal: 2000 },
  biometric: { build: { sex: "male", heightCm: 178, ageYears: 30, bodyweightKg: 80, bodyFatPct: null } }, ...over,
}) as unknown as PeakData;

test("a week counts sessions, not days, and a workout off the plan is extra", () => {
  const plan = { days: [[item("a", "Pull"), item("b", "Swim")], [], [], [], [item("c", "Push")], [], []], completions: [], createdAt: "2026-11-01T00:00:00.000Z" };
  const week = trainWeek(data({ weeklyPlan: plan as unknown as PeakData["weeklyPlan"], sessions: [session("2", "2026-12-16", "Extra"), session("1", "2026-12-14", "Pull")] }), NOW);
  expect([week.done, week.of, week.todayIndex]).toEqual([1, 3, 4]);
  expect(week.days[0].planned.map((x) => x.done)).toEqual([true, false]);
  expect(week.days[2].extra.map((x) => x.title)).toEqual(["Extra"]);
});

test("without a plan the count is what was logged", () => {
  const { done, of, hasPlan } = todayNumbers(data({ sessions: [session("1", "2026-12-14", "Pull")] }), NOW);
  expect([done, of, hasPlan]).toEqual([1, 0, false]);
});

test("a day's food fills up to its target and no further; without a target any food fills it", () => {
  const log = [food("2026-12-14", 1000), food("2026-12-15", 3000), food("2026-12-18", 500)];
  expect(foodWeek(data({ foodLog: log }), "2026-12-18", NOW).map((d) => d.share)).toEqual([0.5, 1, 0, 0, 0.25, 0, 0]);
  expect(foodWeek(data({ foodLog: log, foodPlan: { track: "none", activity: 1 } }), "2026-12-18", NOW).map((d) => d.share)).toEqual([1, 1, 0, 0, 1, 0, 0]);
  expect(todayNumbers(data({ foodLog: log }), NOW).eaten).toBe(500);
});
