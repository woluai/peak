import { expect, test } from "bun:test";
import { BLINK, HOP, MOODS, SHUT, glance, hop, lid, within } from "./coachLife";

test("a glance never leaves the face, and is held for a while", () => {
  for (const h of Object.values(MOODS)) for (let i = 0; i < 500; i++) {
    const g = glance(h);
    expect(Math.hypot(g.x, g.y)).toBeLessThanOrEqual(1.0001);
    expect(g.hold).toBeGreaterThanOrEqual(h.pace[0]);
    expect(g.hold).toBeLessThanOrEqual(h.pace[1]);
  }
  expect(within({ x: 30, y: 40 })).toEqual({ x: 0.6, y: 0.8 });
});

test("a blink shuts and opens again, and a hop lands where it began", () => {
  expect([lid(-1), lid(0), lid(BLINK), lid(9)]).toEqual([1, 1, 1, 1]);
  expect(lid(BLINK * SHUT)).toBeCloseTo(0);
  expect(hop(HOP / 2).up).toBeCloseTo(1);
  expect([hop(0), hop(HOP), hop(-10)]).toEqual(Array(3).fill({ up: 0, stretch: 0 }));
});
