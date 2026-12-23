import { expect, test } from "bun:test";
import type { Session } from "../types";
import { monthAhead } from "./exerciseDetail";
import { NO_BESTS, beats, bestOf, bestsWith, effortsLike, effortsOf, metricsFor, repBests } from "./lifts";
import { setsLine } from "../components/feed/format";

const set = (kg: number | null, reps: number, sec?: number) => ({ id: "x", seq: 0, weight: kg == null ? null : { value: kg, unit: "kg" as const }, reps, durationSec: sec, rpe: null, restSec: null, targetHit: null });
const session = (day: number, ...entries: [string, ReturnType<typeof set>[]][]) =>
  ({ id: `s${day}`, createdAt: `2026-12-${String(day).padStart(2, "0")}T18:00:00Z`, title: "Push", build: { bodyweightKg: 80 }, entries: entries.map(([exerciseId, sets], i) => ({ id: `e${day}${i}`, exerciseId, sets })) }) as unknown as Session;
const BENCH = "barbell-bench-press";
const log = [
  session(9, [BENCH, [set(80, 8), set(90, 3)]], ["pullup", [set(null, 9)]], [BENCH, [set(60, 12)]]),
  session(5, [BENCH, [set(80, 8), set(75, 8)]], ["plank", [set(null, 0, 60)]]),
  session(1, [BENCH, [set(100, 1)]], ["pullup", [set(null, 11)]]),
];

test("an exercise done twice in a session is one effort", () => {
  const e = effortsOf(BENCH, log);
  expect(e.map((x) => [x.id, x.sets.length])).toEqual([["s9", 3], ["s5", 2], ["s1", 1]]);
  expect(e[1].volumeKg).toBe(80 * 8 + 75 * 8);
});

test("best set for each number of reps, without the ones a longer set already beats", () => {
  expect(repBests(effortsOf(BENCH, log)).map((b) => `${b.reps}×${b.kg} ${b.id}`)).toEqual(["1×100 s1", "3×90 s9", "8×80 s5", "12×60 s9"]);
});

test("records: by estimated max with weight, by reps without, never the first time", () => {
  const rows = (id: string, day: number) => effortsOf(id, log).find((x) => x.id === `s${day}`)!.sets;
  expect(beats(rows(BENCH, 1), NO_BESTS, "reps")).toBeNull();
  const was = bestsWith(NO_BESTS, rows(BENCH, 1));
  expect(beats(rows(BENCH, 9), was, "reps")).toMatchObject({ i: 0, kind: "est1rm" }); // 80 × 8 is worth more than 90 × 3
  expect(beats(rows("pullup", 9), bestsWith(NO_BESTS, rows("pullup", 1)), "reps")).toBeNull();
  expect(beats([{ weightKg: null, reps: 0, est1RM: null, sec: 75 }], { ...NO_BESTS, sec: 60 }, "time")).toMatchObject({ kind: "hold", value: 75, was: 60 });
});

test("an unloaded lift is charted by its reps, and a best keeps its first date", () => {
  expect(metricsFor("reps", effortsOf("pullup", log)).map((m) => m.name)).toEqual(["Reps", "Volume"]);
  const [, heaviest] = metricsFor("reps", effortsOf(BENCH, [...log, session(3, [BENCH, [set(100, 1)]])]));
  expect(bestOf(heaviest, effortsOf(BENCH, log))).toMatchObject({ value: 100, effort: { id: "s1" } });
});

test("a line of sets says a repeated load once", () => {
  const line = (i: number, id = BENCH) => setsLine(effortsOf(id, log)[i].sets, "metric").replace(/\u00a0/g, " ");
  expect([line(0), line(1), line(1, "pullup"), line(0, "plank")]).toEqual(["80 kg × 8 · 90 kg × 3 · 60 kg × 12", "80 kg × 8 · 75 kg × 8", "BW × 11", "1:00"]);
  const bare = (...reps: number[]) => setsLine(effortsOf(BENCH, [session(1, [BENCH, reps.map((n) => set(null, n))])])[0].sets, "metric");
  expect([bare(1), bare(1, 1), bare(12, 10)]).toEqual(["1 rep", "1, 1 reps", "12, 10 reps"]);
});

test("a run is set against others of its length", () => {
  const run = (day: number, km: number) => ({ id: `r${day}`, createdAt: `2026-12-${10 + day}T07:00:00Z`, title: "Easy run", build: {}, entries: [], cardio: [{ id: `c${day}`, distance: { value: km }, duration: { value: km * 6 } }] }) as unknown as Session;
  const runs = [run(3, 5.2), run(2, 10), run(1, 5)];
  expect(effortsLike("c3", runs)).toMatchObject({ noun: "run", km: 5.2, efforts: [{ id: "r3" }, { id: "r1" }] });
  expect(effortsLike("gone", runs)).toBeNull();
});

test("a month ahead follows a climb, caps it, and says nothing when there isn't one", () => {
  const at = (day: number, value: number) => ({ at: new Date(Date.UTC(2026, 9, day)).toISOString(), value });
  expect(monthAhead([at(1, 100), at(11, 101), at(21, 102)])).toBeCloseTo(105, 5);
  expect(monthAhead([at(1, 100), at(2, 120)])).toBeCloseTo(120 * 1.12, 5);
  expect([monthAhead([at(1, 100), at(21, 95)]), monthAhead([at(1, 100)]), monthAhead([at(1, 100), at(1, 101)])]).toEqual([null, null, null]);
});
