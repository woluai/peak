// Peak — numbers over time (DESIGN.md → Charts): a dot per session on a smoothed line, or a bar per week.
// `Trend` puts the figure on top, and pressing and dragging (or hovering) shows any day in it.

import { useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type SVGProps } from "react";
import { C } from "../theme";
import { heroNum, nums, unitStyle } from "../components/ui";
import { Menu, MenuItem, menuButton } from "../components/Menu";
import { Icon } from "../components/Icon";
import { fmtDay, fmtShort, joinFig, type Axis } from "../components/feed/format";
import { fmtClock } from "../units";

export type Point = { at: string; value: number };   // in the unit on screen
export const W = 342;
const DAY = 86_400_000;
export const axisText: CSSProperties = { ...nums, fontSize: 13, fill: C.inkWorn };

/** Three or four round gridline values around the data. On a clock they're times people say. */
export function ticksFor(min: number, max: number, clock = false): number[] {
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, max - min))) - 1);
  for (const step of clock ? [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200] : [1, 2, 5, 10, 20, 50].map((m) => m * mag)) {
    const a = Math.floor(min / step);
    const b = Math.max(Math.ceil(max / step), a + 2);
    if (b - a <= 3) return Array.from({ length: b - a + 1 }, (_, i) => (a + i) * step);
  }
  return [min, max];
}

/** Reading a chart whose points sit at `xs`: a pointer or the arrow keys pick one, and letting go lets go of it. */
export function reader(xs: number[], at: number | null, onAt: (i: number | null) => void, said: (i: number) => string): SVGProps<SVGSVGElement> {
  const last = xs.length - 1;
  const find = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    onAt(xs.reduce((best, x, i) => (Math.abs(x - px) < Math.abs(xs[best] - px) ? i : best), 0));
  };
  return {
    role: "slider", tabIndex: 0, "aria-valuemin": 0, "aria-valuemax": last, "aria-valuenow": at ?? last, "aria-valuetext": said(at ?? last),
    onPointerDown: find, onPointerMove: find, onPointerUp: (e) => { if (e.pointerType !== "mouse") onAt(null); },
    onPointerLeave: () => onAt(null), onPointerCancel: () => onAt(null), onBlur: () => onAt(null),
    onKeyDown: (e: KeyboardEvent) => {
      const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (by) { e.preventDefault(); onAt(Math.max(0, Math.min(last, (at ?? last) + by))); }
    },
  };
}
export const chart = (reads: boolean): CSSProperties => ({ display: "block", overflow: "visible", outlineOffset: 6, touchAction: reads ? "pan-y" : undefined });

/** The gridlines and their values. */
export const Grid = ({ ticks, y, L, tick }: { ticks: number[]; y: (v: number) => number; L: number; tick: (v: number) => string }) => (
  <>
    {ticks.map((t) => (
      <g key={t}>
        <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke={C.ghost} opacity={0.6} />
        <text x={0} y={y(t) + 4} style={axisText}>{tick(t)}</text>
      </g>
    ))}
  </>
);
export const gutter = (ticks: number[], tick: (v: number) => string) => 10 + 7.5 * Math.max(...ticks.map((t) => tick(t).length));

/** `points` oldest first; `ahead` is where they're heading, dashed; `target` is a value drawn across. With `onAt`, a pointer or the arrow keys pick a point. */
export function LineChart({ points, ahead, target, h = 96, clock, at = null, onAt, label }: {
  points: Point[]; ahead?: Point | null; target?: number; h?: number; clock?: boolean; at?: number | null; onAt?: (i: number | null) => void; label?: string;
}) {
  const all = ahead ? [...points, ahead] : points;
  const values = all.map((p) => p.value).concat(target ?? []);
  const ticks = ticksFor(values.reduce((a, b) => Math.min(a, b)), values.reduce((a, b) => Math.max(a, b)), clock);
  const tick = (v: number) => (clock ? fmtClock(v) : v.toLocaleString());
  const L = gutter(ticks, tick);
  const t0 = Date.parse(points[0].at), t1 = Date.parse(all[all.length - 1].at);
  const x = (p: Point) => (t1 > t0 ? L + 6 + ((Date.parse(p.at) - t0) / (t1 - t0)) * (W - L - 12) : (L + W) / 2);
  const y = (v: number) => h - 6 - ((v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * (h - 12);
  const xy = points.map((p) => [x(p), y(p.value)]);
  // Flat tangents at each session: smooth, and never above or below what was done.
  const path = xy.map(([px, py], i) => {
    if (!i) return `M${px} ${py}`;
    const [qx, qy] = xy[i - 1], mid = (qx + px) / 2;
    return `C${mid} ${qy} ${mid} ${py} ${px} ${py}`;
  }).join("");
  const last = xy.length - 1;
  const [nowX, nowY] = xy[at ?? last];

  const reads = onAt && reader(xy.map(([px]) => px), at, onAt, (i) => `${fmtDay(points[i].at)}, ${tick(points[i].value)}`);
  return (
    <svg viewBox={`0 0 ${W} ${h + 20}`} width="100%" aria-label={label} role="img" {...reads} style={chart(!!onAt)}>
      <Grid ticks={ticks} y={y} L={L} tick={tick} />
      {ahead && <line x1={xy[last][0]} y1={xy[last][1]} x2={x(ahead)} y2={y(ahead.value)} stroke={C.inkWorn} strokeWidth={1.5} strokeDasharray="3 4" />}
      {at != null && <line x1={nowX} x2={nowX} y1={0} y2={h} stroke={C.inkWorn} />}
      <path d={path} fill="none" stroke={C.ink} strokeWidth={1.5} />
      {last < 60 && xy.map(([px, py], i) => i !== (at ?? last) && <circle key={i} cx={px} cy={py} r={2.5} fill={C.ink} />)}
      <circle cx={nowX} cy={nowY} r={4.5} fill={C.accent} stroke={C.ground} strokeWidth={1.5} />
      {target != null && <><line x1={L} x2={W} y1={y(target)} y2={y(target)} stroke={C.inkDust} /><circle cx={W - 6} cy={y(target)} r={4.5} fill={C.ground} stroke={C.ink} strokeWidth={2} /></>}
      {last > 0 && <text x={L} y={h + 16} style={axisText}>{fmtShort(t0)}</text>}
      {(last === 0 || xy[last][0] - L > 110) && <text x={xy[last][0]} y={h + 16} textAnchor={ahead || !last ? "middle" : "end"} style={axisText}>{fmtShort(points[last].at)}</text>}
      {ahead && W - xy[last][0] > 60 && <text x={W} y={h + 16} textAnchor="end" style={axisText}>{fmtShort(ahead.at)}</text>}
    </svg>
  );
}

/** A bar for each week or month. The last one is still filling up, so it's the coral one. */
export function BarChart({ values, h = 150, tick, from, to, at, onAt, said, label }: {
  values: number[]; h?: number; tick: (v: number) => string; from: string; to: string;
  at: number | null; onAt: (i: number | null) => void; said: (i: number) => string; label: string;
}) {
  const ticks = ticksFor(0, Math.max(...values, 1));
  const L = gutter(ticks, tick), slot = (W - L) / values.length, w = Math.min(26, slot * 0.72);
  const x = (i: number) => L + slot * (i + 0.5);
  const y = (v: number) => h - (v / ticks[ticks.length - 1]) * (h - 6);
  return (
    <svg viewBox={`0 0 ${W} ${h + 20}`} width="100%" aria-label={label} {...reader(values.map((_, i) => x(i)), at, onAt, said)} style={chart(true)}>
      <Grid ticks={ticks} y={y} L={L} tick={tick} />
      {values.map((v, i) => v > 0 && <rect key={i} x={x(i) - w / 2} y={Math.min(y(v), h - 3)} width={w} height={Math.max(3, h - y(v))} rx={Math.min(3, w / 2)} fill={i === at ? C.ink : i === values.length - 1 ? C.accent : C.easy} />)}
      {values.length > 1 && <text x={L} y={h + 16} style={axisText}>{from}</text>}
      <text x={W} y={h + 16} textAnchor="end" style={axisText}>{to}</text>
    </svg>
  );
}

const RANGES: [string, number][] = [["3 months", 92], ["1 year", 366], ["All time", Infinity]];

/** `ahead` is the value a month from now at this pace; `did` is the word for having one point. */
export function Trend({ points, axis, ahead, label, did = "Done" }: { points: Point[]; axis: Axis; ahead?: number | null; label: string; did?: string }) {
  const within = (days: number) => points.filter((p) => Date.now() - Date.parse(p.at) <= days * DAY);
  const [range, setRange] = useState(() => Math.max(0, RANGES.findIndex(([, days]) => within(days).length > 1 || days === Infinity)));
  const [at, setAt] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `within` reads only `points`
  const shown = useMemo(() => { const near = within(RANGES[range][1]); return near.length ? near : points; }, [points, range]);
  const first = shown[0], last = shown[shown.length - 1];
  const p = (at != null && shown[at]) || last;
  const fig = axis.fig(p.value);

  const by = last.value - first.value, much = joinFig(axis.fig(Math.abs(by)));
  const same = much === joinFig(axis.fig(0));
  const moved = same ? "Same" : axis.lower ? `${much} ${by < 0 ? "faster" : "slower"}` : `${by > 0 ? "+" : "−"}${much}`;
  const says = shown.length < 2 ? `${did} ${fmtDay(last.at)}` : `${moved} since ${fmtShort(first.at)}`;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={heroNum(34)}>{fig.value}</span>{fig.unit && <span style={unitStyle}>{fig.unit}</span>}
        </div>
        {within(RANGES[0][1]).length < points.length && (
          <Menu label="How far back" width={176} style={menuButton} trigger={<>{RANGES[range][0]}<Icon name="down" size={18} /></>}>
            {RANGES.map(([name, days], i) => <MenuItem key={name} checked={i === range} disabled={!within(days).length} onClick={() => { setAt(null); setRange(i); }}>{name}</MenuItem>)}
          </Menu>
        )}
      </div>
      <div style={{ ...nums, minHeight: 22, marginTop: 6, fontSize: 16, lineHeight: "22px", color: C.inkDust }}>{at != null ? fmtDay(p.at) : says}</div>
      {shown.length > 1 && <div style={{ marginTop: 16 }}>
        <LineChart points={shown} ahead={ahead != null ? { at: new Date(Date.parse(last.at) + 30 * DAY).toISOString(), value: ahead } : null} h={150} clock={axis.clock} at={at} onAt={setAt} label={label} />
      </div>}
    </div>
  );
}
