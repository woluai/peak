// Peak — the streets around a run, drawn once and kept: vector tiles in, a few SVG paths out. PURE.
// Paths are in units of half a pixel or so, whole numbers only, which keeps a map to some tens of kilobytes.

import type { RunMap } from "../types";
import { linesOf, thin } from "./run";

type Place = { lat: number; lon: number };
export type Box = [x: number, y: number, w: number, h: number];

/** Longitude and latitude on the square Mercator world, 0 to 1. */
export const worldOf = ({ lat, lon }: Place): [number, number] => {
  const s = Math.sin((lat * Math.PI) / 180);
  return [(lon + 180) / 360, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
};

export const MAP_W = 390;
/** The part of a map to show at a height: the route inside its margins, clear of a card's faded end. */
export function viewOf([x, y, w, h]: Box, height: number, fade?: boolean): Box {
  const side = 32, top = 26, bottom = fade ? height * 0.42 : 26;
  const s = Math.min((MAP_W - 2 * side) / w, (height - top - bottom) / h); // pixels to a unit
  return [x + w / 2 - MAP_W / 2 / s, y + h / 2 - (top + (height - top - bottom) / 2) / s, MAP_W / s, height / s];
}
/** Every height it's drawn at. */
const SHOWN: [number, boolean][] = [[180, true], [180, false], [300, false]];

const SMALLEST = 260; // metres: a lap of a track is still shown with some street around it
export type Frame = { box: Box; proj: [number, number, number]; area: Box };
/** Where the paths' own units lie on the world, and how much of it to draw. */
export function frameOf(points: Place[]): Frame {
  const at = points.map(worldOf);
  const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
  const min = (a: number[]) => a.reduce((x, y) => Math.min(x, y)), max = (a: number[]) => a.reduce((x, y) => Math.max(x, y));
  const least = SMALLEST / 40_075_016 / Math.cos((points[0].lat * Math.PI) / 180);
  const grow = (a: number, b: number): [number, number] => { const by = Math.max(0, least - (b - a)) / 2; return [a - by, b + by]; };
  const [x0, x1] = grow(min(xs), max(xs)), [y0, y1] = grow(min(ys), max(ys));
  const k = 2 * Math.min(326 / (x1 - x0), 248 / (y1 - y0));
  const box: Box = [0, 0, (x1 - x0) * k, (y1 - y0) * k];
  const views = SHOWN.map(([h, fade]) => viewOf(box, h, fade));
  const left = min(views.map((v) => v[0])), top = min(views.map((v) => v[1]));
  const area: Box = [left - 20, top - 20, max(views.map((v) => v[0] + v[2])) - left + 40, max(views.map((v) => v[1] + v[3])) - top + 40];
  return { box, proj: [x0, y0, k], area };
}
export const placeOn = (p: Place, [x0, y0, k]: [number, number, number]): [number, number] => { const [x, y] = worldOf(p); return [(x - x0) * k, (y - y0) * k]; };

/** "M12 40l3-2": whole units, steps that go nowhere left out. */
function path(line: [number, number][], close = false): string {
  let out = "", was: [number, number] | null = null;
  for (const [x, y] of line) {
    const at: [number, number] = [Math.round(x), Math.round(y)];
    if (!was) out = `M${at[0]} ${at[1]}`;
    else {
      const [dx, dy] = [at[0] - was[0], at[1] - was[1]];
      if (!dx && !dy) continue;
      out += `l${dx}${dy < 0 ? "" : " "}${dy}`;
    }
    was = at;
  }
  return out.includes("l") ? out + (close ? "z" : "") : "";
}

const round1 = (n: number) => Math.round(n * 10) / 10;
/** The route alone, over nothing: what shows until the streets are in, or without a connection. */
export function routeOnly(points: (Place & { cut?: boolean })[], f = frameOf(points)): RunMap {
  const route = linesOf(thin(points, 2)).map((l) => l.map((p, i) => `${i ? "L" : "M"}${placeOn(p, f.proj).map(round1).join(" ")}`).join("")).join("");
  return { route, roads: "", lanes: "", parks: "", water: "", lakes: "", box: f.box.map(round1) as Box, proj: f.proj };
}

/** A tile's shapes, however it was read: `class` as OpenMapTiles names it. */
export type Shape = { layer: string; class: string; kind: 1 | 2 | 3; lines: { x: number; y: number }[][] };
export type Tile = { z: number; x: number; y: number };
export type ReadTile = Tile & { extent: number; shapes: Shape[] };

/** The tiles that cover it, at the zoom that looks right for its size. */
export function tilesFor({ proj: [x0, y0, k], area }: Frame): Tile[] {
  const z = Math.max(6, Math.min(14, Math.round(Math.log2(k / 2 / 512)))), n = 2 ** z;
  const span = (from: number, size: number, o: number): number[] => {
    const a = Math.floor((from / k + o) * n), b = Math.floor(((from + size) / k + o) * n);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  };
  return span(area[1], area[3], y0).filter((y) => y >= 0 && y < n).flatMap((y) => span(area[0], area[2], x0).map((x) => ({ z, x: ((x % n) + n) % n, y })));
}

const ROADS = new Set(["motorway", "trunk", "primary", "secondary", "tertiary"]);
const LANES = new Set(["minor", "path", "track", "motorway_construction", "raceway"]);
const GREEN = new Set(["wood", "grass", "park", "nature_reserve", "national_park", "cemetery", "pitch", "protected_area"]);
export function withStreets(base: RunMap, { proj: [x0, y0, k], area: [ax, ay, aw, ah] }: Frame, tiles: ReadTile[]): RunMap {
  const out = { roads: "", lanes: "", parks: "", water: "", lakes: "" };
  for (const t of tiles) {
    const n = 2 ** t.z;
    for (const s of t.shapes) {
      const into = s.layer === "transportation" ? (s.kind !== 2 ? null : ROADS.has(s.class) ? "roads" : LANES.has(s.class) ? "lanes" : null)
        : s.layer === "water" ? "lakes"
          : s.layer === "waterway" ? (s.class === "river" || s.class === "canal" ? "water" : null)
            : s.layer === "park" || s.layer === "landcover" || s.layer === "landuse" ? (GREEN.has(s.class) ? "parks" : null) : null;
      if (!into || (s.kind !== 3) === (into === "lakes" || into === "parks")) continue;
      for (const line of s.lines) {
        const at = line.map((p): [number, number] => [((t.x + p.x / t.extent) / n - x0) * k, ((t.y + p.y / t.extent) / n - y0) * k]);
        const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
        if (Math.max(...xs) < ax || Math.min(...xs) > ax + aw || Math.max(...ys) < ay || Math.min(...ys) > ay + ah) continue;
        out[into] += path(at, s.kind === 3);
      }
    }
  }
  return { ...base, ...out };
}
