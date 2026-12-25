// Guards for the feed builder: bests and coach notes only from real comparisons,
// and weekly recaps only for past weeks. Runs under bun: `bun test`.

import { test, expect } from "bun:test";
import { buildFeed, type SessionItem, type RecapItem, type TestItem } from "./feed";
import { liftRanks } from "./ranks";
import type { PeakData, Session, WeeklyPlan } from "../types";
import { heroOf, likedLine, recordOf } from "../components/feed/format";

const build = { sex: "male", heightCm: 178, birthDate: "1996-01-01", ageYears: 30, bodyweightKg: 80, bodyFatPct: null, ffmi: null, capturedAt: "2026-12-01T00:00:00Z", source: "manual" } as const;

const base = (id: string, day: string, type: Session["type"], title: string): Session => ({
  id, seq: 1, createdAt: `${day}T12:00:00.000Z`, localDay: day, type, title, build, composition: null, entries: [], durationMin: 40,
});

const gym = (id: string, day: string, kg: number | null, reps: number[], exerciseId = "barbell-bench-press"): Session => ({
  ...base(id, day, "Gym", "Push"),
  entries: [{ id: `e-${id}`, exerciseId, sets: reps.map((r, i) => ({ id: `${id}-${i}`, seq: i, weight: kg == null ? null : { value: kg, unit: "kg" }, reps: r, rpe: null, restSec: null, targetHit: null })) }],
});

const run = (id: string, day: string, km: number, min: number, title = "Easy run"): Session => ({
  ...base(id, day, "Cardio", title),
  cardio: [{ id: `c-${id}`, seq: 0, distance: { value: km, unit: "km" }, duration: { value: min, unit: "min" }, avgHr: null, targetHit: null }],
});

const feed = (sessions: Session[], weeklyPlan: WeeklyPlan | null = null) =>
  buildFeed({ sessions, weeklyPlan, benchmarkResults: [], unitSystem: "metric" } as unknown as PeakData, new Date(2026, 11, 20, 18));
const item = (items: ReturnType<typeof feed>, id: string) => items.find((i) => i.id === id) as SessionItem;

test("a first session has no best and no note", () => {
  const i = item(feed([gym("a", "2026-12-15", 80, [5, 5])]), "a");
  expect(i.best).toBeNull();
  expect(i.note).toBeNull();
});

test("every set up by a rep, with an est. 1RM best and a starred set", () => {
  const i = item(feed([gym("b", "2026-12-17", 80, [6, 6]), gym("a", "2026-12-15", 80, [5, 5])]), "b");
  expect(i.note).toEqual({ kind: "allUp", name: "Barbell Bench Press", reps: 1 });
  expect(i.best?.kind).toBe("est1rm");
  expect(i.starred).toEqual(["e-b:0"]);
});

test("a heavier top set reads as up; a lighter day says nothing", () => {
  const items = feed([gym("a", "2026-12-14", 80, [5, 5]), gym("b", "2026-12-16", 82.5, [5]), gym("c", "2026-12-18", 60, [8])]);
  expect(item(items, "b").note?.kind).toBe("topSet");
  expect(item(items, "c").note).toBeNull();
  expect(item(items, "c").best).toBeNull();
});

test("unloaded bodyweight records count reps", () => {
  const items = feed([gym("a", "2026-12-14", null, [7], "pullup"), gym("b", "2026-12-16", null, [9], "pullup")]);
  expect(item(items, "b").best).toMatchObject({ kind: "reps", reps: 9, prevReps: 7 });
});

test("cardio compares within the same activity only", () => {
  const items = feed([
    run("a", "2026-12-14", 5, 30),
    run("ride", "2026-12-15", 20, 50, "Bike ride"),
    run("long", "2026-12-16", 4, 28, "Long run"),
    run("b", "2026-12-17", 6, 34.8),
  ]);
  expect(item(items, "ride").best).toBeNull();
  expect(item(items, "ride").visual).toBeNull();
  const b = item(items, "b");
  expect(b.best).toMatchObject({ kind: "longest", km: 6, prevKm: 5 });
  expect(b.note).toMatchObject({ kind: "pace", noun: "easy run" });  // not the long run in between
  expect((b.note as { diffSecPerKm: number }).diffSecPerKm).toBeCloseTo(-12);
});

test("recaps head past weeks only; done-of-planned needs a plan that covered the week", () => {
  const sessions = [run("a", "2026-12-08", 5, 30), run("b", "2026-12-15", 5, 30)];
  const day = [{ id: "p", type: "Cardio" as const, title: "Run" }];
  const plan: WeeklyPlan = { days: [[], day, [], day, [], [], []], completions: [], createdAt: "2026-12-01T12:00:00Z", updatedAt: "2026-12-01T12:00:00Z" };
  const items = feed(sessions, plan);
  // Dec 20 is the Sunday of the current week (Dec 14–20): no recap for it.
  expect(items.map((i) => i.id)).toEqual(["b", "2026-12-07", "a"]);
  expect(items[1] as RecapItem).toMatchObject({ sessions: 1, minutes: 40, km: 5, done: 1, planned: 2 });
  const late = feed(sessions, { ...plan, updatedAt: "2026-12-10T12:00:00Z" })[1] as RecapItem;
  expect(late.planned).toBeNull();
});

test("a lift's test shows the score its own page gives, whatever was saved with it", () => {
  const test = { id: "t", leafId: "strength.bench_1rm", performedAt: "2026-12-15T12:00:00.000Z", raw: { kind: "max_load", load: { value: 100, unit: "kg" }, reps: 1 }, percentileRaw: 0.999 };
  const data = { sessions: [], weeklyPlan: null, benchmarkResults: [test], unitSystem: "metric", biometric: { build } } as unknown as PeakData;
  const card = buildFeed(data, new Date(2026, 11, 20, 18)).find((i) => i.id === "t") as TestItem;
  expect(Math.round(card.peak! * 100)).toBe(liftRanks(data, "2026-12-20T18:00:00.000Z")["barbell-bench-press"].score);
});

test("a post leads with one number and says how much a record moved", () => {
  const lift = item(feed([gym("b", "2026-12-17", 90, [5, 6]), gym("a", "2026-12-15", 85, [6])]), "b");
  expect(heroOf(lift, "metric")).toMatchObject({ fig: { value: "90", unit: "kg × 6" }, label: "Barbell Bench Press, best set" });
  // A later lift that set the record leads over the first and heaviest one.
  const two = (id: string, day: string, curl: number): Session => ({ ...gym(id, day, 90, [5]), entries: [...gym(id, day, 90, [5]).entries, ...gym(`${id}2`, day, curl, [8], "barbell-curl").entries] });
  expect(heroOf(item(feed([two("f", "2026-12-17", 30), two("e", "2026-12-15", 25)]), "f"), "metric")?.fig).toEqual({ value: "30", unit: "kg × 8" });
  const far = item(feed([run("d", "2026-12-17", 12, 72), run("c", "2026-12-15", 10, 60)]), "d");
  const hero = heroOf(far, "metric")!;
  expect(hero.fig).toEqual({ value: "12.0", unit: "km" });
  expect(hero.rest.map((s) => s.label)).toEqual(["Time", "Pace"]);
  expect(recordOf(far.best!, "metric")).toEqual({ title: "Longest run so far", by: "2.0\u00a0km farther" });
  expect(recordOf({ kind: "longest", noun: "run", km: 10.06, prevKm: 10 }, "imperial").by).toBeNull();
});

test("likes name two people, then count the rest", () => {
  expect(likedLine(["Priya", "Theo", "Sam"], 14)).toBe("Priya, Theo and 12 others liked this");
  expect(likedLine(["Priya", "Theo"], 2)).toBe("Priya and Theo liked this");
  expect(likedLine(["You"], 1)).toBe("You liked this");
  expect(likedLine([], 3)).toBe("3 likes");
});

test("a short dash doesn't take the pace record, and a recorded run takes the ones inside it", () => {
  const rec = (x: Session, sec: number): Session => ({ ...x, activity: "run", run: { elapsedSec: sec, bests: [{ m: 1000, sec }] } });
  const items = feed([rec(run("c", "2026-12-18", 5, 26), 280), rec(run("b", "2026-12-17", 1, 4.8), 288), run("a", "2026-12-15", 5, 27)]);
  expect(item(items, "b").best).toBeNull();
  expect(item(items, "c").records).toContainEqual({ kind: "stretch", m: 1000, sec: 280, prevSec: 288 });
});
