import { expect, test } from "bun:test";
import { drawer, headingAt, lengthOf, placeAt, turn } from "./replay";
import { paceAround, type TrackPoint } from "./run";

// 1 km north at 4 m/s, a pause and 500 m by bus, then 1 km east at 2.5 m/s.
const M = 1 / 111_195;
const leg = (n: number, v: number, from: { d: number; s: number; t: number }, at: (d: number) => [number, number]): TrackPoint[] =>
  Array.from({ length: Math.floor(n / v) + 1 }, (_, i) => { const [lat, lon] = at(i * v); return { t: from.t + i * 1000, lat, lon, alt: null, d: from.d + i * v, s: from.s + i, ...(i ? {} : { cut: true }) }; });
const north = leg(1000, 4, { d: 0, s: 0, t: 0 }, (d) => [d * M, 0]), a = north.at(-1)!;
const points = [...north, ...leg(1000, 2.5, { d: a.d, s: a.s, t: a.t + 600_000 }, (d) => [1500 * M, d * M])];

test("the line ends on the runner, and a pause isn't drawn across", () => {
  const draw = drawer(points);
  const half = draw(125.5);
  expect(half.length).toBe(1);
  expect(half[0].at(-1)!.lat).toBeCloseTo(502 * M, 8);
  expect(half[0].at(-1)).toEqual(placeAt(points, 125.5));
  const all = draw(points.at(-1)!.s);
  expect(all.length).toBe(2);
  expect(all[1][0].lat).toBeCloseTo(1500 * M, 8);
  expect(all[1].at(-1)!.lon).toBeCloseTo(1000 * M, 8);
  expect(draw(0)[0].every((p) => p.lat === 0)).toBe(true);
});
test("it faces where it's going, and turns the short way", () => {
  expect(headingAt(points, 300, 50, 100)).toBeCloseTo(0, 5);
  expect(headingAt(points, 1500, 50, 100)).toBeCloseTo(90, 1);
  expect(headingAt(points, 2000, 0, 100)).toBeNull();
  expect(turn(350, 10, 0.5)).toBe(360);
  expect(turn(-170, 170, 0.5)).toBe(-180);
  expect(turn(10, 350, 1)).toBe(-10);
});
test("pace is what was run there", () => {
  expect(paceAround(points, 400)).toBeCloseTo(250, 1);
  expect(paceAround(points, 1600)).toBeCloseTo(400, 1);
  expect(paceAround(points, 0)).toBeCloseTo(250, 1);
});
test("neither over at once nor endless", () => {
  expect([200, 5000, 25_000, 42_195].map((m) => Math.round(lengthOf(m)))).toEqual([14, 18, 43, 60]);
});
