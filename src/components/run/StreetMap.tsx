// Peak — a map you can move: the one under a run as it happens, a finished run full screen, and everywhere
// you've run. MapLibre draws OpenFreeMap's streets in Peak's own teals (DESIGN.md → Route). Without a
// connection, or with streets turned off, it's the same map with only your route on it.

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as GlMap, StyleSpecification } from "maplibre-gl";
import { C, radius } from "../../theme";
import { PHOTOS, TILES } from "../../data/runs";
import { Icon } from "../Icon";

type Place = { lat: number; lon: number };
export type Line = Place[];

const ROAD = ["motorway", "trunk", "primary", "secondary", "tertiary"];
const wide = (at12: number, at16: number) => ["interpolate", ["exponential", 1.5], ["zoom"], 12, at12, 16, at16] as unknown as number;
function styleOf(streets: boolean, tall?: boolean): StyleSpecification {
  const src = { source: "streets" }, text = { "text-color": C.inkDust, "text-halo-color": C.panel, "text-halo-width": 1.5 };
  const name = ["coalesce", ["get", "name:latin"], ["get", "name"]] as unknown as string;
  return {
    version: 8,
    ...(streets ? { glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf" } : {}),
    sources: { ...(streets ? { streets: { type: "vector" as const, url: TILES } } : {}), ...(streets ? { photo: { type: "raster" as const, tiles: [PHOTOS], tileSize: 256, maxzoom: 16 } } : {}), route: { type: "geojson", data: lines([]) }, here: { type: "geojson", data: dot(null) } },
    layers: [
      { id: "ground", type: "background", paint: { "background-color": C.panel } },
      ...(!streets ? [] : [
        { id: "green", type: "fill", ...src, "source-layer": "landcover", filter: ["in", ["get", "class"], ["literal", ["wood", "grass"]]], paint: { "fill-color": C.body, "fill-opacity": 0.7 } },
        { id: "park", type: "fill", ...src, "source-layer": "park", paint: { "fill-color": C.body, "fill-opacity": 0.7 } },
        { id: "water", type: "fill", ...src, "source-layer": "water", paint: { "fill-color": C.ground } },
        { id: "river", type: "line", ...src, "source-layer": "waterway", filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "line-color": C.ground, "line-width": wide(1, 5) } },
        tall ? { id: "building", type: "fill-extrusion", ...src, "source-layer": "building", minzoom: 14, filter: ["!=", ["get", "hide_3d"], true], paint: { "fill-extrusion-color": C.overlay, "fill-extrusion-height": ["coalesce", ["get", "render_height"], 5], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": 0.75 } }
          : { id: "building", type: "fill", ...src, "source-layer": "building", minzoom: 14, paint: { "fill-color": C.field } },
        { id: "path", type: "line", ...src, "source-layer": "transportation", minzoom: 13, filter: ["in", ["get", "class"], ["literal", ["path", "track"]]], paint: { "line-color": C.overlay2, "line-width": wide(0.5, 2), "line-dasharray": [2, 1.5] } },
        { id: "lane", type: "line", ...src, "source-layer": "transportation", minzoom: 12, filter: ["in", ["get", "class"], ["literal", ["minor", "service"]]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.overlay, "line-width": wide(0.75, 6) } },
        { id: "road", type: "line", ...src, "source-layer": "transportation", filter: ["in", ["get", "class"], ["literal", ROAD]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.easy, "line-width": wide(1.5, 10) } },
        { id: "rail", type: "line", ...src, "source-layer": "transportation", minzoom: 13, filter: ["all", ["==", ["get", "class"], "rail"], ["!=", ["get", "brunnel"], "tunnel"]], paint: { "line-color": C.overlay2, "line-width": 1 } },
      ] as StyleSpecification["layers"]),
      ...(!streets ? [] : [
        { id: "road-name", type: "symbol", ...src, "source-layer": "transportation_name", minzoom: 14, layout: { "symbol-placement": "line", "text-field": name, "text-font": ["Noto Sans Regular"], "text-size": 12 }, paint: text },
        { id: "place", type: "symbol", ...src, "source-layer": "place", maxzoom: 15, filter: ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb", "neighbourhood"]]], layout: { "text-field": name, "text-font": ["Noto Sans Regular"], "text-size": 13 }, paint: text },
        { id: "photo", type: "raster", source: "photo", layout: { visibility: "none" }, paint: { "raster-fade-duration": 150 } }, // asked for only once it's shown
      ] as StyleSpecification["layers"]),
      { id: "route-edge", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.ground, "line-width": 8, "line-opacity": 0.8 } },
      { id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C.accent, "line-width": 4 } },
      { id: "here", type: "circle", source: "here", paint: { "circle-radius": 8, "circle-color": C.accent, "circle-stroke-color": C.ground, "circle-stroke-width": 3 } },
    ],
  };
}
const lines = (all: Line[]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "MultiLineString" as const, coordinates: all.map((l) => l.map((p) => [p.lon, p.lat])) } });
const dot = (p: Place | null) => ({ type: "FeatureCollection" as const, features: p ? [{ type: "Feature" as const, properties: {}, geometry: { type: "Point" as const, coordinates: [p.lon, p.lat] } }] : [] });

/** `here` is followed until the map is moved by hand. Without one, the whole route is in view.
 *  `inset` is how much of the bottom something else covers, `tall` stands the buildings up, `photo` shows them from above.
 *  A replay moves the map itself: it gets it from `onMap`, says when it has it (`led`), and hears when the whole route is asked for. */
export function StreetMap({ route, here, live, streets, color = C.accent, thin, still, credit = 8, inset = 0, tall, photo, led, onMap, onWhole, label }: {
  route: Line[]; here?: Place | null; live?: boolean; streets: boolean; color?: string; thin?: boolean; still?: boolean; credit?: number;
  inset?: number; tall?: boolean; photo?: boolean; led?: boolean; onMap?: (m: GlMap | null) => void; onWhole?: () => void; label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<GlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [away, setAway] = useState(false); // moved by hand
  const placed = useRef(false);

  useEffect(() => {
    let gone = false, m: GlMap | null = null;
    void import("maplibre-gl").then((gl) => {
      if (gone || !box.current) return;
      m = map.current = new gl.Map({ container: box.current, style: styleOf(streets, tall), center: [0, 20], zoom: 1, attributionControl: false, dragRotate: false, pitchWithRotate: false, interactive: !still, fadeDuration: 0, maxZoom: 18 });
      m.touchZoomRotate.disableRotation();
      if (inset) m.setPadding({ top: 0, left: 0, right: 0, bottom: inset });
      // Not "load", which waits for the streets: the route is there first, and without a connection it's all there is.
      m.once("style.load", () => { if (!gone) { setReady(true); onMap?.(m); } });
      m.on("dragstart", () => setAway(true));
      m.on("error", () => { /* a tile that didn't come: the route is still there */ });
    }).catch(() => setBroken(true)); // no WebGL
    return () => { gone = true; onMap?.(null); m?.remove(); map.current = null; placed.current = false; setReady(false); };
  }, [streets, still]);

  useEffect(() => {
    if (!ready) return;
    const m = map.current!;
    (m.getSource("route") as GeoJSONSource).setData(lines(route.filter((l) => l.length > 1)));
    m.setPaintProperty("route", "line-color", color);
    m.setPaintProperty("route", "line-width", thin ? 2 : 4);
    m.setPaintProperty("route-edge", "line-width", thin ? 0 : 8);
  }, [ready, route, color, thin]);

  useEffect(() => {
    if (!ready || !streets) return;
    map.current!.setLayoutProperty("photo", "visibility", photo ? "visible" : "none");
    map.current!.setLayoutProperty("building", "visibility", photo ? "none" : "visible");
  }, [ready, streets, photo]);

  const fit = () => {
    const m = map.current, all = route.flat();
    if (!m || !all.length) return;
    let [w, s, e, n] = [180, 90, -180, -90];
    for (const p of all) { w = Math.min(w, p.lon); e = Math.max(e, p.lon); s = Math.min(s, p.lat); n = Math.max(n, p.lat); }
    m.fitBounds([[w, s], [e, n]], { padding: 48, maxZoom: 16.5, bearing: 0, pitch: 0, animate: placed.current && !matchMedia("(prefers-reduced-motion: reduce)").matches, duration: m.getPitch() ? 900 : 280 });
    placed.current = true;
  };
  useEffect(() => { if (ready && !live && !placed.current) fit(); }, [ready, live, route]);

  const at = here ? `${here.lat},${here.lon}` : "";
  useEffect(() => {
    if (!ready) return;
    const m = map.current!;
    (m.getSource("here") as GeoJSONSource).setData(dot(here ?? null));
    if (!live || !here || away) return;
    if (placed.current) m.easeTo({ center: [here.lon, here.lat], duration: 280 });
    else { m.jumpTo({ center: [here.lon, here.lat], zoom: 15.5 }); placed.current = true; }
  }, [ready, at, live, away]);

  const was = useRef(led);
  useEffect(() => { if (was.current && !led && ready) { setAway(false); fit(); } was.current = led; }, [led, ready]);

  const back = () => { setAway(false); onWhole?.(); if (!live) fit(); };
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: C.panel, overflow: "hidden" }}>
      <div ref={box} role="img" aria-label={label} style={{ position: "absolute", inset: 0, opacity: ready ? 1 : 0, transition: "opacity 200ms ease-out" }} />
      {broken && <p style={{ margin: 0, padding: 24, fontSize: 15, color: C.inkDust }}>This device can't draw the map. The route is still kept.</p>}
      {(away || led) && !still && (
        <button type="button" className="pk-press" onClick={back} aria-label={live ? "Back to where you are" : "Show the whole route"}
          style={{ position: "absolute", right: 16, bottom: credit + 28, width: 44, height: 44, padding: 0, display: "grid", placeItems: "center", border: "none", borderRadius: radius.lg, background: C.ground, color: C.ink, cursor: "pointer" }}>
          <Icon name="target" />
        </button>
      )}
      {streets && !broken && (
        <div style={{ position: "absolute", right: 10, bottom: credit, fontSize: 11, lineHeight: "14px", color: photo ? C.ink : C.inkDust, textShadow: `0 0 3px ${C.ground}, 0 0 3px ${C.ground}${photo ? `, 0 0 6px ${C.ground}, 0 1px 2px ${C.ground}` : ""}` }}>
 {photo ? <a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>USDA, USGS The National Map</a> : <>
          <a href="https://openfreemap.org" target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>© OpenStreetMap</a></>}
        </div>
      )}
    </div>
  );
}
