// The ranks, held to the words the app puts beside a letter and to published figures that
// weren't used to build them (docs/STANDARDS.md, "Checks").
import { expect, test } from "bun:test";
import { emptyPeakData } from "../defaults";
import { RANKED_LIFTS, typicalKg } from "../data/distributions/strength";
import type { BuildSnapshot, PeakData, Session } from "../types";
import { buildCohort, recomputeAll, scoreBenchmark, scoreLeafRaw } from "./index";
import { newRanks, replayLifts, standing } from "./game";
import { MAX_REPS, kgAtScore, liftRanks, rankOf, setMax } from "./ranks";

const NOW = "2026-12-19T18:00:00.000Z";
const person = (sex: "male" | "female", ageYears: number, bodyweightKg: number, heightCm = 175): BuildSnapshot =>
  ({ sex, heightCm, birthDate: `${2026 - ageYears}-01-01`, ageYears, bodyweightKg, bodyFatPct: null, ffmi: null, capturedAt: NOW, source: "manual" });
const MAN = person("male", 31, 78), WOMAN = person("female", 31, 62, 165);
const PEOPLE = [MAN, WOMAN, person("male", 17, 60), person("male", 62, 110), person("female", 55, 85, 160)];

let n = 0;
type Row = [exerciseId: string, kg: number | null, reps: number];
const session = (day: string, ...rows: Row[]): Session => ({
  id: `s${++n}`, seq: n, createdAt: `${day}T12:00:00.000Z`, localDay: day, type: "Gym", title: "Gym", build: MAN, composition: null,
  entries: rows.map(([exerciseId, kg, reps]) => ({ id: `e${++n}`, exerciseId, sets: [{ id: `x${++n}`, seq: 0, weight: kg == null ? null : { value: kg, unit: "kg" }, reps, rpe: null, restSec: null, targetHit: null }] })),
});
const log = (sessions: Session[], build = MAN, o: Partial<PeakData> = {}): PeakData => ({
  ...emptyPeakData(), sessions,
  biometric: { build, latestComposition: null, healthSources: { healthKit: false, googleFit: false }, cohort: { sex: build.sex, heightBand: "", ageBand: "", schemaVersion: "" }, cohortKey: "" }, ...o,
});

test("nearly everyone who trains reaches D, 4 in 5 C, half B, 1 in 5 A and 1 in 20 S", () => {
  for (const who of PEOPLE.map(buildCohort)) for (const id of RANKED_LIFTS) {
    for (const [from, share] of [[20, 0.97], [40, 0.8], [55, 0.5], [70, 0.2], [85, 0.05]]) {
      const r = rankOf(id, kgAtScore(id, from, who)!, who)!;
      expect([id, r.score]).toEqual([id, from]);
      expect(Math.abs(1 - r.beats - share)).toBeLessThan(0.02);
    }
    expect(kgAtScore(id, 55, who)! / typicalKg(id, who)!).toBeCloseTo(1, 4); // B starts at the typical lift
  }
});

test("the typical lifter falls where people who train should, among everyone and among competitors", () => {
  // Bench over body weight at 20 to 29 among the Cooper Institute's clients: past the 60th percentile, short of the 95th.
  for (const [who, p60, p95] of [[person("male", 25, 80, 178), 1.14, 1.63], [person("female", 25, 65, 165), 0.7, 1.01]] as const) {
    const bench = typicalKg("barbell-bench-press", buildCohort(who))! / who.bodyweightKg!;
    expect(bench).toBeGreaterThan(p60);
    expect(bench).toBeLessThan(p95);
  }
  // Lift over body weight at 18 to 35, the 90th percentile of powerlifters (van den Hoek 2024): S is short of it.
  const TOP: [string, number, number][] = [["barbell-back-squat", 2.83, 2.26], ["barbell-bench-press", 1.95, 1.35], ["barbell-deadlift", 3.25, 2.66]];
  for (const [id, men, women] of TOP) {
    expect(kgAtScore(id, 85, buildCohort(person("male", 27, 80)))! / 80).toBeLessThan(men);
    expect(kgAtScore(id, 85, buildCohort(person("female", 27, 65, 165)))! / 65).toBeLessThan(women);
  }
});

test("pull-ups rank about the same for Strength as for Endurance, whose norms come from elsewhere", () => {
  for (const who of [MAN, WOMAN]) for (let reps = 1; reps <= MAX_REPS; reps++) {
    const strength = rankOf("pullup", setMax("pullup", { weight: null, reps }, who.bodyweightKg!), buildCohort(who))!.score;
    const endurance = scoreLeafRaw("muscular_endurance.pullups_max", reps, who, { source: "benchmark", provenanceSource: "measured", state: "measured", asOf: NOW }).peakScore! * 100;
    expect(Math.abs(strength - endurance)).toBeLessThan(25);
  }
});

test("a set is read the way it's logged: a dumbbell is one of two, a pull-up carries you, a long set counts as 15", () => {
  const ranks = liftRanks(log([session("2026-12-14", ["dumbbell-bench-press", 34, 8], ["barbell-bench-press", 80, 8], ["pullup", 10, 5], ["assisted-pullup", -20, 5], ["barbell-curl", 20, 40])]), NOW);
  expect(Math.abs(ranks["dumbbell-bench-press"].score - ranks["barbell-bench-press"].score)).toBeLessThan(4);
  expect(ranks.pullup.kg).toBeCloseTo(88 * (1 + 5 / 30), 6);
  expect(ranks["assisted-pullup"].kg).toBeCloseTo(58 * (1 + 5 / 30), 6);
  expect(ranks["barbell-curl"].kg).toBeCloseTo(20 * (1 + 15 / 30), 6);
});

test("your weight never moves a rank: only a pull-up counts it, on the day it's done", () => {
  const day = session("2026-12-14", ["barbell-bench-press", 80, 8], ["barbell-back-squat", 100, 5], ["pullup", null, 8]);
  const at = (kg: number) => liftRanks(log([day], { ...MAN, bodyweightKg: kg }), NOW);
  expect(at(100)).toEqual(at(65));
  const heavier = liftRanks(log([{ ...day, build: { ...MAN, bodyweightKg: 88 } }]), NOW);
  expect(heavier.pullup.kg / at(78).pullup.kg).toBeCloseTo(88 / 78, 9);
  // 10 cm of height is worth about 3% on the bar.
  const bench = (cm: number) => typicalKg("barbell-bench-press", buildCohort({ ...MAN, heightCm: cm }))!;
  expect(bench(188) / bench(178)).toBeCloseTo(1.033, 3);
});

test("what no study stands behind gets no rank, and no muscle a number", () => {
  const d = recomputeAll(log([session("2026-12-14", ["pushup", null, 30], ["leg-press", 200, 10], ["seated-calf-raise", 60, 12], ["triceps-pushdown", 40, 12])]), NOW);
  expect(liftRanks(d, NOW)).toEqual({});
  expect(d.muscleEstimates).toEqual({});
  expect(standing(d).stats.strength).toBeNull();
});

test("the best of six weeks counts, then the last time, and a rank test keeps its place", () => {
  const old = session("2026-08-01", ["barbell-bench-press", 100, 5]);
  const recent = session("2026-12-01", ["barbell-bench-press", 80, 5]);
  expect(liftRanks(log([recent, old]), NOW)["barbell-bench-press"]).toMatchObject({ set: { kg: 80 }, old: false });
  expect(liftRanks(log([old]), NOW)["barbell-bench-press"]).toMatchObject({ set: { kg: 100 }, old: true });
  const test = scoreBenchmark("strength.bench_1rm", { kind: "max_load", load: { value: 95, unit: "kg" }, reps: 1 }, MAN, "2026-12-05T12:00:00.000Z");
  const d = recomputeAll(log([recent], MAN, { benchmarkResults: [test] }), NOW);
  expect(d.leafScores["strength.bench_1rm"]).toMatchObject({ rawSource: "benchmark", state: "measured", raw: { value: 95 } });
  expect(recomputeAll(log([recent]), NOW).leafScores["strength.bench_1rm"]).toMatchObject({ rawSource: "logged_set", state: "inferred" });
});

test("a muscle takes its best lift, and one from long ago only when nothing newer says anything", () => {
  const d = recomputeAll(log([session("2026-12-14", ["barbell-back-squat", 90, 5], ["barbell-bench-press", 70, 5], ["incline-bench-press", 90, 5]), session("2026-08-01", ["barbell-bench-press", 120, 5], ["hip-thrust", 160, 5])]), NOW);
  expect(d.muscleEstimates.chest!.exerciseId).toBe("incline-bench-press");
  expect(d.leafScores["strength.chest"].state).toBe("inferred");
  expect(d.muscleEstimates.glutes!.exerciseId).toBe("barbell-back-squat"); // the hip thrust ranks higher, but it's four months old
  expect(d.muscleEstimates.lat).toBeUndefined();
});

test("a session's new ranks are the lifts that got a letter, or a better one", () => {
  const before = session("2026-12-10", ["barbell-bench-press", 75, 7], ["barbell-back-squat", 95, 7]);
  const today = session("2026-12-19", ["barbell-bench-press", 85, 7], ["barbell-back-squat", 97.5, 7], ["barbell-curl", 25, 10], ["leg-press", 150, 10]);
  const got = newRanks(log([today, before]), today.id, NOW);
  expect(got.map((x) => [x.is.exerciseId, x.was != null])).toEqual([["barbell-bench-press", true], ["barbell-curl", false]]);
});

test("scores set against older standards are played back from the log, and nothing else is touched", () => {
  const d = recomputeAll(log([session("2026-12-14", ["barbell-bench-press", 80, 5], ["pullup", null, 8]), session("2026-11-10", ["barbell-bench-press", 70, 5])]), NOW);
  expect(replayLifts(d, NOW)).toBe(d);
  const stale = { ...d, leafScores: Object.fromEntries(Object.entries(d.leafScores).map(([id, x]) => [id, { ...x, normalizerVersion: "0", history: [{ at: "2026-01-01T00:00:00.000Z", percentileRaw: 0.99, cappedPercentile: 0.95 }] }])) };
  const now = replayLifts(stale, NOW).leafScores;
  expect(now["strength.chest"].history.map((p) => p.at.slice(0, 10))).toEqual(["2026-11-10", "2026-12-14"]);
  expect(now["strength.chest"].percentileRaw).toBeCloseTo(d.leafScores["strength.chest"].percentileRaw!, 9);
  expect(now["muscular_endurance.pullups_max"]).toBe(stale.leafScores["muscular_endurance.pullups_max"]);
});
