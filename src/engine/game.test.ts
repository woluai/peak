import { expect, test } from "bun:test";
import { emptyPeakData } from "../defaults";
import type { BuildSnapshot, PeakData, Session, WeeklyPlan } from "../types";
import { recomputeAll, scoreBenchmark } from "./index";
import { loggedEvidence } from "./evidence";
import { awardFor, canMakeUp, closestGrade, gradeOf, isMet, nextGrade, objectiveFor, reAward, standing, STATS, targetFor, testOpen, testOutcome, testStanding, whatMoved, withAwards } from "./game";
import { scoreLeafRaw } from "./index";

const NOW = "2026-12-19T18:00:00.000Z";
const build: BuildSnapshot = { sex: "male", heightCm: 178, birthDate: "1995-06-01", ageYears: 31, bodyweightKg: 78, bodyFatPct: null, ffmi: null, capturedAt: NOW, source: "manual" };
const base = (o: Partial<PeakData> = {}): PeakData => ({
  ...emptyPeakData(),
  biometric: { build, latestComposition: null, healthSources: { healthKit: false, googleFit: false }, cohort: { sex: "male", heightBand: "", ageBand: "", schemaVersion: "" }, cohortKey: "" },
  ...o,
});
let n = 0;
const gym = (day: string, sets: [string, number | null, number][], o: Partial<Session> = {}): Session => ({
  id: `s${++n}`, seq: n, createdAt: `${day}T12:00:00.000Z`, localDay: day, type: "Gym", title: "Push day", build, composition: null,
  entries: sets.map(([exerciseId, kg, reps]) => ({ id: `e${++n}`, exerciseId, sets: [{ id: `x${++n}`, seq: 0, weight: kg == null ? null : { value: kg, unit: "kg" }, reps, rpe: null, restSec: null, targetHit: null }] })),
  ...o,
});
const run = (day: string, km: number, min: number, o: Partial<Session> = {}): Session =>
  gym(day, [], { type: "Cardio", title: "Easy run", cardio: [{ id: `c${++n}`, seq: 0, distance: { value: km, unit: "km" }, duration: { value: min, unit: "min" }, avgHr: null, targetHit: null }], ...o });
const item = (type: "Gym" | "Cardio") => [{ id: `i${++n}`, type, title: type }];
// Mon push, Thu run; Tue, Wed, Fri, Sat, Sun rest. 2026-12-14 is a Monday.
const plan: WeeklyPlan = { days: [item("Gym"), [], [], item("Cardio"), [], [], []], completions: [], createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" };

test("grades sit on the ramp's cuts", () => {
  expect([0, 19, 20, 39, 40, 54, 55, 70, 84, 85, 100].map(gradeOf).join("")).toBe("EEDDCCBAASS");
  expect(nextGrade(18)).toEqual({ g: "D", from: 20 });
  expect(nextGrade(90)).toBeNull();
});

test("reaching a displayed target earns that grade, on every test of every stat", () => {
  for (const s of STATS) for (const leafId of s.tests) for (const { from } of [{ from: 20 }, { from: 55 }, { from: 85 }]) {
    const raw = targetFor(leafId, from, build)!;
    const got = scoreLeafRaw(leafId, raw, build, { source: "benchmark", provenanceSource: "measured", state: "measured", asOf: NOW });
    expect([leafId, from, Math.round(got.peakScore! * 100)]).toEqual([leafId, from, from]);
  }
});

test("logged runs and max-rep sets move their stats; an easy walk doesn't", () => {
  const ev = loggedEvidence([run("2026-12-12", 10, 60), run("2026-12-10", 2, 9), gym("2026-12-11", [["pullup", null, 8], ["pullup", 10, 5]])], NOW);
  expect(ev["aerobic.5k"].value).toBeCloseTo(3600 * 0.5 ** 1.06, 3);
  expect(ev["muscular_endurance.pullups_max"].value).toBe(8);
  expect(loggedEvidence([run("2026-12-12", 10, 60, { title: "Long walk" })], NOW)).toEqual({});
  const d = recomputeAll(base({ sessions: [run("2026-12-12", 10, 60)] }), NOW);
  expect(d.leafScores["aerobic.5k"].state).toBe("inferred");
  expect(standing(d).stats.stamina).not.toBeNull();
});

test("a better test beats weaker training evidence, and old evidence goes stale instead of vanishing", () => {
  const quick = scoreBenchmark("aerobic.5k", { kind: "time_for_distance", distance: { value: 5, unit: "km" }, duration: { value: 1320, unit: "sec" } }, build, "2026-12-01T12:00:00.000Z");
  const d = recomputeAll(base({ benchmarkResults: [quick], sessions: [run("2026-12-12", 10, 65)] }), NOW);
  expect(d.leafScores["aerobic.5k"].raw!.value).toBe(1320);
  const old = recomputeAll(base({ sessions: [run("2026-08-01", 10, 60)] }), NOW);
  expect(old.leafScores["aerobic.5k"].state).toBe("stale");
});

test("body composition never touches the overall grade", () => {
  const sessions = [gym("2026-12-14", [["barbell-bench-press", 80, 5], ["barbell-back-squat", 100, 5], ["pullup", null, 8]])];
  const lean = recomputeAll(base({ sessions, biometric: { ...base().biometric!, build: { ...build, bodyFatPct: 10 } } }), NOW);
  const soft = recomputeAll(base({ sessions, biometric: { ...base().biometric!, build: { ...build, bodyFatPct: 32 } } }), NOW);
  expect(standing(lean).overall).not.toBeNull();
  expect(standing(lean).overall).toBe(standing(soft).overall);
});

test("objectives: one more rep, then more weight, then a first time", () => {
  const prior = [gym("2026-12-14", [["barbell-bench-press", 80, 6], ["pullup", null, 7]])];
  const t = { sets: 3, low: 5, high: 8 };
  expect(objectiveFor("barbell-bench-press", prior, t, "metric")).toEqual({ exerciseId: "barbell-bench-press", kg: 80, reps: 7, sets: 1 });
  expect(objectiveFor("pullup", prior, t, "metric")).toEqual({ exerciseId: "pullup", kg: null, reps: 8, sets: 1 });
  expect(objectiveFor("barbell-bench-press", [gym("2026-12-15", [["barbell-bench-press", 80, 8]])], t, "metric")).toMatchObject({ kg: 82.5, reps: 5 });
  const first = objectiveFor("dip", prior, t, "metric");
  expect(first).toEqual({ exerciseId: "dip", kg: null, reps: 5, sets: 3 });
  expect(isMet(first, [{ kg: null, reps: 6 }, { kg: null, reps: 5 }])).toBe(false);
  expect(isMet({ exerciseId: "x", kg: 82.5, reps: 5, sets: 1 }, [{ kg: 80, reps: 9 }])).toBe(false);
});

test("the plan asks for a session once a day, with two days to make up a miss", () => {
  const d = base({ weeklyPlan: plan });
  const award = (s: Session, prior: Session[] = []) => awardFor(s, prior, d);
  const push = gym("2026-12-14", [["barbell-bench-press", 60, 8]], { programId: "routine.push" });
  const first = { ...push, award: award(push) };
  expect(first.award.planned).toBe("day");
  expect(first.award.objectives.some((o) => o.met)).toBe(false); // one set of a three-set target: not met
  expect(award(gym("2026-12-14", [["dip", null, 8]]), [first]).planned).toBeNull(); // second session that day
  expect(award(gym("2026-12-15", [["dip", null, 8]]), [first]).planned).toBeNull(); // rest day, nothing missed
  expect(award(run("2026-12-18", 5, 30), [first]).planned).toBe("makeup"); // Thursday's run on Friday
  expect(award(run("2026-12-20", 5, 30), [first]).planned).toBeNull(); // three days late
  const fri = { ...run("2026-12-18", 5, 30), award: award(run("2026-12-18", 5, 30), [first]) };
  expect(award(run("2026-12-19", 5, 30), [first, fri]).planned).toBeNull(); // already made up
  expect(awardFor(push, [], base()).planned).toBeNull(); // no plan, nothing asked
});

test("editing a session re-checks its objectives but keeps what the plan asked for", () => {
  const s = gym("2026-12-14", [["barbell-bench-press", 60, 8]]);
  const award = { planned: "day" as const, objectives: [{ exerciseId: "barbell-bench-press", kg: 60, reps: 9, sets: 1, met: false }] };
  expect(reAward(award, gym("2026-12-14", [["barbell-bench-press", 60, 9]]).entries)).toMatchObject({ planned: "day", objectives: [{ met: true }] });
  expect(reAward(undefined, s.entries)).toBeUndefined();
});

test("old sessions are awarded once", () => {
  const d = withAwards(base({ weeklyPlan: plan, sessions: [run("2026-12-17", 5, 30), gym("2026-12-14", [["dip", null, 8]]), gym("2026-11-02", [["dip", null, 8]])] }));
  expect(d.sessions.map((s) => s.award!.planned)).toEqual(["day", "day", null]); // November predates the plan
  expect(withAwards(d)).toBe(d);
});

test("what moved compares the same moment with and without the session", () => {
  const long = run("2026-12-19", 12, 66);
  const d = recomputeAll(base({ sessions: [long, run("2026-12-10", 5, 33)] }), NOW);
  const { before, after } = whatMoved(d, long.id, NOW);
  expect(after.stats.stamina!).toBeGreaterThan(before.stats.stamina!);
  expect(after.stats.strength).toBeNull();
});

test("a test opens near the line or when never measured, not before", () => {
  expect(testOpen(null)).toBe(true);
  expect(testOpen({ score: 17, value: 0, source: "logged", stale: false })).toBe(true);
  expect(testOpen({ score: 46, value: 0, source: "logged", stale: false })).toBe(false);
  expect(testOpen({ score: 92, value: 0, source: "tested", stale: false })).toBe(false);
  const d = recomputeAll(base({ sessions: [gym("2026-12-14", [["barbell-bench-press", 80, 5]]), run("2026-12-12", 8, 48)] }), NOW);
  expect(testStanding("strength.bench_1rm", d, NOW)).toMatchObject({ source: "logged" }); // shown, though scored by muscle
  expect(d.leafScores["strength.bench_1rm"]).toBeUndefined();
  expect(closestGrade(d, NOW)).not.toBeNull();
});

test("a test result reads as first, passed, missed or held against where you stood", () => {
  const at = (day: string, sec: number) => scoreBenchmark("aerobic.5k", { kind: "time_for_distance", distance: { value: 5, unit: "km" }, duration: { value: sec, unit: "sec" } }, build, `${day}T12:00:00.000Z`);
  const D = targetFor("aerobic.5k", 20, build)!;
  const S = targetFor("aerobic.5k", 85, build)!;
  const of = (...secs: number[]) => {
    const results = secs.map((x, i) => at(`2026-12-0${i + 1}`, x));
    return testOutcome(recomputeAll(base({ benchmarkResults: results }), NOW), results[results.length - 1].id, NOW)!;
  };
  expect(of(D + 60)).toMatchObject({ kind: "first", before: null, statBefore: null });
  expect(of(D + 60, D - 5)).toMatchObject({ kind: "passed", value: D - 5 });
  expect(of(D + 60, D + 10).kind).toBe("missed");
  expect(of(D - 5, D + 10).kind).toBe("missed");
  expect(of(S - 5, S - 9).kind).toBe("held");
});

test("a rest day after a miss can make it up, a rest day after a done day can't", () => {
  const tue = new Date(2026, 11, 15, 12);
  expect(canMakeUp(base({ weeklyPlan: plan }), tue)).toBe(true);
  const done = gym("2026-12-14", [["pullup", null, 5]], { award: { planned: "day", objectives: [] } });
  expect(canMakeUp(base({ weeklyPlan: plan, sessions: [done] }), tue)).toBe(false);
  expect(canMakeUp(base({ weeklyPlan: plan }), new Date(2026, 11, 17, 12))).toBe(false); // Thursday has its own run
});
