// Peak — a finished run played back (DESIGN.md → Replay): the camera flies behind you while the line draws
// itself, with the distance, pace and time you had there. The ruler underneath is the run: drag it to look anywhere.

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { GeoJSONSource, Map as GlMap } from "maplibre-gl";
import { usePeak } from "../../store";
import { C, hexA, radius } from "../../theme";
import { labelStyle, nums } from "../ui";
import { Icon } from "../Icon";
import { figFar, figPace, joinFig } from "../feed/format";
import { useAwake } from "../workout/live";
import { hasPhotos } from "../../data/runs";
import { linesOf, paceAround, valueAt, type TrackPoint } from "../../engine/run";
import { drawer, headingAt, lengthOf, placeAt, turn } from "../../engine/replay";
import { distanceUnit, fmtClock } from "../../units";
import type { UnitSystem } from "../../types";
import { StreetMap } from "./StreetMap";
import { overMap, unitM } from "./RunScreen";

const FOOT = 216;             // px of the map the figures and the ruler sit on
const TILT = 55;              // degrees the camera leans while it follows
const ON_SCREEN = 170;        // px the ground moves in a second
const ARRIVE = 1400;          // ms the camera gets to come down before the run starts
const EASE = { place: 0.25, zoom: 0.4, turn: 0.8 }; // seconds the camera trails by

export const canReplay = (points: TrackPoint[]) => (points[points.length - 1]?.d ?? 0) >= 50;

type Player = { play: () => void; stop: () => void; whole: () => void; to: (d: number) => void; fling: (metresPerSec: number) => void };

/** Moves the map and the line, one frame at a time, and only while something is moving. */
function player(m: GlMap, points: TrackPoint[], calm: boolean, tell: { at: (s: number) => void; led: (on: boolean) => void; stopped: () => void }): Player & { gone: () => void } {
  const end = points[points.length - 1], length = lengthOf(end.d), rate = end.s / length, speed = end.d / length;
  const zoom = Math.max(13.5, Math.min(16.5, Math.log2((78_271.5 * Math.cos((end.lat * Math.PI) / 180) * ON_SCREEN) / speed)));
  const draw = drawer(points);
  let s = 0, playing = false, slide = 0, from = 0, was = 0, frame = 0;
  let cam: { lat: number; lon: number; zoom: number; pitch: number; bearing: number } | null = null;

  // Cut into few, big tiles (maxzoom): in small ones, pieces of a long line went missing as the camera moved on.
  m.addSource("replay", { type: "geojson", maxzoom: 13, data: { type: "FeatureCollection", features: [] } });
  // The line and the runner share a source, so one never gets ahead of the other.
  const line = { type: "line" as const, source: "replay", filter: ["!=", ["geometry-type"], "Point"] as never, layout: { "line-cap": "round" as const, "line-join": "round" as const } };
  m.addLayer({ id: "replay-edge", ...line, paint: { "line-color": C.ground, "line-width": 10, "line-opacity": 0.6 } });
  m.addLayer({ id: "replay-line", ...line, paint: { "line-color": C.accent, "line-width": 5.5 } });
  m.addLayer({ id: "replay-dot", type: "circle", source: "replay", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 7, "circle-color": C.ink, "circle-stroke-color": C.ground, "circle-stroke-width": 3 } });

  // ponytail: the whole line goes to the map again each frame, a few hundred points for most runs. Split off a finished part if ultras stutter.
  const show = (lines: boolean) => {
    const p = placeAt(points, s);
    (m.getSource("replay") as GeoJSONSource).setData({ type: "FeatureCollection", features: [
      ...(lines ? [{ type: "Feature" as const, properties: {}, geometry: { type: "MultiLineString" as const, coordinates: draw(s).map((l) => l.map((x) => [x.lon, x.lat])) } }] : []),
      { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [p.lon, p.lat] } },
    ] });
    tell.at(s);
  };
  // Following, only the part already run is drawn. From above, all of it is.
  const all = (on: boolean) => { for (const id of ["route", "route-edge"]) m.setLayoutProperty(id, "visibility", on ? "visible" : "none"); };
  const lead = () => { all(false); if (!calm) tell.led(true); };
  const whole = () => { all(true); show(false); tell.led(false); };

  /** Moves the camera toward where it should be. True once it's there. */
  const follow = (dt: number): boolean => {
    if (calm) return true;
    const p = placeAt(points, s), d = valueAt(points, "s", s, "d"), b = m.getCenter();
    cam ??= { lat: b.lat, lon: b.lng, zoom: m.getZoom(), pitch: m.getPitch(), bearing: m.getBearing() };
    const share = (sec: number) => 1 - Math.exp(-dt / sec), near = share(EASE.place), k = share(EASE.zoom);
    const to = headingAt(points, d, speed * 0.3, speed * 0.7) ?? cam.bearing;
    const next = { lat: cam.lat + (p.lat - cam.lat) * near, lon: cam.lon + (p.lon - cam.lon) * near, zoom: cam.zoom + (zoom - cam.zoom) * k, pitch: cam.pitch + (TILT - cam.pitch) * k, bearing: turn(cam.bearing, to, share(EASE.turn)) };
    cam = next;
    m.jumpTo({ center: [next.lon, next.lat], zoom: next.zoom, pitch: next.pitch, bearing: next.bearing });
    return Math.abs(zoom - next.zoom) < 0.005 && Math.abs(TILT - next.pitch) < 0.1 && Math.abs(turn(0, to - next.bearing, 1)) < 0.3 && Math.hypot(p.lat - next.lat, p.lon - next.lon) < 2e-6;
  };
  const step = (now: number) => {
    const dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    if (playing && now >= from) s = Math.min(end.s, s + dt * rate);
    if (slide) {
      const d = Math.max(0, Math.min(end.d, valueAt(points, "s", s, "d") + slide * dt));
      s = valueAt(points, "d", d, "s");
      slide *= Math.exp(-dt / 0.3);
      if (d === 0 || d === end.d || Math.abs(slide) < speed * 0.02) slide = 0;
    }
    show(true);
    const there = follow(dt);
    if (playing && s >= end.s) { stop(); whole(); return; }
    frame = playing || slide || !there ? requestAnimationFrame(step) : 0;
  };
  const go = () => { if (frame) return; cam = null; was = performance.now(); frame = requestAnimationFrame(step); };
  const stop = () => { playing = false; slide = 0; cancelAnimationFrame(frame); frame = 0; tell.stopped(); };
  // A hand on the map takes it over. Heard before the map hears it: moving the camera each frame cancels a drag.
  const hand = m.getCanvasContainer(), touched = ["pointerdown", "wheel"] as const;
  for (const e of touched) hand.addEventListener(e, stop, { capture: true, passive: true });
  show(false);
  return {
    play: () => {
      if (s >= end.s) s = 0;
      slide = 0; playing = true;
      from = calm || m.getPitch() > TILT - 5 ? 0 : performance.now() + ARRIVE;
      lead(); go();
    },
    stop,
    whole: () => { stop(); whole(); },
    to: (d) => { playing = false; slide = 0; s = valueAt(points, "d", d, "s"); lead(); go(); },
    fling: (v) => { slide = v; go(); },
    gone: () => { cancelAnimationFrame(frame); for (const e of touched) hand.removeEventListener(e, stop, { capture: true }); },
  };
}

export function Replay({ points, auto }: { points: TrackPoint[]; auto: boolean }) {
  const { data: { settings, unitSystem: sys } } = usePeak();
  const route = useMemo(() => linesOf(points), [points]);
  const [map, setMap] = useState<GlMap | null>(null);
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [led, setLed] = useState(false);
  const [photo, setPhoto] = useState(false);
  const run = useRef<Player | null>(null);
  useAwake(playing);

  const play = () => { setPlaying(true); run.current?.play(); };
  useEffect(() => {
    if (!map || !canReplay(points)) return;
    const p = player(map, points, matchMedia("(prefers-reduced-motion: reduce)").matches, { at: setS, led: setLed, stopped: () => setPlaying(false) });
    run.current = p;
    if (auto) play();
    return () => { run.current = null; p.gone(); };
  }, [map, points]);

  if (!canReplay(points)) return <StreetMap route={route} streets={settings.streets} credit={24} label="Map of the route" />;
  const end = points[points.length - 1], d = valueAt(points, "s", s, "d");
  const figures = [{ label: "Distance", ...figFar(d, sys) }, { label: "Pace", ...figPace(paceAround(points, d), sys) }, { label: "Moving time", value: fmtClock(s), unit: "" }];
  return (
    <div style={{ position: "relative", height: "100%" }}>
      <StreetMap route={route} streets={settings.streets} tall inset={FOOT} credit={FOOT - 14} photo={photo} led={led} onMap={setMap} onWhole={() => run.current?.whole()} label="Map of the route" />
      {settings.streets && hasPhotos(points[0]) && (
        <button type="button" className="pk-press" aria-pressed={photo} aria-label="Satellite" onClick={() => setPhoto(!photo)} style={{ ...overMap, position: "absolute", top: 12, right: 16, ...(photo ? { background: C.ink, color: C.ground } : {}) }}><Icon name="layers" /></button>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: FOOT, pointerEvents: "none", background: `linear-gradient(${hexA(C.ground, 0)}, ${hexA(C.ground, 0.86)} 34%, ${C.ground} 70%)` }} />
      <div style={{ ...nums, position: "absolute", left: 0, right: 0, bottom: 0, padding: "0 24px max(26px, env(safe-area-inset-bottom))" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          {figures.map((f) => (
            <div key={f.label}>
              <div style={{ ...labelStyle, color: C.inkDust }}>{f.label}</div>
              <div style={{ fontSize: 24, lineHeight: "30px", fontWeight: 600, whiteSpace: "nowrap" }}>{f.value}{f.unit && <span style={{ fontSize: 14, fontWeight: 500, color: C.inkDust }}>{"\u00a0"}{f.unit}</span>}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18 }}>
          <button type="button" className="pk-press" onClick={playing ? () => run.current?.stop() : play} disabled={!map} aria-label={playing ? "Pause" : s >= end.s ? "Play again" : "Play"}
            style={{ width: 52, height: 52, flexShrink: 0, padding: 0, display: "grid", placeItems: "center", border: "none", borderRadius: 26, background: C.overlay, color: C.ink, cursor: "pointer" }}>
            <Icon name={playing ? "pause" : "play"} size={24} stroke={playing ? 2.5 : 1.5} fill={!playing} />
          </button>
          <Ruler d={d} total={end.d} sys={sys} onPick={(x) => run.current?.to(x)} onHold={() => run.current?.stop()} onFling={(v) => run.current?.fling(v)} />
        </div>
      </div>
    </div>
  );
}

// ── The ruler ────────────────────────────────────────────────────────────────
const UNIT_PX = 140, TICK = 7, EDGE = "linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent)";
/** The run as a ruler that slides under a needle: a tick each twentieth of a kilometre or mile, coral once it's been run. */
function Ruler({ d, total, sys, onPick, onHold, onFling }: { d: number; total: number; sys: UnitSystem; onPick: (d: number) => void; onHold: () => void; onFling: (v: number) => void }) {
  const unit = unitM(sys), px = UNIT_PX / unit, x = -d * px;
  const drag = useRef<{ x: number; d: number; v: number; at: number; last: number } | null>(null);
  const keep = (v: number) => Math.max(0, Math.min(total, v));
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onHold();
    drag.current = { x: e.clientX, d, v: 0, at: e.timeStamp, last: e.clientX };
  };
  const move = (e: PointerEvent) => {
    const g = drag.current;
    if (!g || e.clientX === g.last) return;
    const v = ((g.last - e.clientX) / px / Math.max(1, e.timeStamp - g.at)) * 1000;
    g.v = g.v * 0.4 + v * 0.6; g.at = e.timeStamp; g.last = e.clientX;
    onPick(keep(g.d + (g.x - e.clientX) / px));
  };
  const up = (e: PointerEvent) => {
    const g = drag.current;
    drag.current = null;
    if (g && e.timeStamp - g.at < 80 && Math.abs(g.v) * px > 60) onFling(g.v); // let go while moving
  };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -1, PageUp: 1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? total : by ? keep(d + by * unit) : null;
    if (to == null) return;
    e.preventDefault(); onHold(); onPick(to);
  };
  const strip = (color: string) => <div style={{ position: "absolute", left: 0, top: 0, width: total * px + 1.5, height: 26, transform: `translateX(${x}px)`, background: `repeating-linear-gradient(90deg, ${color} 0 1.5px, transparent 1.5px ${TICK}px)` }} />;
  const near = Math.round(d / unit);
  return (
    <div role="slider" tabIndex={0} aria-label="Place in the run" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(d)} aria-valuetext={joinFig(figFar(d, sys))}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} onKeyDown={key}
      style={{ position: "relative", flex: 1, height: 60, touchAction: "none", cursor: "grab", userSelect: "none", WebkitUserSelect: "none", borderRadius: radius.sm }}>
      <div aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", WebkitMaskImage: EDGE, maskImage: EDGE }}>
        <div style={{ position: "absolute", top: 9, left: 0, width: "50%", height: 26, overflow: "hidden" }}><div style={{ position: "absolute", left: "100%" }}>{strip(C.accent)}</div></div>
        <div style={{ position: "absolute", top: 9, left: "50%", right: 0, height: 26, overflow: "hidden" }}>{strip(C.ghost)}</div>
        {[-2, -1, 0, 1, 2].map((i) => near + i).filter((n) => n >= 0 && n * unit <= total).map((n) => (
          <span key={n} style={{ position: "absolute", top: 42, left: "50%", fontSize: 12, lineHeight: "16px", fontWeight: 500, color: C.inkDust, whiteSpace: "nowrap", transform: `translateX(calc(${x + n * UNIT_PX}px - 50%))` }}>{n ? `${n} ${distanceUnit(sys)}` : "Start"}</span>
        ))}
      </div>
      <div aria-hidden style={{ position: "absolute", left: "50%", top: 4, width: 3, height: 36, marginLeft: -1.5, borderRadius: 1.5, background: C.ink }} />
    </div>
  );
}
