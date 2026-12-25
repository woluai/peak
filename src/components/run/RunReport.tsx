// Peak — what a recorded run adds to its page: splits, pace and height along the way, and its best stretches.

import { useMemo, useState } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { Chip, Section, heroNum, labelStyle, nums, unitStyle } from "../ui";
import { Star } from "../feed/visuals";
import { climbToDisplay, distanceName, figClimb, figFar, figPace, joinFig, type Figure } from "../feed/format";
import { Grid, W, axisText, chart, gutter, reader, ticksFor } from "../../viz/Trend";
import { heights, paceAround, splitsOf, valueAt, type TrackPoint } from "../../engine/run";
import { fmtClock } from "../../units";
import type { SessionItem } from "../../engine/feed";
import type { UnitSystem } from "../../types";
import { unitM } from "./RunScreen";

export function RunReport({ item, points, onAt }: { item: SessionItem; points: TrackPoint[]; onAt: (p: { lat: number; lon: number } | null) => void }) {
  const sys = usePeak().data.unitSystem;
  return (
    <>
      <Profile points={points} sys={sys} onAt={onAt} />
      <Splits points={points} sys={sys} />
      <Bests item={item} />
    </>
  );
}

// ── Pace and height along the way ────────────────────────────────────────────
const STEPS = 90;
type Along = { name: string; values: number[]; fig: (v: number) => Figure; tick: (v: number) => string; clock?: boolean; flip?: boolean };

function Profile({ points, sys, onAt }: { points: TrackPoint[]; sys: UnitSystem; onAt: (p: { lat: number; lon: number } | null) => void }) {
  const [picked, setPicked] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const total = points[points.length - 1].d;
  const along = useMemo((): { at: number[]; views: Along[] } => {
    const n = Math.max(2, Math.min(STEPS, Math.floor(total / 20))), d = Array.from({ length: n + 1 }, (_, i) => (total * i) / n);
    const pace = d.map((x) => (paceAround(points, x, Math.max(60, total / n)) * unitM(sys)) / 1000);
    // A walk break shouldn't flatten everything else: past twice the usual, the line stays at the bottom.
    const slowest = [...pace].sort((a, b) => a - b)[n >> 1] * 2;
    const h = heights(points), views: Along[] = [{ name: "Pace", values: pace.map((p) => Math.min(p, slowest)), fig: (v) => ({ value: fmtClock(v), unit: figPace(300, sys).unit }), tick: fmtClock, clock: true, flip: true }];
    if (h.length > 1) {
      let i = 0;
      const alt = d.map((x) => { while (i < h.length - 1 && h[i].d < x) i++; return climbToDisplay(h[i].alt, sys); });
      views.push({ name: "Elevation", values: alt, fig: (v) => ({ value: Math.round(v).toLocaleString(), unit: figClimb(0, sys).unit }), tick: (v) => v.toLocaleString() });
    }
    return { at: d, views };
  }, [points, sys, total]);
  if (total < 200) return null;

  const v = along.views[Math.min(picked, along.views.length - 1)], { values } = v;
  const min = Math.min(...values), max = Math.max(...values), ticks = ticksFor(min, Math.max(max, min + (v.clock ? 20 : 10)), v.clock);
  const h = 130, L = gutter(ticks, v.tick), lo = ticks[0], hi = ticks[ticks.length - 1];
  const x = (d: number) => L + (d / total) * (W - L), y = (val: number) => { const w = (val - lo) / (hi - lo); return 6 + (v.flip ? w : 1 - w) * (h - 12); };
  const xs = along.at.map(x), line = values.map((val, i) => `${i ? "L" : "M"}${xs[i].toFixed(1)} ${y(val).toFixed(1)}`).join("");
  const pick = (i: number | null) => {
    setAt(i);
    onAt(i == null ? null : { lat: valueAt(points, "d", along.at[i], "lat"), lon: valueAt(points, "d", along.at[i], "lon") });
  };
  const whole = v.clock ? figPace((points[points.length - 1].s / total) * 1000, sys) : v.fig(max);
  const fig = at == null ? whole : v.fig(values[at]);
  return (
    <Section name="Along the way" top={32}>
      {along.views.length > 1 && <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>{along.views.map((a, i) => <Chip key={a.name} active={a === v} onClick={() => setPicked(i)}>{a.name}</Chip>)}</div>}
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={heroNum(32)}>{fig.value}</span><span style={unitStyle}>{fig.unit}</span>
        <span style={{ ...nums, marginLeft: 6, fontSize: 15, color: C.inkDust }}>{at == null ? (v.clock ? "on average" : "at the highest") : `at ${joinFig(figFar(along.at[at], sys))}`}</span>
      </div>
      <div style={{ marginTop: 14 }}>
        <svg viewBox={`0 0 ${W} ${h + 20}`} width="100%" aria-label={`${v.name} along the run`} {...reader(xs, at, pick, (i) => `${joinFig(v.fig(values[i]))} at ${joinFig(figFar(along.at[i], sys))}`)} style={chart(true)}>
          <Grid ticks={ticks} y={y} L={L} tick={v.tick} />
          {!v.clock && <path d={`${line}L${W} ${h}L${L} ${h}Z`} fill={C.easy} opacity={0.55} />}
          <path d={line} fill="none" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
          {at != null && <><line x1={xs[at]} x2={xs[at]} y1={0} y2={h} stroke={C.inkWorn} /><circle cx={xs[at]} cy={y(values[at])} r={4.5} fill={C.accent} stroke={C.ground} strokeWidth={1.5} /></>}
          <text x={L} y={h + 16} style={axisText}>0</text>
          <text x={W} y={h + 16} textAnchor="end" style={axisText}>{joinFig(figFar(total, sys))}</text>
        </svg>
      </div>
    </Section>
  );
}

// ── Splits ───────────────────────────────────────────────────────────────────
function Splits({ points, sys }: { points: TrackPoint[]; sys: UnitSystem }) {
  const unit = unitM(sys);
  const splits = useMemo(() => splitsOf(points, unit).filter((x) => x.m > unit * 0.05), [points, unit]);
  if (splits.length < 2) return null;
  const pace = splits.map((x) => (x.sec / x.m) * unit), whole = pace.filter((_, i) => splits[i].m > unit - 1);
  // Bars start short of nothing, so a few seconds' difference can be seen; the longest is the quickest.
  const best = Math.min(...pace), worst = Math.max(...pace), wide = (p: number) => 100 * (1 - 0.6 * ((p - best) / Math.max(worst - best, best * 0.15)));
  const climbs = splits.some((x) => x.climb != null && Math.abs(x.climb) >= 1);
  const row = { ...nums, display: "grid", gridTemplateColumns: `34px 48px 1fr${climbs ? " 48px" : ""}`, alignItems: "center", gap: 10 } as const;
  return (
    <Section name="Splits">
      <div style={{ ...row, ...labelStyle }}><span>{sys === "imperial" ? "mi" : "km"}</span><span>Pace</span><span />{climbs && <span style={{ textAlign: "right" }}>{figClimb(0, sys).unit}</span>}</div>
      {splits.map((x, i) => {
        const full = x.m > unit - 1, quick = full && whole.length > 1 && pace[i] === Math.min(...whole), up = Math.round(climbToDisplay(x.climb ?? 0, sys));
        return (
          <div key={i} style={{ ...row, minHeight: 32, fontSize: 15 }}>
            <span style={{ color: C.inkDust }}>{full ? i + 1 : figFar(x.m, sys).value.replace(/0$/, "")}</span>
            <span style={{ fontWeight: quick ? 600 : 430 }}>{fmtClock(pace[i])}</span>
            <span aria-hidden style={{ width: `${wide(pace[i])}%`, height: 14, borderRadius: 4, background: quick ? C.accent : C.easy }} />
            {climbs && <span style={{ textAlign: "right", color: C.inkDust }}>{up > 0 ? "+" : up < 0 ? "−" : ""}{Math.abs(up)}</span>}
          </div>
        );
      })}
    </Section>
  );
}

// ── Best stretches ───────────────────────────────────────────────────────────
function Bests({ item }: { item: SessionItem }) {
  const s = usePeak();
  const bests = item.run?.bests ?? [];
  if (!bests.length) return null;
  const record = new Set(item.records.flatMap((r) => (r.kind === "stretch" ? [r.m] : [])));
  return (
    <Section name="Best times in it">
      {bests.map((b) => (
        <div key={b.m} style={{ ...nums, display: "flex", alignItems: "center", gap: 8, minHeight: 34, fontSize: 16 }}>
          <span style={{ flex: 1, color: C.inkDust }}>{distanceName(b.m)}</span>
          {record.has(b.m) && <span aria-label="best so far"><Star /></span>}
          <span style={{ fontWeight: 600 }}>{fmtClock(b.sec)}</span>
        </div>
      ))}
      <button type="button" className="pk-press" onClick={() => s.set({ runsOpen: true })} style={{ height: 44, padding: 0, border: "none", background: "none", color: C.ink, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>All your best times</button>
    </Section>
  );
}
