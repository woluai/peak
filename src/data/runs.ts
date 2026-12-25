// The route of each recorded run, kept apart from the log by the workout's id: the full track, and its map
// once the streets have been fetched. Streets come from OpenFreeMap (openfreemap.org, no account or key),
// which sees which tiles were asked for and never the route.

import { useEffect, useState } from "react";
import Pbf from "pbf";
import { VectorTile } from "@mapbox/vector-tile";
import { RUN_KEY, loadAt, removeAt, saveAt } from "../storage";
import { decodeTrack, type TrackPoint } from "../engine/run";
import { frameOf, routeOnly, tilesFor, withStreets, type Shape } from "../engine/runMap";
import type { RunMap } from "../types";

export type RunFile = { track: string; map?: RunMap };
/** A backup with its routes, by workout. */
export type Runs = Record<string, RunFile>;

const known = new Map<string, RunFile | null>();
const heard = new Set<(id: string) => void>();
const TRASH_KEY = "peak.run_trash.v1";

export async function saveRun(id: string, file: RunFile): Promise<boolean> {
  known.set(id, file);
  heard.forEach((f) => f(id));
  return saveAt(RUN_KEY + id, file);
}
export async function loadRun(id: string): Promise<RunFile | null> {
  if (!known.has(id)) known.set(id, await loadAt<RunFile>(RUN_KEY + id));
  return known.get(id) ?? null;
}
/** Sample runs, held here and never written. */
export const seedRun = (id: string, file: RunFile) => { known.set(id, file); };

export async function runsOf(ids: string[]): Promise<Runs> {
  const out: Runs = {};
  for (const id of ids) { const f = await loadRun(id); if (f) out[id] = f; }
  return out;
}

/** A deleted workout can still come back with Undo, so its route goes the next time the app starts. */
export async function trashRun(id: string) { await saveAt(TRASH_KEY, [...((await loadAt<string[]>(TRASH_KEY)) ?? []), id]); }
export async function emptyTrash(keep: Set<string>) {
  const ids = await loadAt<string[]>(TRASH_KEY);
  if (!ids?.length) return;
  for (const id of ids) if (!keep.has(id)) await removeAt(RUN_KEY + id);
  await removeAt(TRASH_KEY);
}

// ── Streets ──────────────────────────────────────────────────────────────────
export const TILES = "https://tiles.openfreemap.org/planet";
/** Photos from above, free and without a key (USGS, The National Map). They stop at the edge of the United States. */
export const PHOTOS = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}";
// ponytail: boxes, so a run just over the border in Canada or Mexico gets the button and an empty map. Swap in a paid worldwide source if that matters.
const PHOTOGRAPHED = [[24.4, 49.4, -125, -66.9], [18.8, 22.4, -160.4, -154.7], [51, 71.5, -170, -141], [17.6, 18.6, -67.4, -65.2]];
export const hasPhotos = (p: { lat: number; lon: number }) => PHOTOGRAPHED.some(([s, n, w, e]) => p.lat > s && p.lat < n && p.lon > w && p.lon < e);

let source: Promise<string> | null = null;
const tileUrl = () => (source ??= fetch(TILES).then((r) => r.json()).then((d: { tiles: string[] }) => d.tiles[0], (e) => { source = null; throw e; }));

async function readTile(url: string, t: { z: number; x: number; y: number }) {
  const r = await fetch(url.replace("{z}", String(t.z)).replace("{x}", String(t.x)).replace("{y}", String(t.y)));
  if (!r.ok) throw new Error(`Map tile ${r.status}`);
  const { layers } = new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer())));
  const shapes = ["transportation", "water", "waterway", "park", "landcover", "landuse"].flatMap((layer) => {
    const l = layers[layer];
    return l ? Array.from({ length: l.length }, (_, i) => l.feature(i)).filter((f) => layer !== "waterway" || f.properties.brunnel !== "tunnel").map((f): Shape => ({ layer, class: String(f.properties.class ?? ""), kind: f.type as Shape["kind"], lines: f.loadGeometry() })) : [];
  });
  return { ...t, extent: layers.transportation?.extent ?? 4096, shapes };
}

const drawing = new Map<string, Promise<void>>();
/** Draws a run's streets once and keeps them. Without a connection it's tried again the next time it's shown. */
function drawStreets(id: string, file: RunFile) {
  if (drawing.has(id)) return;
  drawing.set(id, (async () => {
    const points = decodeTrack(file.track), frame = frameOf(points), url = await tileUrl();
    const tiles = await Promise.all(tilesFor(frame).map((t) => readTile(url, t)));
    await saveRun(id, { ...file, map: withStreets(routeOnly(points, frame), frame, tiles) });
  })().catch(() => { /* offline */ }).finally(() => drawing.delete(id)));
}

const plain = new WeakMap<RunFile, RunMap>();
const plainMap = (f: RunFile): RunMap | undefined => {
  if (!plain.has(f)) { const p = decodeTrack(f.track); if (p.length) plain.set(f, routeOnly(p)); }
  return plain.get(f);
};

/** A recorded run's map, and its streets when they're allowed and in. Undefined while it's being read. */
export function useRunMap(id: string | null, streets: boolean): RunMap | null | undefined {
  const file = useRunFile(id);
  useEffect(() => { if (id && file && !file.map && streets) drawStreets(id, file); }, [id, file, streets]);
  if (!file) return id ? file : null;
  return (streets ? file.map : null) ?? plainMap(file) ?? null;
}
export function useRunFile(id: string | null): RunFile | null | undefined {
  const [file, setFile] = useState(() => (id ? known.get(id) : null));
  useEffect(() => {
    if (!id) return setFile(null);
    let on = true;
    const read = () => void loadRun(id).then((f) => { if (on) setFile(f); });
    const hear = (x: string) => { if (x === id) read(); };
    read();
    heard.add(hear);
    return () => { on = false; heard.delete(hear); };
  }, [id]);
  return file;
}
/** Its whole track, for splits and charts. */
export function useTrack(id: string | null): TrackPoint[] | null {
  const file = useRunFile(id);
  const [track, setTrack] = useState<{ text: string; points: TrackPoint[] } | null>(null);
  if (file && track?.text !== file.track) { const next = { text: file.track, points: decodeTrack(file.track) }; setTrack(next); return next.points; }
  return file ? track!.points : null;
}
