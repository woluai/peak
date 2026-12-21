// Peak — the feed's pictures (DESIGN.md → Feed entry, Week strip): set ladder,
// session-load body map, recent cardio efforts, score track, day columns. Chalk
// is what you did, ghost is before or planned, clay is load, cobalt is now.

import type { ReactNode } from "react";
import { C, FATIGUE_RAMP } from "../../theme";
import { labelStyle, nums } from "../ui";
import { FRONT, BACK } from "../../data/bodyGeometry";
import { MUSCLE_TO_SVG } from "../../data/muscleMap";
import type { Effort, LadderSet } from "../../engine/feed";
import type { SessionMuscleShare } from "../../engine/sessionDetail";
import type { UnitSystem } from "../../types";
import { figKm, figPace, type Figure } from "./format";

export function Stats({ items, size = 24 }: { items: (Figure & { label: string })[]; size?: number }) {
  return (
    <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
      {items.map((s) => (
        <div key={s.label}>
          <div style={labelStyle}>{s.label}</div>
          <div style={{ ...nums, fontSize: size, lineHeight: "30px", fontWeight: 650, color: C.ink, whiteSpace: "nowrap" }}>
            {s.value}
            {s.unit && <span style={{ fontSize: 12, fontWeight: 500, color: C.inkDust }}>{"\u00a0"}{s.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export const Star = () => <span style={{ color: C.accent }}>★</span>;

export function BestLine({ children }: { children: ReactNode }) {
  return (
    <div style={{ ...nums, display: "flex", gap: 6, marginTop: 14, fontSize: 13, color: C.ink }}>
      <Star />
      <span style={{ minWidth: 0 }}>{children}</span>
    </div>
  );
}

export function CoachLine({ children, top = 14 }: { children: ReactNode; top?: number }) {
  return (
    <div style={{ marginTop: top }}>
      <div style={{ ...labelStyle, marginBottom: 3 }}>Coach</div>
      <div style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.ink, maxWidth: "38ch" }}>{children}</div>
    </div>
  );
}

/** One chalk bar per set (load × reps, or reps), last session's as thin ghost outlines. */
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
            <div style={{ ...nums, flex: 1, minWidth: 0, height: now ? pct(now) : 0, minHeight: now ? 18 : 0, borderRadius: 3, background: C.ink, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 2, fontSize: 11, lineHeight: "14px", fontWeight: 600, color: C.ground }}>
              {now?.reps}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const RAMP_TOP = FATIGUE_RAMP.length - 1;

/** Small front and back maps tinted by each muscle's share of this session's work. */
export function BodyLoad({ muscles, w }: { muscles: SessionMuscleShare[]; w: number }) {
  const load: Record<string, number> = {};
  for (const m of muscles) for (const k of MUSCLE_TO_SVG[m.group].svgKeys) load[k] = (load[k] ?? 0) + m.share;
  const max = Math.max(...Object.values(load), 1e-4);
  return (
    <div style={{ display: "flex", gap: w / 8, flexShrink: 0 }}>
      {[FRONT, BACK].map((g, i) => (
        <svg key={i} viewBox={g.viewBox} style={{ width: w, display: "block" }} role="img" aria-label={`${i ? "Back" : "Front"} muscles by session load`}>
          <path d={g.silhouette} fill={C.overlay} />
          {Object.entries(g.muscles).map(([id, d]) => (
            <path key={id} d={d} fill={load[id] ? loadColor(load[id] / max) : C.overlay} stroke={C.ground} strokeWidth={3} />
          ))}
        </svg>
      ))}
    </div>
  );
}

/** Clay step for a muscle's load relative to the session's heaviest, in (0, 1]. */
export const loadColor = (rel: number): string => FATIGUE_RAMP[Math.max(1, Math.round(rel * RAMP_TOP))];

export function ClayKey() {
  return (
    <div style={{ ...labelStyle, display: "flex", alignItems: "center", gap: 4 }}>
      <span style={{ marginRight: 2 }}>Light</span>
      {FATIGUE_RAMP.slice(1).map((c) => <span key={c} style={{ width: 12, height: 6, borderRadius: 2, background: c }} />)}
      <span style={{ marginLeft: 2 }}>Heavy</span>
    </div>
  );
}

/** This effort (chalk) against earlier ones of the same activity (ghost), with pace. */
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
          <div key={e.id} style={{ ...nums, flex: 1, maxWidth: 44, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <span style={{ ...labelStyle, color: now ? C.ink : C.inkWorn }}>{top}</span>
            <div style={{ width: "100%", maxWidth: 24, height: Math.max(3, (val(e) / max) * h), borderRadius: 3, background: now ? C.ink : C.ghost }} />
            {byKm && <span style={{ ...labelStyle, color: now ? C.ink : C.inkWorn }}>{figPace((e.min * 60) / e.km!, sys).value}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** A rating on 0–100: chalk dot now, ghost dot for the previous test. */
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

export type DayColumn = { letter: string; state: "done" | "planned" | "today" | "rest"; minutes: number; isToday?: boolean };

/** Seven days: chalk bar sized by minutes, ghost outline planned, cobalt outline today, dash rest. */
export function DayColumns({ days, h = 48 }: { days: DayColumn[]; h?: number }) {
  const max = Math.max(...days.map((d) => d.minutes), 60);
  const planned = Math.round(h * 0.6);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
      {days.map((d, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <div style={{ height: h + 16, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 3 }}>
            {d.state === "done" ? (
              <>
                <span style={{ ...labelStyle, ...nums }}>{d.minutes || "✓"}</span>
                <div style={{ width: 20, height: d.minutes ? Math.max(6, (d.minutes / max) * h) : planned, borderRadius: 3, background: C.ink }} />
              </>
            ) : d.state === "rest" ? (
              <div style={{ width: 14, height: 2, borderRadius: 1, background: C.ghost }} />
            ) : (
              <div style={{ width: 20, height: planned, borderRadius: 3, border: `1.5px solid ${d.state === "today" ? C.accent : C.ghost}` }} />
            )}
          </div>
          <span style={{ ...labelStyle, fontWeight: d.isToday ? 600 : 400, color: d.isToday ? C.ink : C.inkWorn }}>{d.letter}</span>
        </div>
      ))}
    </div>
  );
}
