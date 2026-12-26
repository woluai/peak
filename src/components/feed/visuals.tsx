// Peak — the feed's pictures (DESIGN.md → Feed entry, Week strip): set ladder,
// session-load body map, recent cardio efforts, score track, day columns. Solid
// is what you did, ghost is before or planned, coral is load.

import type { ReactNode } from "react";
import { C, FATIGUE_RAMP } from "../../theme";
import { labelStyle, nums } from "../ui";
import { FRONT, BACK } from "../../data/bodyGeometry";
import { MUSCLE_TO_SVG } from "../../data/muscleMap";
import { Icon, type IconName } from "../Icon";
import type { Best, Effort, LadderSet } from "../../engine/feed";
import type { SessionMuscleShare } from "../../engine/sessionDetail";
import type { RunMap, UnitSystem } from "../../types";
import { figKm, figPace, type StatFigure } from "./format";
import { MAP_W, placeOn, viewOf } from "../../engine/runMap";

export function Stats({ items, size = 24 }: { items: (StatFigure & { label: string })[]; size?: number }) {
  return (
    <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
      {items.map((s) => (
        <div key={s.label}>
          <div style={labelStyle}>{s.label}</div>
          <div style={{ ...nums, fontSize: size, lineHeight: "30px", fontWeight: 600, color: C.ink, whiteSpace: "nowrap" }}>
            {s.value}
            {s.unit && <span style={{ fontSize: 14, fontWeight: 500, color: C.inkDust }}>{"\u00a0"}{s.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

const BEST_ICON: Record<Best["kind"], IconName> = { est1rm: "up", reps: "up", hold: "timer", longest: "route", longestTime: "route", fastest: "timer", stretch: "timer" };
/** The mark beside a record, by what kind it is. */
export const BestMark = ({ kind = "est1rm", size = 18, label }: { kind?: Best["kind"]; size?: number; label?: string }) => (
  <span role={label && "img"} aria-label={label} style={{ display: "inline-flex", flexShrink: 0, verticalAlign: "middle", color: C.accent }}><Icon name={BEST_ICON[kind]} size={size} stroke={1.8} /></span>
);

export function BestLine({ children }: { children: ReactNode }) {
  return (
    <div style={{ ...nums, display: "flex", gap: 6, marginTop: 14, fontSize: 15, color: C.ink }}>
      <BestMark />
      <span style={{ minWidth: 0 }}>{children}</span>
    </div>
  );
}

export function CoachLine({ children, top = 14 }: { children: ReactNode; top?: number }) {
  return (
    <div style={{ marginTop: top }}>
      <div style={{ ...labelStyle, marginBottom: 3 }}>Coach</div>
      <div style={{ ...nums, fontSize: 16, lineHeight: "24px", color: C.ink, maxWidth: "38ch" }}>{children}</div>
    </div>
  );
}

/** One bar per set (load × reps, or reps), last session's as thin outlines. */
export function SetLadder({ sets, prev, bodyweight, h = 92 }: { sets: LadderSet[]; prev?: LadderSet[] | null; bodyweight: boolean; h?: number }) {
  const all = [...sets, ...(prev ?? [])];
  const byReps = bodyweight || all.some((s) => !s.kg);
  const val = (s: LadderSet) => (byReps ? s.reps : s.kg! * s.reps);
  const max = Math.max(...all.map(val), 1);
  const n = Math.max(sets.length, prev?.length ?? 0);
  const pct = (s: LadderSet) => `${(val(s) / max) * 100}%`;
  return (
    <div role="img" aria-label={`Reps per set: ${sets.map((s) => s.reps).join(", ")}`} style={{ display: "flex", alignItems: "flex-end", gap: n > 8 ? 3 : 8, height: h }}>
      {Array.from({ length: n }, (_, i) => {
        const now = sets[i];
        const was = prev?.[i];
        return (
          <div key={i} style={{ flex: 1, maxWidth: 46, minWidth: 0, height: "100%", display: "flex", alignItems: "flex-end", gap: 2 }}>
            {prev && <div style={{ width: n > 8 ? 4 : 8, flexShrink: 0, height: was ? pct(was) : 0, borderRadius: 3, border: was ? `1.5px solid ${C.inkWorn}` : "none" }} />}
            <div style={{ ...nums, flex: 1, minWidth: 0, height: now ? pct(now) : 0, minHeight: now ? 18 : 0, borderRadius: 3, background: C.ink, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 2, fontSize: 13, lineHeight: "18px", fontWeight: 600, color: C.ground }}>
              {now?.reps}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const RAMP_TOP = FATIGUE_RAMP.length - 1;

type Load = Pick<SessionMuscleShare, "group" | "share">;
/** How hard each drawn area worked beside the hardest, 0 to 1. Front and side delts share one, which shows the harder of the two. */
export function areaLoads(muscles: Load[]): Record<string, number> {
  const max = Math.max(...muscles.map((m) => m.share), 1e-4);
  const load: Record<string, number> = {};
  for (const m of muscles) for (const k of MUSCLE_TO_SVG[m.group].svgKeys) load[k] = Math.max(load[k] ?? 0, m.share / max);
  return load;
}

/** Small front and back maps tinted by each muscle's share of the work. */
export function BodyLoad({ muscles, w, edge = C.panel }: { muscles: Load[]; w: number; edge?: string }) {
  const load = areaLoads(muscles);
  return (
    <div style={{ display: "flex", gap: w / 8, flexShrink: 0 }}>
      {[FRONT, BACK].map((g, i) => (
        <svg key={i} viewBox={g.viewBox} style={{ width: w, display: "block" }} role="img" aria-label={`${i ? "Back" : "Front"} muscles by load`}>
          <path d={g.silhouette} fill={C.body} />
          {Object.entries(g.muscles).map(([id, d]) => (
            <path key={id} d={d} fill={load[id] ? loadColor(load[id]) : C.body} stroke={edge} strokeWidth={3} />
          ))}
        </svg>
      ))}
    </div>
  );
}

/** The work-done colour for a muscle beside the hardest worked, in (0, 1]. */
export const loadColor = (rel: number): string => FATIGUE_RAMP[Math.max(1, Math.round(rel * RAMP_TOP))];

export function ClayKey() {
  return (
    <div style={{ ...labelStyle, display: "flex", alignItems: "center", gap: 4 }}>
      <span style={{ marginRight: 2 }}>Fewer sets</span>
      {FATIGUE_RAMP.slice(1).map((c) => <span key={c} style={{ width: 12, height: 6, borderRadius: 2, background: c }} />)}
      <span style={{ marginLeft: 2 }}>More</span>
    </div>
  );
}

/** This effort against earlier ones of the same activity, with pace. */
export function EffortBars({ efforts, sys, h = 56 }: { efforts: Effort[]; sys: UnitSystem; h?: number }) {
  const byKm = efforts[efforts.length - 1].km != null;
  const val = (e: Effort) => (byKm ? e.km! : e.min);
  const max = Math.max(...efforts.map(val), 1e-4);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
      {efforts.map((e, i) => {
        const now = i === efforts.length - 1;
        const top = byKm ? figKm(e.km!, sys).value : String(Math.round(e.min));
        return (
          <div key={e.id} style={{ ...nums, flex: 1, maxWidth: 64, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <span style={{ ...labelStyle, color: now ? C.ink : C.inkWorn }}>{top}</span>
            <div style={{ width: "100%", height: Math.max(3, (val(e) / max) * h), borderRadius: 3, background: now ? C.accent : C.easy }} />
            {byKm && <span style={{ ...labelStyle, color: now ? C.ink : C.inkWorn }}>{figPace((e.min * 60) / e.km!, sys).value}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Where a run went: quiet teal streets, the route in coral. Runs to both edges of its box; `fade` dissolves the bottom.
 *  `dot` is one place on it, while a chart below is being read. */
export function RouteMap({ map, h = 180, fade, dot }: { map: RunMap | null; h?: number; fade?: boolean; dot?: { lat: number; lon: number } | null }) {
  const mask = fade ? "linear-gradient(#000 45%, transparent 97%)" : undefined;
  const view = map?.box ? viewOf(map.box, h, fade) : [0, 0, MAP_W, 180];
  const at = map?.proj && dot ? placeOn(dot, map.proj) : null;
  // Lines keep their width however far the map is zoomed.
  const line = (d: string, stroke: string, strokeWidth: number) => d && <path d={d} stroke={stroke} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />;
  return (
    <div style={{ position: "relative", height: h, background: C.panel, WebkitMaskImage: mask, maskImage: mask }}>
      {map && (
        <svg viewBox={view.join(" ")} preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of the route" style={{ display: "block", width: "100%", height: h }}>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {!map.box && line(map.lanes, C.overlay, 1.5)}
            <path d={map.parks} fill={C.body} />
            {map.lakes && <path d={map.lakes} fill={C.ground} />}
            {line(map.water, C.ground, map.box ? 4 : 15)}
            {map.box && line(map.lanes, C.overlay, 1.5)}
            {line(map.roads, C.easy, map.box ? 2.5 : 4)}
            {line(map.route, C.panel, 8)}
            {line(map.route, C.accent, 3.5)}
          </g>
          {at && <path d={`M${at[0]} ${at[1]}h0`} stroke={C.ink} strokeWidth={13} strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        </svg>
      )}
      {map?.box && map.roads && <span style={{ position: "absolute", right: 10, [fade ? "top" : "bottom"]: 6, fontSize: 11, lineHeight: "14px", color: C.inkDust }}>© OpenMapTiles © OpenStreetMap</span>}
    </div>
  );
}

/** A rating on 0–100: solid dot now, open dot for the previous test. */
export function ScoreTrack({ score, prev }: { score: number; prev: number | null }) {
  const dot = (at: number, style: React.CSSProperties) => (
    <span style={{ position: "absolute", top: 2, left: `calc(${at}% - 6px)`, width: 12, height: 12, borderRadius: 6, ...style }} />
  );
  return (
    <div role="img" aria-label={`Score ${score} of 100${prev == null ? "" : `, previously ${prev}`}`}>
      <div style={{ position: "relative", height: 16, margin: "0 6px" }}>
        <span style={{ position: "absolute", top: 7, left: 0, right: 0, height: 2, background: C.ghost }} />
        {prev != null && dot(prev, { border: `2px solid ${C.inkWorn}`, background: C.ground })}
        {dot(score, { background: C.ink })}
      </div>
      <div style={{ ...labelStyle, ...nums, display: "flex", justifyContent: "space-between" }}>
        <span>0</span>
        <span>100</span>
      </div>
    </div>
  );
}
