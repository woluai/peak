// Body, muscle-up skill and Coach visualization mocks. See src/mocks/README.md for the brief.
// Invented values: the Oct/Nov muscle-score snapshots; weekly pull-up, dip and chest-to-bar history;
// projection windows, gate dates and rough ceilings; the "men your build" distribution (mean 38, sd 13);
// dead-hang / support-hold base skills and drill count; daily protein and sleep (they average to the
// brief's weekly numbers where it gives one); week 1-2 sleep and week 1 protein averages; long-run fan.
import { useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { FRONT, BACK } from "../../data/bodyGeometry";
import { Figure3D, type Side } from "../../viz/fit/Figure3D";
import type { MockScreen } from "../kit";
import {
  T, COBALT, font, nums, hero, unit, title, prose, between, label11, Section, Dot, Page, TabBar,
  MUSCLES, TESTED, figColor, FIG, FIG_BODY, FIG_UNTESTED, FIG_LOOK,
} from "./direction";

const A = COBALT.accent;
const CAUTION = COBALT.caution;

// ── shared ───────────────────────────────────────────────────────────────────
const txt: CSSProperties = { ...nums, fontSize: 11, fill: T.ink3, fontFamily: font };
const reset: CSSProperties = { border: "none", background: "transparent", padding: 0, cursor: "default", fontFamily: font, color: T.ink, textAlign: "left" };

const line = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
const band = (hi: [number, number][], lo: [number, number][]) => `${line(hi)}${line([...lo].reverse()).replace("M", "L")}Z`;
const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

/** Pointer position as 0..1 across an element, for chart scrubbing. */
const frac = (e: PointerEvent<Element>) => {
  const r = e.currentTarget.getBoundingClientRect();
  return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
};

const Coach = ({ children, top = 28 }: { children: ReactNode; top?: number }) => (
  <div style={{ marginTop: top }}>
    <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
    <div style={{ fontSize: 15, lineHeight: "22px", color: T.ink, maxWidth: "36ch" }}>{children}</div>
  </div>
);

const Readout = ({ label, value, u, size = 56 }: { label: string; value: ReactNode; u?: string; size?: number }) => (
  <div>
    <div style={{ ...nums, fontSize: 13, color: T.ink2 }}>{label}</div>
    <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 6 }}>
      <span style={{ ...hero(size), whiteSpace: "nowrap" }}>{value}</span>
      {u && <span style={unit}>{u}</span>}
    </div>
  </div>
);

// ═════════════════════════════════════════════════════════════════════════════
// Body
// ═════════════════════════════════════════════════════════════════════════════
const NOW_SCORES: Record<string, number> = Object.fromEntries(TESTED.map((m) => [m.id, m.score!]));
// Points gained since the snapshot; a muscle missing from a snapshot had not been tested yet.
const gains = (g: Record<string, number>) => Object.fromEntries(Object.entries(g).map(([id, d]) => [id, NOW_SCORES[id] - d]));
const SNAPS = [
  { when: "8 wk ago", date: "Oct 24", scores: gains({ lats: 11, biceps: 8, chest: 6, quads: 5, triceps: 9, delts: 4, abs: 3, calves: 2 }) },
  { when: "5 wk ago", date: "Nov 14", scores: gains({ lats: 7, biceps: 5, chest: 4, quads: 3, triceps: 6, delts: 3, abs: 2, calves: 2, forearms: 4, traps: 3, hams: 1 }) },
  { when: "3 wk ago", date: "Nov 28", scores: gains({ lats: 4, biceps: 3, chest: 2, quads: 2, triceps: 3, delts: 2, abs: 1, calves: 1, forearms: 3, traps: 2, hams: 1, lowerback: 1, rdelts: 1 }) },
  { when: "Now", date: "Dec 19", scores: NOW_SCORES },
].map((s) => ({
  ...s,
  heat: Object.fromEntries(Object.entries(s.scores).flatMap(([id, v]) => FIG[id].map((n) => [n, v / 100]))),
  untested: MUSCLES.filter((m) => s.scores[m.id] == null).flatMap((m) => FIG[m.id]),
}));
const NONE: string[] = [];
const MOVERS = TESTED.filter((m) => SNAPS[0].scores[m.id] != null)
  .map((m) => ({ ...m, was: SNAPS[0].scores[m.id], up: m.score! - SNAPS[0].scores[m.id] }))
  .sort((a, b) => b.up - a.up);
const NEWLY = TESTED.filter((m) => SNAPS[0].scores[m.id] == null);

function FlatMap({ view, scores, width = 36 }: { view: Side; scores: Record<string, number>; width?: number }) {
  const g = view === "front" ? FRONT : BACK;
  return (
    <svg viewBox={g.viewBox} style={{ width, display: "block" }} aria-hidden>
      <path d={g.silhouette} fill={FIG_BODY} />
      {MUSCLES.filter((m) => g.muscles[m.id] && (m.side === view || m.side === "both")).map((m) => (
        <path key={m.id} d={g.muscles[m.id]} fill={scores[m.id] == null ? FIG_UNTESTED : figColor(scores[m.id])} stroke={FIG_BODY} strokeWidth={4} />
      ))}
    </svg>
  );
}

const Ramp = () => (
  <div style={{ ...label11, display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
    <span>Starting</span>
    <span style={{ width: 90, height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${figColor(0)}, ${figColor(50)}, ${figColor(100)})` }} />
    <span>Your ceiling</span>
    <span style={{ flex: 1 }} />
    <span style={{ width: 8, height: 8, borderRadius: 2, background: FIG_UNTESTED }} />
    <span>not tested</span>
  </div>
);

// ── A: change over time ──────────────────────────────────────────────────────
function BodyTime() {
  const [at, setAt] = useState(3);
  const [side, setSide] = useState<Side>("back");
  const [playing, setPlaying] = useState(false);
  const s = SNAPS[at];
  const tested = Object.keys(s.scores).length;
  // Four hard cuts, 700 ms apart; no tweening.
  const play = () => {
    setPlaying(true);
    SNAPS.forEach((_, i) => setTimeout(() => { setAt(i); if (i === SNAPS.length - 1) setPlaying(false); }, i * 700));
  };
  return (
    <Page p={COBALT} tab="Body">
      <h1 style={{ ...title, marginTop: 0 }}>Body</h1>
      <p style={prose}>All {MOVERS.length} muscles you had tested in October are up. {NEWLY.length} more are now on the map.</p>

      <div style={{ position: "relative", height: 340, marginTop: 8 }}>
        <Figure3D heat={s.heat} untested={s.untested} selected={NONE} side={side} onSide={setSide} look={FIG_LOOK} width={342} height={340} shiftX={50} />
        <div style={{ position: "absolute", top: 30, right: 0, width: 108 }}>
          <Readout label={s.date} value={`${tested}`} size={56} />
          <div style={{ ...label11, marginTop: 6 }}>of {MUSCLES.length} muscles tested</div>
          <button className="dx-btn" onClick={play} disabled={playing} style={{ marginTop: 16, height: 32, padding: "0 12px", borderRadius: 6, border: "none", background: T.fill, color: T.ink, font: `500 13px ${font}`, cursor: "default" }}>
            Play 8 weeks
          </button>
        </div>
        <div style={{ ...label11, position: "absolute", left: 0, bottom: 0 }}>Drag to turn</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginTop: 14 }}>
        {SNAPS.map((n, i) => (
          <button key={n.when} className="dx-btn" onClick={() => setAt(i)} aria-pressed={at === i} style={{ ...reset, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "8px 0", borderRadius: 6, background: at === i ? T.fill : "transparent" }}>
            <span style={{ display: "flex", gap: 4 }}>
              <FlatMap view="front" scores={n.scores} width={34} />
              <FlatMap view="back" scores={n.scores} width={34} />
            </span>
            <span style={{ ...nums, fontSize: 11, color: i === 3 ? A : at === i ? T.ink : T.ink3, fontWeight: at === i ? 600 : 400 }}>{n.when}</span>
          </button>
        ))}
      </div>
      <Ramp />

      <Section name="Most improved" aside="○ Oct 24   ● now">
        {MOVERS.slice(0, 6).map((m) => (
          <div key={m.id} style={{ display: "flex", alignItems: "center", height: 30, fontSize: 12 }}>
            <span style={{ width: 76, color: T.ink2 }}>{m.label}</span>
            <svg viewBox="0 0 220 16" width="100%" height="16" preserveAspectRatio="none" style={{ flex: 1, overflow: "visible" }}>
              {/* axis 25..70 */}
              <line x1={0} x2={220} y1={8} y2={8} stroke={T.hair} />
              <line x1={scale(25, 70, 0, 220)(m.was)} x2={scale(25, 70, 0, 220)(m.score!)} y1={8} y2={8} stroke={T.ink} strokeWidth={2} />
              <circle cx={scale(25, 70, 0, 220)(m.was)} cy={8} r={3.5} fill={T.ground} stroke={T.ink3} strokeWidth={1.5} />
              <circle cx={scale(25, 70, 0, 220)(m.score!)} cy={8} r={5} fill={figColor(m.score!)} />
            </svg>
            <span style={{ ...nums, width: 30, textAlign: "right", color: T.ink2 }}>{m.score}</span>
            <span style={{ ...nums, width: 34, textAlign: "right", color: T.ink, fontWeight: 600 }}>+{m.up}</span>
          </div>
        ))}
        <div style={{ ...label11, marginTop: 10, lineHeight: "16px" }}>
          Newly tested: {NEWLY.map((m) => m.label.toLowerCase()).join(", ")}. Glutes and shins are still not tested.
        </div>
      </Section>
    </Page>
  );
}

// ── B: strength curves ───────────────────────────────────────────────────────
// Weekly best set, Sep 26 (week 0) to Dec 19 (week 12). `open` = weeks at which the fast and slow
// projections reach the gate; no gate or too little data means no projection.
type Lift = { id: string; name: string; hist: number[]; gate?: number; open?: [number, number]; window?: string; ceiling?: number; min: number; max: number; muscles: string[] };
const LIFTS: Lift[] = [
  { id: "pull", name: "Strict pull-ups", hist: [4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 7], gate: 10, open: [22.5, 28], window: "Mar 1 – Apr 10", ceiling: 16, min: 2, max: 18, muscles: ["lats", "biceps", "forearms"] },
  { id: "dip", name: "Dips", hist: [7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 10, 11], gate: 15, open: [20, 25.5], window: "Feb 10 – Mar 20", ceiling: 24, min: 4, max: 26, muscles: ["chest", "triceps", "delts"] },
  { id: "c2b", name: "Chest-to-bar", hist: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2], min: 0, max: 4, muscles: ["lats", "rdelts", "traps"] },
];
const WEEKS_AHEAD = 28;
const weekDate = (w: number) => new Date(2026, 8, 26 + w * 7).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** The fan from today's value to the gate: a fast and a slow straight line, run on to the chart edge. */
const fan = (l: Lift) => {
  const now = l.hist[12];
  const at = (reach: number, w: number) => now + ((l.gate! - now) * (w - 12)) / (reach - 12);
  return { hi: (w: number) => at(l.open![0], w), lo: (w: number) => at(l.open![1], w) };
};

function LiftChart({ l, on, onPick }: { l: Lift; on: boolean; onPick: () => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const H = l.gate ? 110 : 56;
  const x = scale(0, WEEKS_AHEAD, 4, 338), y = scale(l.min, l.max, H - 6, 6);
  const i = hover ?? 12;
  const f = l.open && fan(l);
  return (
    <div style={{ marginTop: 26 }}>
      <button onClick={onPick} style={{ ...reset, ...between, width: "100%" }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{l.name}{on && <span style={{ ...label11, fontWeight: 400, marginLeft: 8 }}>on the figure</span>}</span>
        <span style={{ ...nums, fontSize: 12, color: T.ink3 }}>
          {hover != null && `${weekDate(i)} · `}<span style={{ fontSize: 17, fontWeight: 650, color: T.ink }}>{l.hist[i]}</span>{l.gate ? ` of ${l.gate}` : " reps"}
        </span>
      </button>
      <svg viewBox={`0 0 342 ${H}`} width={342} height={H} style={{ display: "block", marginTop: 6, overflow: "visible", touchAction: "pan-y" }}
        onPointerMove={(e) => setHover(Math.min(12, Math.round(frac(e) * WEEKS_AHEAD)))} onPointerLeave={() => setHover(null)} onClick={onPick}>
        <line x1={0} x2={342} y1={H - 6} y2={H - 6} stroke={T.ghost} />
        {l.gate && <text x={x(12)} y={H - 11} textAnchor="middle" style={{ ...txt, fill: A }}>today</text>}
        {l.gate && (
          <>
            <line x1={0} x2={342} y1={y(l.gate)} y2={y(l.gate)} stroke={T.ink3} strokeDasharray="2 3" />
            <text x={0} y={y(l.gate) - 4} style={{ ...txt, fill: T.ink2 }}>Muscle-up gate {l.gate}</text>
          </>
        )}
        {l.ceiling && (
          <>
            <line x1={0} x2={342} y1={y(l.ceiling)} y2={y(l.ceiling)} stroke={T.ghost} strokeWidth={2} />
            <text x={342} y={y(l.ceiling) - 4} textAnchor="end" style={txt}>your ceiling, roughly {l.ceiling}</text>
          </>
        )}
        {f && <path d={band([[x(12), y(l.hist[12])], [x(28), y(f.hi(28))]], [[x(12), y(l.hist[12])], [x(28), y(f.lo(28))]])} fill={T.ghost} fillOpacity={0.7} />}
        {l.open && <line x1={x(l.open[0])} x2={x(l.open[1])} y1={y(l.gate!)} y2={y(l.gate!)} stroke={T.ink} strokeWidth={3} strokeLinecap="round" />}
        <path d={line(l.hist.map((v, w) => [x(w), y(v)]))} fill="none" stroke={T.ink} strokeWidth={2} strokeLinejoin="round" />
        {l.hist.map((v, w) => w < 12 && <circle key={w} cx={x(w)} cy={y(v)} r={2.5} fill={T.ink} />)}
        {hover != null && <line x1={x(i)} x2={x(i)} y1={0} y2={H - 6} stroke={T.ink3} />}
        <circle cx={x(i)} cy={y(l.hist[i])} r={5} fill={A} stroke={T.ground} strokeWidth={2} />
      </svg>
      <div style={{ ...label11, ...nums, ...between, marginTop: 4 }}>
        {l.window ? <><span>Sep 26</span><span style={{ color: T.ink2 }}>gate expected {l.window}</span></> : <span>3 months of data is too little to project this one.</span>}
      </div>
    </div>
  );
}

function BodyCurves() {
  const [sel, setSel] = useState(0);
  const [side, setSide] = useState<Side>("back");
  const l = LIFTS[sel];
  const selected = FIG_SEL[sel];
  const pick = (k: number) => { setSel(k); setSide(k === 1 ? "front" : "back"); };
  return (
    <Page p={COBALT} tab="Body">
      <h1 style={{ ...title, marginTop: 0 }}>Body</h1>
      <div style={{ position: "relative", height: 290, marginTop: 8 }}>
        <Figure3D heat={SNAPS[3].heat} untested={SNAPS[3].untested} selected={selected} side={side} onSide={setSide} look={FIG_LOOK} width={342} height={290} shiftX={55} />
        <div style={{ position: "absolute", top: 40, right: 0, width: 120 }}>
          <div style={{ fontSize: 13, color: T.ink2 }}>{l.name} build</div>
          {l.muscles.map((id) => {
            const m = MUSCLES.find((q) => q.id === id)!;
            return (
              <div key={id} style={{ ...between, fontSize: 12, marginTop: 10 }}>
                <span style={{ color: T.ink2 }}>{m.label}</span>
                <span style={{ ...hero(20) }}>{m.score}</span>
              </div>
            );
          })}
          <div style={{ ...label11, marginTop: 10 }}>of your ceiling</div>
        </div>
      </div>
      {LIFTS.map((q, k) => <LiftChart key={q.id} l={q} on={k === sel} onPick={() => pick(k)} />)}
      <p style={{ ...prose, marginTop: 24 }}>Grey fan: where your pace so far could take you. It narrows as sessions come in.</p>
    </Page>
  );
}
const FIG_SEL = LIFTS.map((l) => l.muscles.flatMap((id) => FIG[id]));

// ── C: your place among similar builds ───────────────────────────────────────
// 100 dots = 100 men your build (logistic quantiles). One dot, one man, so the count is the percentile.
const CROWD = Array.from({ length: 100 }, (_, i) => {
  const p = (i + 0.5) / 100;
  return 38 + 13 * 0.5513 * Math.log(p / (1 - p));
});
const BIN = 4;
const STACK = CROWD.map((v, i) => CROWD.slice(0, i).filter((u) => Math.floor(u / BIN) === Math.floor(v / BIN)).length);
const PEAK_SCORE = Math.round(TESTED.reduce((a, m) => a + m.score!, 0) / TESTED.length);

function BodyPlace() {
  const [sel, setSel] = useState<string | null>(null);
  const m = MUSCLES.find((q) => q.id === sel);
  const name = m ? m.label : "Peak score";
  const score = m ? m.score! : PEAK_SCORE;
  const below = CROWD.filter((v) => v < score).length;
  const you = Math.min(below, 99);
  const H = 190;
  const x = scale(0, 100, 0, 342);
  const cx = (i: number) => x(Math.floor(CROWD[i] / BIN) * BIN + BIN / 2);
  const cy = (i: number) => H - 8 - STACK[i] * 12.4;
  return (
    <Page p={COBALT} tab="Body">
      <h1 style={{ ...title, marginTop: 0 }}>Body</h1>
      <div style={{ marginTop: 20 }}>
        <Readout label={`${name} ${score} of 100. Stronger than`} value={below} u="of 100 men your build" size={64} />
      </div>

      <svg viewBox={`0 0 342 ${H + 34}`} width={342} height={H + 34} style={{ display: "block", marginTop: 8, overflow: "visible" }}>
        <line x1={0} x2={342} y1={H} y2={H} stroke={T.ghost} />
        <line x1={x(100) - 1} x2={x(100) - 1} y1={20} y2={H} stroke={A} strokeWidth={2} />
        <text x={x(100)} y={12} textAnchor="end" style={{ ...txt, fill: A }}>your ceiling</text>
        {CROWD.map((_, i) => <circle key={i} cx={cx(i)} cy={cy(i)} r={i === you ? 6.2 : 5.4} fill={i === you ? A : i < below ? T.ink2 : T.ghost} />)}
        {/* the gap from you to your ceiling */}
        <line x1={x(score)} x2={x(100) - 1} y1={H + 9} y2={H + 9} stroke={A} strokeWidth={2} strokeDasharray="2 4" />
        <text x={x(score) - 6} y={H + 13} textAnchor="end" style={{ ...txt, fill: T.ink, fontSize: 12, fontWeight: 600 }}>you</text>
        <text x={x((score + 100) / 2)} y={H + 27} textAnchor="middle" style={{ ...txt, fill: T.ink2 }}>{100 - score} still yours to build</text>
        <text x={0} y={H + 27} style={txt}>0</text>
      </svg>
      <p style={{ ...label11, lineHeight: "16px", marginTop: 8 }}>Each dot is 1 of 100 men aged 30–34, 75–81 kg. An estimate from population data.</p>

      <Section name="Muscle by muscle" aside="tap to move yourself" top={32}>
        <div style={{ ...label11, display: "flex", justifyContent: "flex-end", gap: 14, marginBottom: 6 }}>
          <span>| typical man</span><span>● you</span>
        </div>
        {[{ id: null as string | null, label: "Peak score", score: PEAK_SCORE as number | undefined }, ...MUSCLES].map((q) => (
          <button key={q.label} onClick={() => q.score != null && setSel(q.id)} style={{ ...reset, display: "flex", alignItems: "center", width: "100%", height: 26, fontSize: 12 }}>
            <span style={{ width: 84, color: q.id === sel ? T.ink : T.ink2, fontWeight: q.id === sel ? 600 : 400 }}>{q.label}</span>
            <span style={{ flex: 1, position: "relative", height: 12 }}>
              <span style={{ position: "absolute", top: 5.5, left: 0, right: 0, height: 1, background: T.ghost }} />
              <span style={{ position: "absolute", top: 1, left: "38%", width: 1.5, height: 10, background: T.ink3 }} />
              {q.score != null && <span style={{ position: "absolute", top: 1, left: `calc(${q.score}% - 5px)`, width: 10, height: 10, borderRadius: 5, background: q.id === sel ? A : T.ink, boxShadow: `0 0 0 2px ${T.ground}` }} />}
            </span>
            <span style={{ ...nums, width: 64, textAlign: "right", color: q.score == null ? T.ink3 : T.ink2 }}>{q.score ?? "not tested"}</span>
          </button>
        ))}
      </Section>
    </Page>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Muscle-up skill page (no tab bar)
// ═════════════════════════════════════════════════════════════════════════════
const Back = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: T.ink2, marginLeft: -4 }}>
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M11 4 6 9l5 5" fill="none" stroke={T.ink2} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    Body
  </div>
);

// ── A: gate tracks ───────────────────────────────────────────────────────────
// [reps, date first reached]
const GATES: { name: string; now: number; gate?: number; firsts: [number, string][]; note: string }[] = [
  { name: "Strict pull-ups", now: 7, gate: 10, firsts: [[4, "Sep"], [5, "Oct 17"], [6, "Nov 14"], [7, "Dec 17"]], note: "3 to go · expected Mar 1 – Apr 10" },
  { name: "Dips", now: 11, gate: 15, firsts: [[7, "Sep"], [8, "Oct 10"], [9, "Oct 31"], [10, "Nov 21"], [11, "Dec 17"]], note: "4 to go · expected Feb 10 – Mar 20" },
  { name: "Chest-to-bar pull-ups", now: 2, firsts: [[1, "Oct 31"], [2, "Dec 3"]], note: "Target gets set once you have 10 strict pull-ups." },
];

function GateTrack({ g }: { g: (typeof GATES)[number] }) {
  const slots = g.gate ?? 3; // no gate yet: the reps so far, then one open-ended block
  return (
    <div style={{ marginTop: 26 }}>
      <div style={between}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{g.name}</span>
        <span style={nums}><span style={hero(28)}>{g.now}</span><span style={{ fontSize: 13, color: T.ink3 }}> / {g.gate ?? "?"}</span></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: g.gate ? `repeat(${slots}, 1fr)` : "repeat(2, 32px) 1fr", gap: 3, marginTop: 10 }}>
        {Array.from({ length: slots }, (_, i) => {
          const rep = i + 1;
          const done = rep <= g.now;
          const first = g.firsts.find(([r]) => r === rep);
          const last = rep === g.gate;
          return (
            <div key={i} style={{ position: "relative", paddingBottom: 22 }}>
              <div style={{ height: 14, borderRadius: 3, boxSizing: "border-box", background: done ? T.ink : "transparent", border: done ? "none" : `1.5px ${g.gate ? "solid" : "dashed"} ${last ? T.ink3 : T.ghost}` }} />
              {rep === g.now && <div style={{ position: "absolute", top: 17, left: 0, right: 0, height: 2, borderRadius: 1, background: A }} />}
              {first && <span style={{ ...label11, ...nums, fontSize: 10, position: "absolute", top: 22, right: 0, whiteSpace: "nowrap", color: rep === g.now ? T.ink : T.ink3 }}>{g.gate === 15 && rep < g.now && rep % 2 === 0 ? "" : first[1]}</span>}
              {last && <span style={{ ...label11, fontSize: 10, position: "absolute", top: 22, right: 0 }}>gate</span>}
            </div>
          );
        })}
      </div>
      <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 2 }}>{g.note}</div>
    </div>
  );
}

// Days from Dec 1 2026. Rows are expected windows, never single dates.
const day = (m: number, d: number) => Math.round((new Date(m === 12 ? 2026 : 2027, m - 1, d).getTime() - new Date(2026, 11, 1).getTime()) / 864e5);
const WINDOWS: [string, number, number][] = [
  ["Dip gate", day(2, 10), day(3, 20)],
  ["Pull-up gate", day(3, 1), day(4, 10)],
  ["Drills", day(4, 12), day(6, 1)],
  ["Muscle-up", day(5, 10), day(7, 10)],
];

function Timeline() {
  const x = scale(0, day(7, 31), 84, 342);
  const race = x(day(4, 11)), now = x(day(12, 19));
  return (
    <svg viewBox="0 0 342 146" width={342} height={146} style={{ display: "block", overflow: "visible" }}>
      {["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"].map((n, i) => (
        <text key={n} x={x(day(i === 0 ? 12 : i, 1))} y={144} style={txt}>{n}</text>
      ))}
      <line x1={now} x2={now} y1={6} y2={130} stroke={A} strokeWidth={1.5} />
      <line x1={race} x2={race} y1={6} y2={130} stroke={T.ink3} strokeDasharray="2 3" />
      <text x={race + 4} y={12} style={txt}>marathon Apr 11</text>
      {WINDOWS.map(([n, a, b], i) => (
        <g key={n} transform={`translate(0 ${30 + i * 28})`}>
          <text x={0} y={4} style={{ ...txt, fontSize: 12, fill: i === 3 ? T.ink : T.ink2, fontWeight: i === 3 ? 600 : 400 }}>{n}</text>
          <line x1={84} x2={342} y1={0} y2={0} stroke={T.hair} />
          <rect x={x(a)} y={-5} width={x(b) - x(a)} height={10} rx={5} fill={i === 3 ? "none" : T.ghost} stroke={i === 3 ? A : "none"} strokeWidth={1.5} />
        </g>
      ))}
    </svg>
  );
}

function SkillTracks() {
  return (
    <Page p={COBALT}>
      <Back />
      <h1 style={title}>First muscle-up</h1>
      <div style={{ marginTop: 18 }}>
        <Readout label="Expected between" value="May – Jul" size={64} />
      </div>
      <p style={prose}>After the marathon. The range narrows as your pull-up and dip sets come in.</p>
      {GATES.map((g) => <GateTrack key={g.name} g={g} />)}
      <div style={{ marginTop: 26, ...between }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Transition drills</span>
        <span style={{ fontSize: 12, color: T.ink3 }}>opens at 10 pull-ups and 15 dips</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 3, marginTop: 10 }}>
        {["Low-bar turnover", "Band-assisted", "Slow negative"].map((n) => (
          <div key={n}>
            <div style={{ height: 14, borderRadius: 3, border: `1.5px dashed ${T.ghost}` }} />
            <div style={{ ...label11, marginTop: 6 }}>{n}</div>
          </div>
        ))}
      </div>
      <Section name="When each opens">
        <Timeline />
      </Section>
    </Page>
  );
}

// ── B: skill tree ────────────────────────────────────────────────────────────
type Node = { id: string; name: string; value: string; fill: number; x: number; y: number; from: string[]; detail: string; history: number[] };
const TREE: Node[] = [
  { id: "mu", name: "Muscle-up", value: "expected May – Jul", fill: 0, x: 140, y: 40, from: ["drills"], detail: "One strict rep from a dead hang to locked out above the bar.", history: [] },
  { id: "drills", name: "Transition drills", value: "0 of 3 · locked", fill: 0, x: 140, y: 138, from: ["c2b", "dip"], detail: "Low-bar turnovers, band-assisted reps, slow negatives. Opens at both gates.", history: [] },
  { id: "c2b", name: "Chest-to-bar", value: "2 reps · no target yet", fill: 0, x: 38, y: 236, from: ["pull"], detail: "The height your pull needs. Its target is set once you have 10 strict pull-ups.", history: LIFTS[2].hist },
  { id: "pull", name: "Pull-ups", value: "7 of 10", fill: 0.7, x: 38, y: 340, from: ["hang"], detail: "3 reps to the gate, expected Mar 1 – Apr 10. This is the one that opens last.", history: LIFTS[0].hist },
  { id: "dip", name: "Dips", value: "11 of 15", fill: 11 / 15, x: 228, y: 340, from: ["support"], detail: "4 reps to the gate, expected Feb 10 – Mar 20.", history: LIFTS[1].hist },
  { id: "hang", name: "Dead hang 30 s", value: "✓ met", fill: 1, x: 38, y: 438, from: [], detail: "Met in September.", history: [] },
  { id: "support", name: "Support hold", value: "✓ met", fill: 1, x: 228, y: 438, from: [], detail: "Met in September.", history: [] },
];
const R = 26;
const NEXT = ["pull", "dip"];

function SkillTree() {
  const [sel, setSel] = useState("pull");
  const n = TREE.find((t) => t.id === sel)!;
  const sheet = (
    <div style={{ position: "sticky", bottom: 0, background: T.raised, borderRadius: "14px 14px 0 0", padding: "18px 24px 34px", minHeight: 146, boxSizing: "border-box" }}>
      <div style={between}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{n.name}</span>
        <span style={{ ...nums, fontSize: 13, color: T.ink2 }}>{n.value}</span>
      </div>
      <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 6 }}>{n.detail}</div>
      {n.history.length > 0 && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 44, marginTop: 12 }}>
          {n.history.map((v, i) => (
            <div key={i} title={`${weekDate(i)}: ${v} reps`} style={{ flex: 1, height: `${(v / Math.max(...n.history)) * 100}%`, minHeight: 2, borderRadius: "3px 3px 0 0", background: i === 12 ? A : T.ink3 }} />
          ))}
        </div>
      )}
      {n.history.length > 0 && <div style={{ ...label11, ...between, marginTop: 4 }}><span>12 weeks ago, {n.history[0]}</span><span>now, {n.history[12]}</span></div>}
    </div>
  );
  return (
    <Page p={COBALT} footer={sheet}>
      <Back />
      <h1 style={title}>First muscle-up</h1>
      <p style={prose}>Each step fills as you get there. Tap one for its history.</p>
      <svg viewBox="0 0 342 470" width={342} height={470} style={{ display: "block", marginTop: 16, overflow: "visible" }}>
        {TREE.flatMap((t) => t.from.map((id) => {
          const f = TREE.find((q) => q.id === id)!;
          const met = f.fill >= 1;
          const mid = t.y + R + 22;
          const d = f.x === t.x ? `M${f.x} ${f.y - R}V${t.y + R}` : `M${f.x} ${f.y - R}V${mid + 10}Q${f.x} ${mid} ${f.x + (t.x > f.x ? 10 : -10)} ${mid}H${t.x + (f.x > t.x ? 10 : -10)}Q${t.x} ${mid} ${t.x} ${mid - 10}V${t.y + R}`;
          return <path key={`${id}-${t.id}`} d={d} fill="none" stroke={met ? T.ink : T.ghost} strokeWidth={2} strokeDasharray={met ? undefined : "4 4"} />;
        }))}
        {TREE.map((t) => (
          <g key={t.id} onClick={() => setSel(t.id)} style={{ cursor: "pointer" }}>
            <clipPath id={`node-${t.id}`}><circle cx={t.x} cy={t.y} r={R} /></clipPath>
            <circle cx={t.x} cy={t.y} r={R} fill={T.overlay} />
            <rect x={t.x - R} y={t.y + R - 2 * R * t.fill} width={2 * R} height={2 * R * t.fill} fill={figColor(t.fill * 100)} clipPath={`url(#node-${t.id})`} />
            <circle cx={t.x} cy={t.y} r={R} fill="none" stroke={t.id === "mu" || NEXT.includes(t.id) ? A : T.ghost} strokeWidth={t.id === "mu" ? 2 : 1.5} strokeDasharray={t.id === "drills" || t.id === "c2b" ? "4 4" : undefined} />
            {t.id === "c2b" && <text x={t.x} y={t.y + 8} textAnchor="middle" style={{ ...hero(24), fill: T.ink, fontFamily: font }}>2</text>}
            {t.id === sel && <circle cx={t.x} cy={t.y} r={R + 5} fill="none" stroke={T.ink} strokeWidth={1.5} />}
            <rect x={t.x + R + 6} y={t.y - 18} width={t.id === "c2b" ? 130 : 96} height={36} fill={T.ground} />
            <text x={t.x + R + 12} y={t.y - 2} style={{ ...txt, fontSize: 13, fontWeight: 600, fill: t.id === "drills" ? T.ink2 : T.ink }}>{t.name}</text>
            <text x={t.x + R + 12} y={t.y + 14} style={{ ...txt, fill: T.ink2 }}>{t.value}</text>
          </g>
        ))}
      </svg>
    </Page>
  );
}

// ── C: the race to the gates ─────────────────────────────────────────────────
// Both lifts as a share of their own gate, so one axis holds them and the laggard is obvious.
function GateRace() {
  const [hover, setHover] = useState<number | null>(null);
  const W = 390, H = 300;
  const x = scale(0, WEEKS_AHEAD, 24, 372), y = scale(30, 112, H - 24, 10);
  const i = hover ?? 12;
  const series = [
    { l: LIFTS[0], name: "Pull-ups", color: T.ink, lane: -3, at: [10, 18], anchor: "start" as const },
    { l: LIFTS[1], name: "Dips", color: T.ink2, lane: 3, at: [-10, -8], anchor: "end" as const },
  ];
  return (
    <Page p={COBALT}>
      <Back />
      <h1 style={title}>First muscle-up</h1>
      <p style={{ ...prose, color: T.ink, fontSize: 15, lineHeight: "22px" }}>Pull-ups will likely open the drills last.</p>
      <div style={{ ...between, marginTop: 24, alignItems: "flex-end" }}>
        {series.map((s) => (
          <Readout key={s.name} label={`${s.name}, ${weekDate(i)}`} value={s.l.hist[i]} u={`of ${s.l.gate}`} />
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", margin: "16px -24px 0", touchAction: "pan-y" }}
        onPointerMove={(e) => setHover(Math.min(12, Math.max(0, Math.round(((frac(e) * W - 24) / 348) * WEEKS_AHEAD))))} onPointerLeave={() => setHover(null)}>
        {[40, 60, 80].map((v) => (
          <g key={v}>
            <line x1={24} x2={W} y1={y(v)} y2={y(v)} stroke={T.hair} />
            <text x={372} y={y(v) - 4} textAnchor="end" style={txt}>{v}%</text>
          </g>
        ))}
        <line x1={0} x2={W} y1={y(100)} y2={y(100)} stroke={T.ink3} strokeDasharray="2 3" />
        <text x={24} y={y(100) - 9} style={{ ...txt, fill: T.ink2 }}>Gate. Both here opens the transition drills.</text>
        {series.map(({ l, name, color, lane, at, anchor }) => {
          const f = fan(l), pc = (v: number) => y((v / l.gate!) * 100);
          const start: [number, number] = [x(12), pc(l.hist[12])];
          return (
            <g key={name}>
              <path d={band([start, [x(l.open![0]), y(100)]], [start, [x(l.open![1]), pc(f.lo(l.open![1]))]])} fill={color} fillOpacity={0.14} />
              <line x1={x(l.open![0])} x2={x(l.open![1])} y1={y(100) + lane} y2={y(100) + lane} stroke={color} strokeWidth={4} strokeLinecap="round" />
              <path d={line(l.hist.map((v, w) => [x(w), pc(v)]))} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
              <text x={x(12) + at[0]} y={pc(l.hist[12]) + at[1]} textAnchor={anchor} style={{ ...txt, fontSize: 12, fontWeight: 600, fill: color }}>{name}</text>
              <circle cx={x(i)} cy={pc(l.hist[i])} r={5} fill={A} stroke={T.ground} strokeWidth={2} />
            </g>
          );
        })}
        {hover != null && <line x1={x(i)} x2={x(i)} y1={10} y2={H - 24} stroke={T.ink3} />}
        {[[0, "Sep 26"], [12, "today"], [22.5, "Mar"], [28, "Apr"]].map(([w, n]) => (
          <text key={n} x={x(w as number)} y={H - 6} textAnchor={w === 0 ? "start" : w === 28 ? "end" : "middle"} style={{ ...txt, fill: n === "today" ? A : T.ink3 }}>{n}</text>
        ))}
      </svg>
      <div style={{ marginTop: 20 }}>
        {[["Dips", "4 reps to go", "Feb 10 – Mar 20"], ["Pull-ups", "3 reps to go", "Mar 1 – Apr 10"], ["Chest-to-bar", "at 2", "not projected yet"], ["Drills", "0 of 3", "after both gates"], ["Muscle-up", "0 reps", "May – Jul"]].map(([k, v, w]) => (
          <div key={k} style={{ display: "flex", alignItems: "center", height: 34, fontSize: 13 }}>
            <span style={{ width: 104, color: T.ink2 }}>{k}</span>
            <span style={{ ...nums, flex: 1 }}>{v}</span>
            <span style={{ ...nums, fontSize: 12, color: T.ink2 }}>{w}</span>
          </div>
        ))}
      </div>
      <Coach>Pull-ups need the extra set. Three more reps and the dips will already be waiting for you.</Coach>
    </Page>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Coach
// ═════════════════════════════════════════════════════════════════════════════
function CoachPage({ children }: { children: ReactNode }) {
  const foot = (
    <div style={{ position: "sticky", bottom: 0, background: T.ground }}>
      <div style={{ padding: "10px 24px 2px" }}>
        <div style={{ height: 40, display: "flex", alignItems: "center", padding: "0 12px", borderRadius: 6, border: `1px solid ${T.hair}`, fontSize: 13, color: T.ink3 }}>Ask about your plan</div>
      </div>
      <TabBar tabs={["Today", "Plan", "Body", "Coach"]} on="Coach" />
    </div>
  );
  return (
    <Page p={COBALT} footer={foot}>
      <div style={{ ...between, ...nums, fontSize: 13, color: T.ink2 }}><span>Saturday, Dec 19</span><span>week 3 of 19</span></div>
      <h1 style={title}>Coach</h1>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18 }}>
        <span style={{ width: 8, height: 8, borderRadius: 4, background: T.positive, flexShrink: 0 }} />
        <span style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600 }}>On track for Apr 11</span>
      </div>
      {children}
    </Page>
  );
}

// ── A: projection fan ────────────────────────────────────────────────────────
// [days from Nov 30, low km, high km]; the taper brings the long run back down before race day.
const FAN: [number, number, number][] = [[12, 12, 12], [19, 12.6, 13.2], [40, 13.6, 15.4], [62, 15.4, 18.4], [76, 17.4, 21.1], [90, 19.6, 23.6], [104, 22, 25], [111, 22.4, 25], [118, 15, 18], [125, 10, 12]];
const fanAt = (d: number): [number, number] => {
  const i = Math.max(1, FAN.findIndex((f) => f[0] >= d));
  const [a, b] = [FAN[i - 1], FAN[i]];
  const t = (d - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
const dur = (km: number) => { const m = Math.round((km * 6) / 5) * 5; return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
const dayDate = (d: number, o: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) => new Date(2026, 10, 30 + d).toLocaleDateString("en-US", o);

function CoachFan() {
  const [week, setWeek] = useState<number | null>(null); // a future Saturday, days from Nov 30
  const H = 280;
  const x = scale(0, 135, 4, 340), y = scale(8, 28, H - 22, 8);
  const [lo, hi] = week == null ? [12, 12] : fanAt(week);
  const km = (v: number) => String(Math.round(v * 10) / 10);
  return (
    <CoachPage>
      <div style={{ marginTop: 28, height: 108 }}>
        <Readout label={week == null ? "Longest run so far, Dec 12" : `Long run, ${dayDate(week)}`} value={week == null ? "12" : `${km(Math.round(lo))}–${km(Math.round(hi))}`} u="km" size={64} />
        <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>{week == null ? "about 1 h 12 at 6:00 /km" : `about ${dur(Math.round(lo))} – ${dur(Math.round(hi))}`}</div>
      </div>
      <svg viewBox={`0 0 342 ${H}`} width={342} height={H} style={{ display: "block", marginTop: 8, overflow: "visible", touchAction: "pan-y", cursor: "crosshair" }}
        onPointerMove={(e) => { const d = frac(e) * 135; setWeek(d < 19 ? null : Math.min(124, 5 + Math.round((d - 5) / 7) * 7)); }} onPointerLeave={() => setWeek(null)}>
        {[10, 15, 20].map((v) => (
          <g key={v}>
            <line x1={0} x2={342} y1={y(v)} y2={y(v)} stroke={T.hair} />
            <text x={0} y={y(v) + 13} style={txt}>{v} km</text>
          </g>
        ))}
        <line x1={0} x2={342} y1={y(25)} y2={y(25)} stroke={T.ink3} strokeDasharray="2 3" />
        <text x={0} y={y(25) - 5} style={{ ...txt, fill: T.ink2 }}>25 km, about 2 h 30: the most Saturday allows</text>
        <path d={band(FAN.map(([d, , h]) => [x(d), y(h)]), FAN.map(([d, l]) => [x(d), y(l)]))} fill={T.ghost} fillOpacity={0.8} />
        {([[55, 69, 16, "16 km · 1 h 35"], [83, 92, 21.1, "21.1 · 2 h 05"]] as const).map(([a, b, v, n]) => (
          <g key={n}>
            <line x1={x(a)} x2={x(b)} y1={y(v)} y2={y(v)} stroke={T.ink} strokeWidth={3} strokeLinecap="round" />
            <text x={x((a + b) / 2)} y={y(v) - 8} textAnchor="middle" style={{ ...txt, fill: T.ink2 }}>{n}</text>
          </g>
        ))}
        <line x1={x(132)} x2={x(132)} y1={y(28)} y2={y(8)} stroke={T.ink2} strokeWidth={2} />
        <text x={x(132) - 5} y={y(8) - 6} textAnchor="end" style={{ ...txt, fill: T.ink }}>race Apr 11</text>
        <path d={line([[x(5), y(11)], [x(12), y(12)]])} stroke={T.ink} strokeWidth={2.5} />
        <circle cx={x(5)} cy={y(11)} r={4} fill={T.ink} />
        <circle cx={x(12)} cy={y(12)} r={4} fill={T.ink} />
        <circle cx={x(19)} cy={y(13.2)} r={5} fill={T.ground} stroke={A} strokeWidth={2} />
        <text x={x(19)} y={y(13.2) - 10} textAnchor="middle" style={{ ...txt, fill: T.ink }}>today</text>
        <text x={x(19) + 9} y={y(13.2) + 14} style={{ ...txt, fill: T.ink2 }}>13.2 · 1 h 20</text>
        {week != null && <line x1={x(week)} x2={x(week)} y1={y(28)} y2={y(8)} stroke={T.ink3} />}
        {week != null && <line x1={x(week)} x2={x(week)} y1={y(hi)} y2={y(lo)} stroke={T.ink} strokeWidth={4} strokeLinecap="round" />}
        {["Dec", "Jan", "Feb", "Mar", "Apr"].map((n, i) => <text key={n} x={x([1, 32, 63, 91, 122][i])} y={H - 4} style={txt}>{n}</text>)}
      </svg>
      <Coach top={24}>2 h 30 caps your longest run near 25 km. That is enough to finish on Apr 11, not to race it.</Coach>
      <p style={{ ...label11, lineHeight: "16px", marginTop: 10 }}>The band is the likely range from 2 long runs. It narrows each week you run. Drag across the chart to look ahead.</p>
    </CoachPage>
  );
}

// ── B: adherence vs outcome ──────────────────────────────────────────────────
// Daily values from Mon Nov 30. 20 days logged (protein: today not yet), then nights still to come.
const SLEEP = [7.5, 7.1, 7.6, 7.0, 7.2, 7.7, 7.0, 7.4, 6.9, 7.2, 6.8, 7.0, 7.6, 6.8, 7.2, 6.6, 7.0, 6.4, 7.1, 7.1];
const PROTEIN = [88, 95, 102, 91, 110, 105, 95, 96, 110, 101, 108, 99, 118, 96, 108, 121, 104, 128, 99];

function Days({ values, target, max, height, fmt }: { values: number[]; target: number; max: number; height: number; fmt: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  // Bars start at zero; a wider gap splits the weeks.
  const x = (i: number) => i * 11.55 + Math.floor(i / 7) * 6, y = scale(0, max, height, 0);
  return (
    <>
      <div style={{ ...label11, ...nums, ...between, marginBottom: 8 }}>
        <span style={{ color: hover == null ? T.ink3 : T.ink }}>{hover == null ? "Each bar is a day" : `${dayDate(hover, { weekday: "short", month: "short", day: "numeric" })}: ${values[hover] == null ? "not logged yet" : fmt(values[hover])}`}</span>
        <span>line: {fmt(target)}</span>
      </div>
      <svg viewBox={`0 0 342 ${height}`} width={342} height={height} style={{ display: "block", overflow: "visible", touchAction: "pan-y" }}
        onPointerMove={(e) => setHover(Math.min(27, Math.floor(frac(e) * 28)))} onPointerLeave={() => setHover(null)}>
        {Array.from({ length: 28 }, (_, i) => (
          <g key={i} opacity={hover == null || hover === i ? 1 : 0.5}>
            {/* ghost to target, chalk for what happened: the gap is the shortfall */}
            <rect x={x(i) + 1} y={y(target)} width={8.5} height={height - y(target)} rx={2} fill={T.ghost} fillOpacity={values[i] == null ? 0.45 : 1} />
            {values[i] != null && <rect x={x(i) + 1} y={y(values[i])} width={8.5} height={height - y(values[i])} rx={2} fill={T.ink} />}
          </g>
        ))}
        <line x1={0} x2={342} y1={y(target)} y2={y(target)} stroke={T.ink3} strokeDasharray="2 3" />
        {values === SLEEP && <line x1={x(14)} x2={x(19) + 9.5} y1={height + 5} y2={height + 5} stroke={CAUTION} strokeWidth={2} />}
      </svg>
    </>
  );
}

function CoachPillars() {
  const weeks: [string, number][] = [["Nov 30", 3], ["Dec 7", 2], ["Dec 14", 2], ["Dec 21", 0]];
  return (
    <CoachPage>
      <div style={{ margin: "24px -12px 0", padding: "16px 12px 18px", borderRadius: 14, background: T.raised }}>
        <div style={{ ...between, alignItems: "center" }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Sleep is what's limiting you</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink2 }}><Dot color={CAUTION} />short</span>
        </div>
        <div style={{ margin: "14px 0 18px" }}><Readout label="Average this week" value="6.9" u="h of 7.5" size={64} /></div>
        <Days values={SLEEP} target={7.5} max={8} height={104} fmt={(v) => `${v} h`} />
        <div style={{ fontSize: 15, lineHeight: "22px", marginTop: 16 }}>Lower every week so far: 7.3, 7.1, 6.9. Lights out by 23:00 tonight starts turning it.</div>
      </div>

      <Section name="Protein" aside="112 g avg this week · up from 104" top={32}>
        <Days values={PROTEIN} target={125} max={135} height={64} fmt={(v) => `${v} g`} />
      </Section>

      <Section name="Sessions" aside="done of planned" top={32}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {weeks.map(([w, done], k) => (
            <div key={w}>
              <div style={{ display: "flex", gap: 3 }}>
                {[0, 1, 2].map((i) => <span key={i} style={{ flex: 1, height: 22, borderRadius: 3, boxSizing: "border-box", background: i < done ? T.ink : "transparent", border: i < done ? "none" : `1.5px solid ${k === 2 ? A : T.ghost}` }} />)}
              </div>
              <div style={{ ...label11, ...nums, marginTop: 6 }}>{w}{k < 3 ? ` · ${done}/3` : " · next"}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section name="And the result" aside="longest run" top={32}>
        <div style={{ display: "flex", gap: 32, ...nums }}>
          {[11, 12, 13.2].map((v, k) => (
            <div key={v}>
              <div><span style={{ ...hero(28), color: k === 2 ? T.ink3 : T.ink }}>{v}</span><span style={{ fontSize: 13, color: T.ink2 }}> km</span></div>
              <div style={{ ...label11, marginTop: 4 }}>{["1 h 07", "1 h 12", "1 h 20"][k]}{k === 2 && ", today"}</div>
            </div>
          ))}
        </div>
      </Section>
    </CoachPage>
  );
}

// ── C: what changed this week ────────────────────────────────────────────────
// Each line is a share of its own target, so the slopes compare.
type Change = { id: string; name: string; was: number; is: number; a: string; b: string; word: string; note: string };
const CHANGES: Change[] = [
  { id: "pull", name: "Pull-ups", was: 6 / 10, is: 7 / 10, a: "6", b: "7", word: "+1 rep", note: "A new best on Tuesday." },
  { id: "protein", name: "Protein", was: 104 / 125, is: 112 / 125, a: "104 g", b: "112 g", word: "+8 g", note: "Closer, still 13 g under." },
  { id: "dip", name: "Dips", was: 10 / 15, is: 11 / 15, a: "10", b: "11", word: "+1 rep", note: "Four short of the muscle-up gate." },
  { id: "sleep", name: "Sleep", was: 7.1 / 7.5, is: 6.9 / 7.5, a: "7.1 h", b: "6.9 h", word: "−0.2 h", note: "The one thing going the wrong way." },
  { id: "run", name: "Long run", was: 12 / 16, is: 13.2 / 16, a: "12 km", b: "13.2", word: "today", note: "Up to 13.2 km today, about 1 h 20. Your longest yet." },
];
const drawCss = `.vb-draw{stroke-dasharray:1;animation:vb-draw 700ms cubic-bezier(.23,1,.32,1) both}@keyframes vb-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.vb-draw{animation:none}}`;

function CoachChanges() {
  const [sel, setSel] = useState<string | null>(null);
  const H = 340;
  const y = scale(0.55, 1, H - 8, 34);
  return (
    <CoachPage>
      <style>{drawCss}</style>
      <p style={prose}>Four things moved since last week. Three went up.</p>
      <svg viewBox={`0 0 342 ${H}`} width={342} height={H} style={{ display: "block", marginTop: 20, overflow: "visible" }}>
        <text x={88} y={10} textAnchor="end" style={txt}>Dec 7 – 13</text>
        <text x={254} y={10} style={{ ...txt, fill: A }}>this week</text>
        <line x1={96} x2={246} y1={y(1)} y2={y(1)} stroke={T.ink3} strokeDasharray="2 3" />
        <text x={171} y={y(1) - 6} textAnchor="middle" style={txt}>target</text>
        <line x1={96} x2={96} y1={y(1)} y2={H} stroke={T.ghost} />
        <line x1={246} x2={246} y1={y(1)} y2={H} stroke={T.ghost} />
        {CHANGES.map((c) => {
          const down = c.is < c.was, pending = c.id === "run";
          const color = down ? CAUTION : T.ink;
          const dim = sel != null && sel !== c.id;
          return (
            <g key={c.id} opacity={dim ? 0.25 : 1} onClick={() => setSel(sel === c.id ? null : c.id)} style={{ cursor: "pointer" }}>
              <line x1={96} x2={246} y1={y(c.was)} y2={y(c.is)} stroke="transparent" strokeWidth={16} />
              {pending
                ? <line x1={96} x2={246} y1={y(c.was)} y2={y(c.is)} stroke={T.ink3} strokeWidth={2} strokeDasharray="4 4" />
                : <path className="vb-draw" pathLength={1} d={`M96 ${y(c.was)}L246 ${y(c.is)}`} stroke={color} strokeWidth={2.5} />}
              <circle cx={96} cy={y(c.was)} r={4} fill={color} />
              <circle cx={246} cy={y(c.is)} r={4.5} fill={pending ? T.ground : color} stroke={pending ? T.ink3 : color} strokeWidth={1.5} />
              <text x={88} y={y(c.was) + 4} textAnchor="end" style={{ ...txt, fontSize: 12, fill: T.ink2 }}>{c.a}</text>
              <text x={254} y={y(c.is) + 4} style={{ ...txt, fontSize: 12, fill: pending ? T.ink3 : T.ink, fontWeight: 600 }}>{c.b} <tspan style={{ fill: T.ink2, fontWeight: 400 }}>{c.name.toLowerCase()}</tspan></text>
            </g>
          );
        })}
      </svg>
      <div style={{ marginTop: 20 }}>
        {CHANGES.map((c) => (
          <button key={c.id} onClick={() => setSel(sel === c.id ? null : c.id)} style={{ ...reset, display: "flex", alignItems: "baseline", gap: 10, width: "100%", padding: "8px 0" }}>
            <span style={{ width: 68, fontSize: 13, color: T.ink2 }}>{c.name}</span>
            <span style={{ ...nums, width: 52, fontSize: 13, fontWeight: 600, color: c.id === "run" ? T.ink3 : T.ink }}>{c.word}</span>
            <span style={{ flex: 1, fontSize: 13, lineHeight: "18px", color: sel === c.id ? T.ink : T.ink2 }}>{c.note}</span>
          </button>
        ))}
      </div>
      <Coach top={20}>Keep the training as it is. Get to bed by 23:00 four nights this week.</Coach>
    </CoachPage>
  );
}

// ── gallery entries ──────────────────────────────────────────────────────────
export const screens: MockScreen[] = [
  {
    id: "vizbody-body",
    title: "Body, with visualization",
    why: "Show not just where each muscle stands but whether it is moving, where it is heading, and what that means.",
    variants: [
      { name: "Eight weeks", note: "The figure replays your last eight weeks from four flat snapshots; strong on progress, thinner on today's detail. Bends the near-zero motion rule (Play steps through four hard cuts).", render: () => <BodyTime /> },
      { name: "Strength curves", note: "The figure shows which muscles a lift builds, and each lift runs to its muscle-up gate and rough ceiling; the most informative and the most to read. Follows DESIGN.md.", render: () => <BodyCurves /> },
      { name: "Among men your build", note: "100 dots are 100 men like you, so the percentile can be counted by eye; no 3D, and it invites comparison with others. Follows DESIGN.md.", render: () => <BodyPlace /> },
    ],
  },
  {
    id: "vizbody-skill",
    title: "Muscle-up skill page",
    why: "Make clear how far each prerequisite is, what opens next, and roughly when the first rep lands.",
    variants: [
      { name: "Gate tracks", note: "One notch per rep, dated when first reached, then every expected window on one timeline; exact and plain, the longest page. Follows DESIGN.md.", render: () => <SkillTracks /> },
      { name: "Skill tree", note: "Steps fill from the bottom and join up to the muscle-up; the order is obvious at a glance, dates and rates are a tap away. Bends no-cards (raised detail sheet).", render: () => <SkillTree /> },
      { name: "Race to the gates", note: "Pull-ups and dips as a share of their own gate on one chart, so the laggard is visible; only covers the countable lifts. Bends the 24px page padding (full-bleed chart) and one display numeral per screen (it has two).", render: () => <GateRace /> },
    ],
  },
  {
    id: "vizbody-coach",
    title: "Coach, with evidence",
    why: "Every verdict the coach gives comes with the picture that proves it, honest about range and limits.",
    variants: [
      { name: "Projection fan", note: "Long run out to race day as a band, with the 2 h 30 cap drawn on it; drag to look ahead. One goal only, nothing on protein or sleep. Follows DESIGN.md.", render: () => <CoachFan /> },
      { name: "What's limiting you", note: "Twenty days of each pillar with the limiter lifted and enlarged; very clear about cause, busier. Bends no-cards (raised panel for sleep).", render: () => <CoachPillars /> },
      { name: "What changed", note: "Last week to this week as slopes against each target; a fast weekly read, no long view. Bends near-zero motion (lines draw in once).", render: () => <CoachChanges /> },
    ],
  },
];
