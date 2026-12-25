// An invented neighbourhood for the sample runs (views.html only): bent street grid, a river,
// a few parks, and a route that keeps to the streets. Runs recorded with Peak have real ones (sampleRun.ts).
import type { RunMap } from "../types";

type Node = [col: number, row: number];
const COLS = 12, ROWS = 8;

/** `turns` are the street corners where the run changes direction. */
export function mockMap(seed: number, turns: Node[], parks: [Node, Node][]): RunMap {
  const at = ([c, r]: Node) => {
    const x = -34 + c * 38 + 10 * Math.sin(r * 0.8 + seed) + 6 * Math.sin(c * 1.7 + seed);
    const y = -22 + r * 29 + 11 * Math.sin(c * 0.55 + seed) + 4 * Math.sin(r * 2.1);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const line = (pts: Node[]) => `M${pts.map(at).join("L")}`;
  /** Every corner between two on the same street. */
  const walk = ([a, b]: Node, [c, d]: Node): Node[] => {
    const n = Math.max(Math.abs(c - a), Math.abs(d - b));
    return Array.from({ length: n }, (_, i) => [a + ((c - a) * (i + 1)) / n, b + ((d - b) * (i + 1)) / n]);
  };
  const path = (corners: Node[]) => corners.slice(1).reduce<Node[]>((out, p, i) => [...out, ...walk(corners[i], p)], [corners[0]]);
  const cols = Array.from({ length: COLS + 1 }, (_, c) => line(path([[c, 0], [c, ROWS]])));
  const rows = Array.from({ length: ROWS + 1 }, (_, r) => line(path([[0, r], [COLS, r]])));
  const main = (_: string, i: number) => i % 4 === 2;
  return {
    route: line(path(turns)),
    roads: [...cols.filter(main), ...rows.filter(main)].join(""),
    lanes: [...cols, ...rows].join(""),
    parks: parks.map(([[a, b], [c, d]]) => `${line(path([[a, b], [c, b], [c, d], [a, d], [a, b]]))}Z`).join(""),
    water: line(Array.from({ length: 25 }, (_, i): Node => [i / 2, 5.5 + 0.9 * Math.sin(i * 0.33 + seed)])),
  };
}
