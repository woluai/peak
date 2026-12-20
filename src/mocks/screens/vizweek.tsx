// Today and Plan visualization mocks. See src/mocks/README.md for the brief.
// Invented values: daily minutes before today (Sep 28 – Dec 17, including which sessions were cut short),
// daily protein and sleep, bed times, muscle fatigue levels, every Saturday long run that is not one of
// the persona's milestones, weekly planned minutes (same list as shell.tsx), phase boundaries, deloads,
// taper, and the "late Feb" window for 21.1 km.
import { useState, type CSSProperties, type ReactNode } from "react";
import { FRONT, BACK } from "../../data/bodyGeometry";
import type { MockScreen } from "../kit";
import { T, COBALT, font, nums, hero, unit, title, prose, between, label11, Btn, Section, Dot, Page } from "./direction";

const P = COBALT;
const FATIGUE = ["#282320", "#4e372a", "#774c33", "#a6653e", "#d77e49"];
const CHALK = ["rgba(238,235,229,0.05)", "rgba(238,235,229,0.2)", "rgba(238,235,229,0.4)", "rgba(238,235,229,0.65)", T.ink];

// ── data ─────────────────────────────────────────────────────────────────────
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const TODAY = 5; // Saturday in this week
// this week, Mon Dec 14 – Sun Dec 20
const PLAN_MIN = [0, 40, 0, 40, 0, 80, 0];
const DONE_MIN = [0, 40, 0, 38, 0, 0, 0];
const PROTEIN = [104, 121, 98, 126, 111]; // Mon–Fri; today is still being eaten
const SLEEP = [6.4, 6.8, 7.1, 7.4, 6.7, 7.0]; // the night ending that morning
const BED = [1.08, 0.67, 0.5, 0.08, 0.83, 0.58]; // hours after 23:00

// 12 weeks of daily minutes, Mon Sep 28 – Sun Dec 20. The plan starts in week 10 (Nov 30).
const CAL = [
  [0, 0, 0, 0, 0, 35, 0], [0, 25, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 40, 0], [0, 0, 30, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 45, 0], [0, 30, 0, 0, 0, 0, 25], [0, 0, 0, 0, 0, 50, 0], [0, 35, 0, 0, 0, 48, 0],
  [0, 0, 0, 30, 0, 55, 0], [0, 26, 0, 25, 0, 65, 0], [0, 15, 0, 13, 0, 72, 0], DONE_MIN,
];

// The season: week 1 starts Nov 30, week 3 is now, race is the Sunday of week 19.
const WEEK_START = ["Nov 30", "Dec 7", "Dec 14", "Dec 21", "Dec 28", "Jan 4", "Jan 11", "Jan 18", "Jan 25", "Feb 1", "Feb 8", "Feb 15", "Feb 22", "Mar 1", "Mar 8", "Mar 15", "Mar 22", "Mar 29", "Apr 5"];
const SEASON = [110, 132, 160, 175, 225, 235, 245, 185, 250, 260, 270, 190, 265, 280, 285, 285, 220, 180, 90];
const SEASON_DONE = [116, 100, 78];
const SATS = ["Dec 5", "Dec 12", "Dec 19", "Dec 26", "Jan 2", "Jan 9", "Jan 16", "Jan 23", "Jan 30", "Feb 6", "Feb 13", "Feb 20", "Feb 27", "Mar 6", "Mar 13", "Mar 20", "Mar 27", "Apr 3"];
const LONG = [10.8, 12, 13.2, 14.5, 13, 14.5, 15.2, 12, 16, 17.5, 19.2, 14, 21.1, 22, 23.5, 25, 18, 12];
const MILE: Record<number, string> = { 8: "expected Jan 24 – Feb 7", 12: "expected late Feb", 15: "expected Mar 7 – 21" };

const round5 = (km: number) => Math.round((km * 6) / 5) * 5;
const hm = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`);
const dur = (km: number) => hm(round5(km));

// ── shared bits ──────────────────────────────────────────────────────────────
const small: CSSProperties = { ...label11, ...nums };
const seven: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", justifyItems: "center" };
const svgText = (fill: string, weight = 400, size = 11) => ({ fill, fontSize: size, fontWeight: weight, fontFamily: font, style: nums });
const halo = { stroke: T.ground, strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;

function DayLetters() {
  return (
    <div style={{ ...seven, marginTop: 8 }}>
      {DAYS.map((d, i) => <span key={i} style={{ fontSize: 11, fontWeight: i === TODAY ? 600 : 400, color: i === TODAY ? T.ink : T.ink3 }}>{d}</span>)}
    </div>
  );
}

// Week strip upgraded with minutes: ghost = planned, chalk = done, cobalt outline = today.
function LoadBars({ h = 80, w = 24 }: { h?: number; w?: number }) {
  return (
    <div>
      <div style={seven}>
        {PLAN_MIN.map((plan, i) => {
          const done = DONE_MIN[i];
          const now = i === TODAY;
          return (
            <div key={i} style={{ height: h + 18, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 4 }}>
              {plan ? (
                <>
                  <span style={{ ...small, color: now ? T.ink : T.ink2 }}>{done || plan}</span>
                  <div style={{ position: "relative", width: w, height: (plan / 80) * h, borderRadius: 3, boxSizing: "border-box", border: `1.5px solid ${now ? P.accent : T.ghost}` }}>
                    {done > 0 && <div style={{ position: "absolute", left: -1.5, right: -1.5, bottom: -1.5, height: (done / 80) * h, borderRadius: 3, background: T.ink }} />}
                  </div>
                </>
              ) : (
                <div style={{ width: 12, height: 2, borderRadius: 1, background: T.ghost }} />
              )}
            </div>
          );
        })}
      </div>
      <DayLetters />
    </div>
  );
}

// Seven cells against a target: the outline is the target, the chalk fill is what happened.
function Cells({ values, target, h = 36 }: { values: (number | undefined)[]; target: number; h?: number }) {
  return (
    <div style={seven}>
      {DAYS.map((_, i) => {
        const v = values[i];
        return (
          <div key={i} title={v ? String(v) : undefined} style={{ position: "relative", width: 24, height: h, borderRadius: 3, boxSizing: "border-box", overflow: "hidden", border: `1px solid ${i === TODAY && !v ? P.accent : T.ghost}` }}>
            {v && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${Math.min(1, v / target) * 100}%`, background: T.ink }} />}
          </div>
        );
      })}
    </div>
  );
}

function TrainingCells() {
  return (
    <div style={{ ...seven, alignItems: "center", height: 16 }}>
      {PLAN_MIN.map((plan, i) =>
        plan ? (
          <div key={i} style={{ width: 24, height: 16, borderRadius: 3, boxSizing: "border-box", background: DONE_MIN[i] ? T.ink : "transparent", border: DONE_MIN[i] ? "none" : `1.5px solid ${i === TODAY ? P.accent : T.ghost}` }} />
        ) : (
          <div key={i} style={{ width: 12, height: 2, borderRadius: 1, background: T.ghost }} />
        ),
      )}
    </div>
  );
}

function Strip({ name, value, color, word, children }: { name: string; value: string; color: string; word: string; children: ReactNode }) {
  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: 13, marginBottom: 8 }}>
        <span style={{ color: T.ink2 }}>{name}</span>
        <span style={{ ...nums, flex: 1 }}>{value}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink2 }}><Dot color={color} />{word}</span>
      </div>
      {children}
    </div>
  );
}

const ProteinStrip = () => <Strip name="Protein" value="112 g avg, aim 125" color={P.caution} word="a bit low"><Cells values={PROTEIN} target={125} /></Strip>;
const SleepStrip = () => <Strip name="Sleep" value="6.9 h avg, aim 7.5" color={P.caution} word="short"><Cells values={SLEEP} target={7.5} /></Strip>;

// 12 weeks, one column per week, shaded by minutes. Tap or hover a day to read it.
const step = (m: number) => (m === 0 ? 0 : m < 30 ? 1 : m < 45 ? 2 : m < 65 ? 3 : 4);
const calDate = (w: number, d: number) => new Date(2026, 8, 28 + w * 7 + d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

function Calendar({ ramp, cell = 22, totals = false }: { ramp: string[]; cell?: number; totals?: boolean }) {
  const [sel, setSel] = useState<[number, number]>([11, TODAY]);
  const [w, d] = sel;
  const isToday = w === 11 && d === TODAY;
  const cols: CSSProperties = { display: "grid", gridTemplateColumns: "14px repeat(12, 1fr)", gap: 3 };
  return (
    <div>
      <div style={{ ...nums, fontSize: 12, color: T.ink2, marginBottom: 10 }}>
        {calDate(w, d)} · {isToday ? "long run, about 1 h 20 planned" : d > TODAY && w === 11 ? "not yet" : CAL[w][d] ? `${CAL[w][d]} min` : "rest"}
      </div>
      <div style={{ ...cols, ...small, marginBottom: 4 }}>
        <span />
        {CAL.map((_, i) => <span key={i} style={{ whiteSpace: "nowrap" }}>{({ 0: "Oct", 5: "Nov", 9: "Dec" } as Record<number, string>)[i]}</span>)}
      </div>
      <div style={{ ...cols, gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoFlow: "column" }}>
        {DAYS.map((x, i) => <span key={i} style={{ ...small, alignSelf: "center" }}>{i % 2 === 0 ? x : ""}</span>)}
        {CAL.map((week, wi) =>
          week.map((m, di) => {
            const now = wi === 11 && di === TODAY;
            const picked = wi === w && di === d && !now;
            return (
              <div
                key={`${wi}-${di}`}
                onClick={() => setSel([wi, di])}
                onMouseEnter={() => setSel([wi, di])}
                style={{ borderRadius: 3, boxSizing: "border-box", background: wi === 11 && di >= TODAY ? "transparent" : ramp[step(m)], border: now ? `2px solid ${P.accent}` : picked ? `1px solid ${T.ink}` : wi === 11 && di > TODAY ? `1px solid ${T.ghost}` : "none" }}
              />
            );
          }),
        )}
      </div>
      {totals && (
        <div style={{ ...cols, alignItems: "end", marginTop: 10 }}>
          <span />
          {CAL.map((week, i) => {
            const min = week.reduce((a, b) => a + b, 0);
            return (
              <div key={i} style={{ height: 44, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 3 }}>
                {i >= 9 && <span style={{ ...small, color: T.ink2 }}>{min}</span>}
                <div style={{ width: "100%", height: (min / 160) * 36, borderRadius: 3, background: T.ink }} />
              </div>
            );
          })}
        </div>
      )}
      <div style={{ ...between, ...small, marginTop: 8 }}>
        <span>{totals ? "Minutes per week" : "Last 12 weeks"}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
          rest {ramp.map((c) => <span key={c} style={{ width: 10, height: 10, borderRadius: 2, background: c }} />)} 65 min +
        </span>
      </div>
    </div>
  );
}

// Long run per Saturday as a line under the 2 h 30 allowance.
function Spark({ w = 358, h = 96, labels = true }: { w?: number; h?: number; labels?: boolean }) {
  const top = labels ? 18 : 3;
  const base = h - (labels ? 16 : 3);
  const x = (i: number) => 4 + (i / (LONG.length - 1)) * (w - 8);
  const y = (min: number) => base - (min / 150) * (base - top);
  const pts = (from: number, to: number) => LONG.slice(from, to).map((km, i) => `${x(i + from)},${y(km * 6)}`).join(" ");
  return (
    <svg width={w} height={h} role="img" aria-label="Long run by week, rising to 25 km, about 2 h 30" style={{ display: "block", overflow: "visible" }}>
      <line x1={0} x2={w} y1={y(150)} y2={y(150)} stroke={T.ink3} strokeDasharray="2 4" />
      <polyline points={pts(1, LONG.length)} fill="none" stroke={T.ink3} strokeWidth={1.5} strokeDasharray="4 3" strokeLinejoin="round" />
      <polyline points={pts(0, 2)} fill="none" stroke={T.ink} strokeWidth={2} />
      {[0, 1].map((i) => <circle key={i} cx={x(i)} cy={y(LONG[i] * 6)} r={3} fill={T.ink} />)}
      <circle cx={x(2)} cy={y(LONG[2] * 6)} r={5} fill={T.ground} stroke={P.accent} strokeWidth={2} />
      <circle cx={x(15)} cy={y(150)} r={4} fill={T.ink2} stroke={T.ground} strokeWidth={2} />
      {labels && (
        <>
          <text x={0} y={y(150) - 6} {...svgText(T.ink3)}>2 h 30 allowance</text>
          <text x={x(15)} y={y(150) - 6} textAnchor="middle" {...svgText(T.ink2)}>25 km · Mar 7 – 21</text>
          <text x={x(2) - 6} y={y(LONG[2] * 6) + 20} {...svgText(T.ink)}>13.2 km today</text>
          <text x={w} y={h - 2} textAnchor="end" {...svgText(T.ink3)}>taper → Apr 11</text>
        </>
      )}
    </svg>
  );
}

// The expected window as a band on a date axis (Dec 14 → Feb 14), today marked.
function RangeBar({ w = 358, labels = true }: { w?: number; labels?: boolean }) {
  const x = (day: number) => (day / 62) * w;
  const y = labels ? 22 : 2;
  return (
    <svg width={w} height={labels ? 62 : 14} role="img" aria-label="16 km expected between Jan 24 and Feb 7; today is Dec 19" style={{ display: "block", overflow: "visible" }}>
      <defs>
        <pattern id="vz-hatch" width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={1} y1={0} x2={1} y2={5} stroke={T.ink3} strokeWidth={1.5} />
        </pattern>
      </defs>
      <rect x={0} y={y + 4} width={w} height={2} rx={1} fill={T.ghost} />
      <rect x={x(41)} y={y} width={x(55) - x(41)} height={10} rx={3} fill="url(#vz-hatch)" stroke={T.ink3} />
      <rect x={x(5) - 1} y={y - 3} width={2} height={16} rx={1} fill={P.accent} />
      {labels && (
        <>
          <text x={x(5) - 1} y={12} {...svgText(T.ink, 600)}>today</text>
          <text x={x(48)} y={12} textAnchor="middle" {...svgText(T.ink, 600)}>16 km · about 1 h 35</text>
          {([[18, "Jan 1"], [49, "Feb 1"]] as const).map(([d, t]) => (
            <g key={t}>
              <rect x={x(d)} y={y + 8} width={1} height={6} fill={T.ghost} />
              <text x={x(d)} y={y + 26} textAnchor="middle" {...svgText(T.ink3)}>{t}</text>
            </g>
          ))}
          <text x={x(48)} y={y + 39} textAnchor="middle" {...svgText(T.ink2)}>Jan 24 – Feb 7</text>
        </>
      )}
    </svg>
  );
}

const Recent = () => (
  <Section name="Recent">
    <div style={{ fontSize: 13 }}>Easy run 6.2 km</div>
    <div style={{ ...nums, fontSize: 12, color: T.ink3, marginTop: 4 }}>Thu 07:02 · 38 min · 6:08 /km ✓</div>
  </Section>
);

const DateRow = () => (
  <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Saturday, Dec 19</span><span style={nums}>week 3 of 19</span></div>
);

function Start() {
  const [on, setOn] = useState(false);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 20 }}>
      <Btn onClick={() => setOn(!on)}>{on ? "Finish run" : "Start long run"}</Btn>
      <span style={{ ...nums, fontSize: 13, color: T.ink3 }}>{on ? "Running · 0:00:12" : "Backup Sun 18:00, 20 min"}</span>
    </div>
  );
}

function Lead() {
  return (
    <>
      <DateRow />
      <h1 style={title}>Long run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}>
        <span style={{ fontSize: 15, color: T.ink2, marginRight: 2 }}>up to</span>
        <span style={hero(64)}>13.2</span>
        <span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20 · 09:00 · park</div>
      <Start />
    </>
  );
}

const CoachSays = ({ children }: { children: ReactNode }) => <p style={{ ...prose, fontSize: 15, lineHeight: "22px", color: T.ink, maxWidth: "34ch", margin: 0 }}>{children}</p>;

// ── Today ────────────────────────────────────────────────────────────────────
function TodayLoad() {
  return (
    <Page p={P} tab="Today">
      <Lead />
      <Section name="This week" aside="78 of 160 min">
        <LoadBars />
        <div style={{ fontSize: 13, color: T.ink2, marginTop: 14 }}>Today's 80 min is half of the week.</div>
        <div style={{ marginTop: 12 }}>
          <Strip name="Training" value="2 of 3 sessions" color={T.positive} word="on track"><TrainingCells /></Strip>
          <ProteinStrip />
          <SleepStrip />
          <DayLetters />
        </div>
      </Section>
      <Recent />
    </Page>
  );
}

function TodayCalendar() {
  return (
    <Page p={P} tab="Today">
      <DateRow />
      <h1 style={title}>Long run, up to 13.2&nbsp;km</h1>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20 · 09:00 · park</div>
      <Start />
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 40 }}>
        <span style={hero(64)}>11</span>
        <span style={unit}>plan days in a row</span>
      </div>
      <p style={{ ...prose, margin: "10px 0 20px" }}>Three weeks in, you train more than twice as much as you did in October.</p>
      <Calendar ramp={FATIGUE} totals />
      <Recent />
    </Page>
  );
}

const LOADED: Record<string, number> = { calves: 2, hams: 1, quads: 1, lats: 1 };

function Recovery({ view }: { view: "front" | "back" }) {
  const g = view === "front" ? FRONT : BACK;
  return (
    <div style={{ textAlign: "center" }}>
      <svg viewBox={g.viewBox} style={{ width: 76, display: "block" }} role="img" aria-label={`Recovery, ${view}`}>
        <path d={g.silhouette} fill={T.overlay} />
        {Object.entries(g.muscles).map(([id, d]) => d && <path key={id} d={d} fill={FATIGUE[LOADED[id] ?? 0]} stroke={T.ground} strokeWidth={3} />)}
      </svg>
      <div style={{ ...small, marginTop: 6 }}>{view === "front" ? "Front" : "Back"}</div>
    </div>
  );
}

// Nights on a 22:30 → 07:30 axis; the outline is the 23:00 – 06:30 target.
function Nights() {
  const x = (h: number) => `${((h + 0.5) / 9) * 100}%`; // h = hours after 23:00
  return (
    <div>
      {SLEEP.map((s, i) => {
        const last = i === SLEEP.length - 1;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", height: last ? 24 : 16 }}>
            <span style={{ ...small, width: 16, color: last ? T.ink : T.ink3, fontWeight: last ? 600 : 400 }}>{DAYS[i]}</span>
            <div style={{ flex: 1, position: "relative", height: last ? 16 : 8 }}>
              <div style={{ position: "absolute", top: 0, bottom: 0, left: x(0), width: `${(7.5 / 9) * 100}%`, borderRadius: 3, boxSizing: "border-box", border: `1px solid ${T.ghost}` }} />
              <div style={{ position: "absolute", top: last ? 3 : 1, bottom: last ? 3 : 1, left: x(BED[i]), width: `${(s / 9) * 100}%`, borderRadius: 3, background: last ? T.ink : T.ink3 }} />
            </div>
            <span style={{ ...small, width: 40, textAlign: "right", color: last ? T.ink : T.ink3 }}>{s.toFixed(1)} h</span>
          </div>
        );
      })}
      <div style={{ position: "relative", height: 14, margin: "4px 40px 0 16px", ...small }}>
        {([[0, "23:00"], [7.5, "06:30"]] as const).map(([h, t]) => <span key={t} style={{ position: "absolute", left: x(h), transform: "translateX(-50%)" }}>{t}</span>)}
      </div>
    </div>
  );
}

function TodayReady() {
  return (
    <Page p={P} tab="Today">
      <DateRow />
      <h1 style={title}>Ready for 13.2&nbsp;km</h1>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>Long run · about 1 h 20 · 09:00 · park</div>
      <p style={prose}>Sleep is the weak spot, not your legs. Start slower than 6:00 /km if it feels heavy.</p>
      <Start />

      <Section name="Last night" aside="7.0 h of 7.5">
        <Nights />
        <p style={prose}>In bed about 35 min after 23:00 on average this week. That is the whole 0.6 h shortfall.</p>
      </Section>

      <Section name="Still recovering">
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Recovery view="front" />
          <Recovery view="back" />
          <div style={{ flex: 1, fontSize: 13, lineHeight: "20px", color: T.ink2 }}>
            Calves still carry a little from Thursday's run. The rest is close to fresh.
            <div style={{ display: "flex", gap: 2, marginTop: 14 }}>{FATIGUE.map((c) => <span key={c} style={{ flex: 1, height: 6, borderRadius: 2, background: c }} />)}</div>
            <div style={{ ...between, ...label11, marginTop: 4 }}><span>Fresh</span><span>Loaded</span></div>
          </div>
        </div>
      </Section>

      <Section name="Today's effort" aside="Saturdays">
        {([["Dec 5", 67, "1 h 07"], ["Dec 12", 72, "1 h 12"], ["Today", 80, "about 1 h 20"]] as const).map(([d, m, t]) => {
          const now = d === "Today";
          return (
            <div key={d} style={{ ...nums, display: "flex", alignItems: "center", height: 26, fontSize: 12 }}>
              <span style={{ width: 52, color: now ? T.ink : T.ink3, fontWeight: now ? 600 : 400 }}>{d}</span>
              <div style={{ flex: 1 }}>
                <div style={{ width: `${(m / 80) * 100}%`, height: 12, borderRadius: 3, boxSizing: "border-box", background: now ? "transparent" : T.ink, border: now ? `1.5px solid ${P.accent}` : "none" }} />
              </div>
              <span style={{ width: 92, textAlign: "right", color: now ? T.ink : T.ink2 }}>{t}</span>
            </div>
          );
        })}
        <p style={prose}>Your longest yet, one 10% step past 12 km.</p>
      </Section>
      <Recent />
    </Page>
  );
}

// ── Plan ─────────────────────────────────────────────────────────────────────
const ROWS: [string, string, string][] = [
  ["Mon 14", "Rest", ""], ["Tue 15", "Muscle-up prep", "40 min ✓"], ["Wed 16", "Rest", ""], ["Thu 17", "Easy run 6.2 km", "38 min ✓"],
  ["Fri 18", "Rest", ""], ["Sat 19", "Long run, up to 13.2 km", "about 1 h 20"], ["Sun 20", "Backup", "18:00 · 20 min"],
];

function WeekRows() {
  return (
    <Section name="This week" aside="2 of 3 sessions">
      {ROWS.map(([d, n, m], i) => {
        const now = i === TODAY;
        const quiet = n === "Rest" || n === "Backup";
        return (
          <div key={d} style={{ position: "relative", display: "flex", alignItems: "center", height: quiet ? 24 : 30, fontSize: 13 }}>
            {now && <div style={{ position: "absolute", left: -12, top: 7, bottom: 7, width: 2, borderRadius: 1, background: P.accent }} />}
            <span style={{ ...nums, width: 60, color: now ? T.ink : T.ink3, fontWeight: now ? 600 : 400 }}>{d}</span>
            <span style={{ flex: 1, color: quiet ? T.ink3 : T.ink, fontWeight: now ? 600 : 400 }}>{n}</span>
            <span style={{ ...nums, fontSize: 12, color: T.ink2 }}>{m}</span>
          </div>
        );
      })}
    </Section>
  );
}

function PlanHead({ name }: { name: string }) {
  return (
    <>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Marathon · Apr 11</span><span style={nums}>16 weeks to go</span></div>
      <h1 style={title}>{name}</h1>
    </>
  );
}

function PlanPeriod() {
  const [sel, setSel] = useState(2);
  const x = (i: number) => 30 + i * 16.4; // left edge of week i
  const y = (min: number) => 214 - (min / 300) * 180;
  const mid = (i: number) => x(i) + 6;
  const line = LONG.map((km, i) => `${mid(i)},${y(km * 6)}`);
  return (
    <Page p={P} tab="Plan">
      <PlanHead name="Build to 25 km" />
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 20, minHeight: 40 }}>
        <span style={{ color: T.ink, fontWeight: 600 }}>Week of {WEEK_START[sel]}</span> · {SEASON_DONE[sel] != null ? `${SEASON_DONE[sel]} of ${SEASON[sel]} min` : `${SEASON[sel]} min planned`}
        <br />{sel < LONG.length ? `Long run ${LONG[sel]} km · about ${dur(LONG[sel])}` : "Race day Sunday · 42.2 km"}
      </div>
      <svg width={358} height={262} viewBox="0 0 358 262" style={{ display: "block", margin: "6px -8px 0", overflow: "visible" }} role="img" aria-label="Weekly training minutes to Apr 11 with the Saturday long run">
        {[0, 100, 200, 300].map((m) => (
          <g key={m}>
            <line x1={28} x2={342} y1={y(m)} y2={y(m)} stroke={T.ghost} strokeOpacity={0.5} />
            <text x={22} y={y(m) + 4} textAnchor="end" {...svgText(T.ink3)}>{m}</text>
          </g>
        ))}
        {SEASON.map((m, i) => (
          <g key={i}>
            <rect x={x(i)} y={y(m)} width={12} height={214 - y(m)} rx={3} fill={i === sel ? T.fill : "none"} stroke={i === 2 ? P.accent : i === sel ? T.ink2 : T.ghost} strokeWidth={1.5} />
            {SEASON_DONE[i] != null && <rect x={x(i)} y={y(SEASON_DONE[i])} width={12} height={214 - y(SEASON_DONE[i])} rx={3} fill={T.ink} />}
          </g>
        ))}
        <polyline points={line.slice(1).join(" ")} fill="none" stroke={T.ink} strokeWidth={1.5} strokeDasharray="4 3" strokeLinejoin="round" />
        <polyline points={line.slice(0, 3).join(" ")} fill="none" stroke={T.ground} strokeWidth={6} />
        <polyline points={line.slice(0, 3).join(" ")} fill="none" stroke={T.ink} strokeWidth={2} />
        {[0, 1].map((i) => <circle key={i} cx={mid(i)} cy={y(LONG[i] * 6)} r={3} fill={T.ink} stroke={T.ground} strokeWidth={2} />)}
        <circle cx={mid(2)} cy={y(LONG[2] * 6)} r={5} fill={T.ground} stroke={P.accent} strokeWidth={2} />
        {([[8, "16 km"], [12, "21.1"], [15, "25 km"]] as const).map(([i, t]) => (
          <g key={t}>
            <circle cx={mid(i)} cy={y(LONG[i] * 6)} r={4} fill={T.ink} stroke={T.ground} strokeWidth={2} />
            <text x={mid(i)} y={y(LONG[i] * 6) - 10} textAnchor="middle" {...svgText(T.ink, 600)} {...halo}>{t}</text>
          </g>
        ))}
        {[7, 11].map((i) => <text key={i} x={mid(i)} y={y(SEASON[i]) - 6} textAnchor="middle" {...svgText(T.ink3)} {...halo}>easy</text>)}
        <line x1={mid(2)} x2={mid(2)} y1={28} y2={y(SEASON[2]) - 4} stroke={P.accent} />
        <text x={mid(2) - 6} y={22} {...svgText(T.ink, 600)}>you are here</text>
        <line x1={mid(18)} x2={mid(18)} y1={28} y2={y(SEASON[18]) - 4} stroke={T.ink} />
        <text x={mid(18) + 6} y={22} textAnchor="end" {...svgText(T.ink, 600)}>Apr 11 ★</text>
        {([[0, "Dec"], [5, "Jan"], [9, "Feb"], [13, "Mar"], [18, "Apr"]] as const).map(([i, t]) => <text key={t} x={x(i)} y={229} {...svgText(T.ink3)}>{t}</text>)}
        {([[0, 3, "Ramp"], [4, 12, "Build"], [13, 15, "Peak"], [16, 18, "Taper"]] as const).map(([a, b, t]) => (
          <g key={t}>
            <rect x={x(a)} y={240} width={x(b) + 12 - x(a)} height={2} rx={1} fill={a === 0 ? T.ink : T.ghost} />
            <text x={(x(a) + x(b) + 12) / 2} y={256} textAnchor="middle" {...svgText(a === 0 ? T.ink : T.ink2)}>{t}</text>
          </g>
        ))}
        {SEASON.map((_, i) => <rect key={i} x={x(i) - 2} y={28} width={16.4} height={188} fill="transparent" onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} />)}
      </svg>
      <div style={{ ...small, display: "flex", gap: 14, marginTop: 10 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 10, borderRadius: 2, border: `1.5px solid ${T.ghost}` }} />planned min</span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 10, borderRadius: 2, background: T.ink }} />done</span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 14, borderTop: `1.5px dashed ${T.ink}` }} />long run min</span>
      </div>
      <WeekRows />
    </Page>
  );
}

function PlanLadder() {
  const span = 196; // px for the 150 min allowance
  const left = 52;
  const rows = LONG.map((km, i) => ({ km, i })).reverse();
  return (
    <Page p={P} tab="Plan">
      <PlanHead name="Long run ladder" />
      <p style={prose}>Every Saturday to race day. Read it from the bottom up.</p>

      <div style={{ ...nums, display: "flex", alignItems: "center", height: 34, marginTop: 20, fontSize: 13 }}>
        <span style={{ width: left, fontWeight: 600 }}>Apr 11</span>
        <span style={{ flex: 1, fontWeight: 600 }}>★ Marathon, 42.2 km</span>
      </div>
      <div style={{ ...small, width: left + span, textAlign: "right", color: T.ink2, padding: "8px 0 6px" }}>2 h 30 allowance caps this near 25 km</div>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: left + span, top: -4, bottom: 0, borderLeft: `1px dashed ${T.ink3}` }} />
        {rows.map(({ km, i }) => {
          const done = i < 2;
          const now = i === 2;
          const mile = MILE[i];
          const len = ((done ? km * 6 : round5(km)) / 150) * span;
          const strong = now || mile;
          return (
            <div key={i} style={{ ...nums, display: "flex", alignItems: "flex-start", height: mile ? 40 : 26, fontSize: 12 }}>
              <span style={{ width: left, lineHeight: "26px", color: strong ? T.ink : T.ink3, fontWeight: strong ? 600 : 400 }}>{SATS[i]}</span>
              <div style={{ position: "relative", width: span, height: 26 }}>
                <div style={{ position: "absolute", top: 12, left: 0, width: len, height: 2, borderRadius: 1, background: done ? T.ink : now ? P.accent : T.ghost }} />
                <div style={{ position: "absolute", top: strong ? 7 : 9, left: len - (strong ? 6 : 4), width: strong ? 12 : 8, height: strong ? 12 : 8, boxSizing: "border-box", borderRadius: "50%", background: now ? T.ground : done ? T.ink : mile ? T.ink2 : T.ghost, border: now ? `2px solid ${P.accent}` : "none" }} />
                {mile && <span style={{ position: "absolute", top: 22, left: 0, fontSize: 11, color: T.ink2 }}>{km} km {mile}</span>}
              </div>
              <span style={{ flex: 1, lineHeight: "26px", textAlign: "right", whiteSpace: "nowrap", color: strong || done ? T.ink : T.ink3, fontWeight: strong ? 600 : 400 }}>{km} km · {done ? hm(Math.round(km * 6)) : dur(km)}</span>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 24 }}>
        <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
        <CoachSays>2 h 30 caps your longest run near 25 km. That is enough to finish on Apr 11, not to race it.</CoachSays>
      </div>
      <WeekRows />
    </Page>
  );
}

const WAY = [
  { day: 56, km: 16, name: "16 km · 1 h 35", when: "Jan 24 – Feb 7", at: 204 },
  { day: 84, km: 21.1, name: "21.1 km · 2 h 05", when: "late Feb", at: 138 },
  { day: 105, km: 25, name: "25 km · 2 h 30", when: "Mar 7 – 21", at: 88 },
];

function PlanClimb() {
  const x = (day: number) => 10 + (day / 127) * 370; // days from Sat Dec 5; 127 = Apr 11
  const y = (km: number) => 380 - km * 8;
  const ridge = [...LONG.map((km, i) => [x(i * 7), y(km)]), [x(127), y(42.2)]];
  const d = (pts: number[][]) => `M${pts.map((p) => p.join(",")).join("L")}`;
  const walked = ridge.slice(0, 2);
  return (
    <Page p={P} tab="Plan">
      <PlanHead name="The climb" />
      <p style={prose}>Height is your longest run. The last 17 km only happen on race day.</p>
      <style>{`@keyframes vz-draw{from{transform:scaleX(0)}}.vz-draw{animation:vz-draw 700ms cubic-bezier(.23,1,.32,1) both}@media (prefers-reduced-motion:reduce){.vz-draw{animation:none}}`}</style>
      <svg width={390} height={402} style={{ display: "block", margin: "16px -24px 0", overflow: "visible" }} role="img" aria-label="Long run distance rising from 12 km to 25 km, then 42.2 km on Apr 11">
        <clipPath id="vz-clip"><rect className="vz-draw" x={0} y={0} width={390} height={402} /></clipPath>
        {[20, 30, 40].map((km) => (
          <g key={km}>
            <line x1={0} x2={390} y1={y(km)} y2={y(km)} stroke={T.ghost} strokeOpacity={0.4} />
            <text x={24} y={y(km) - 4} {...svgText(T.ink3)}>{km} km</text>
          </g>
        ))}
        <g clipPath="url(#vz-clip)">
          <path d={`${d(ridge)}L${x(127)},${y(0)}L${x(0)},${y(0)}Z`} fill={T.fill} />
          <path d={d(ridge.slice(1))} fill="none" stroke={T.ink3} strokeWidth={1.5} strokeDasharray="4 3" strokeLinejoin="round" />
          <path d={d(walked)} fill="none" stroke={T.ink} strokeWidth={2.5} strokeLinecap="round" />
        </g>
        <line x1={0} x2={390} y1={y(0)} y2={y(0)} stroke={T.ghost} />
        <line x1={0} x2={390} y1={y(25)} y2={y(25)} stroke={T.ink3} strokeDasharray="2 4" />
        <text x={24} y={y(25) - 5} {...svgText(T.ink2)} {...halo}>2 h 30 allowance ≈ 25 km</text>
        {WAY.map((w) => (
          <g key={w.km}>
            <line x1={x(w.day)} x2={x(w.day)} y1={w.at - 10} y2={y(w.km) - 6} stroke={T.ink3} />
            <circle cx={x(w.day)} cy={y(w.km)} r={4.5} fill={T.ground} stroke={T.ink} strokeWidth={1.5} />
            <text x={x(w.day) - 6} y={w.at} textAnchor="end" {...svgText(T.ink, 600)} {...halo}>{w.name}</text>
            <text x={x(w.day) - 6} y={w.at + 14} textAnchor="end" {...svgText(T.ink2)} {...halo}>{w.when}</text>
          </g>
        ))}
        <path d={`M${x(127)},${y(42.2)}v-22l-14,5l14,5`} fill={T.ink} stroke={T.ink} strokeWidth={1.5} strokeLinejoin="round" />
        <text x={x(127) - 22} y={y(42.2) - 12} textAnchor="end" {...svgText(T.ink, 600, 13)}>Apr 11 · 42.2 km</text>
        <line x1={x(14)} x2={x(14)} y1={y(13.2) - 24} y2={y(13.2) - 8} stroke={P.accent} />
        <text x={x(14) - 14} y={y(13.2) - 30} {...svgText(T.ink, 600)} {...halo}>You · 13.2 km today</text>
        <circle cx={x(14)} cy={y(13.2)} r={7} fill={P.accent} stroke={T.ground} strokeWidth={2} />
        {([[0, "Dec"], [27, "Jan"], [58, "Feb"], [86, "Mar"], [117, "Apr"]] as const).map(([day, t]) => <text key={t} x={x(day)} y={y(0) + 16} {...svgText(T.ink3)}>{t}</text>)}
      </svg>
      <WeekRows />
    </Page>
  );
}

// ── Kit ──────────────────────────────────────────────────────────────────────
function Sheet({ children }: { children: ReactNode }) {
  return <div style={{ background: T.ground, color: T.ink, fontFamily: font, margin: -16, padding: "4px 16px 24px", borderRadius: 19 }}>{children}</div>;
}

function KitFull() {
  return (
    <Sheet>
      <Section name="Week strip with minutes" aside="78 of 160 min" top={20}><LoadBars h={56} w={20} /></Section>
      <Section name="Pillar strip">
        <div style={{ marginTop: -20 }}><ProteinStrip /></div>
        <DayLetters />
      </Section>
      <Section name="12-week calendar"><Calendar ramp={CHALK} cell={18} /></Section>
      <Section name="Long run progression" aside="Saturdays"><Spark /></Section>
      <Section name="Milestone window"><RangeBar /></Section>
    </Sheet>
  );
}

function Row({ name, value, children }: { name: string; value: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 60 }}>
      <div style={{ width: 112 }}>
        <div style={{ fontSize: 13 }}>{name}</div>
        <div style={{ ...small, marginTop: 2 }}>{value}</div>
      </div>
      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>{children}</div>
    </div>
  );
}

function KitRows() {
  return (
    <Sheet>
      <Section name="Row size" aside="for feed, coach and widgets" top={20}>
        <Row name="This week" value="78 of 160 min">
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 32 }}>
            {PLAN_MIN.map((m, i) => (
              <div key={i} style={{ width: 16, height: m ? (m / 80) * 32 : 2, borderRadius: m ? 3 : 1, boxSizing: "border-box", background: DONE_MIN[i] ? T.ink : m ? "transparent" : T.ghost, border: m && !DONE_MIN[i] ? `1.5px solid ${i === TODAY ? P.accent : T.ghost}` : "none" }} />
            ))}
          </div>
        </Row>
        <Row name="Protein" value="112 g avg of 125"><div style={{ width: 188 }}><Cells values={PROTEIN} target={125} h={20} /></div></Row>
        <Row name="Sleep" value="6.9 h avg of 7.5"><div style={{ width: 188 }}><Cells values={SLEEP} target={7.5} h={20} /></div></Row>
        <Row name="12 weeks" value="11 plan days">
          <div style={{ display: "grid", gridTemplateRows: "repeat(7, 5px)", gridAutoFlow: "column", gridAutoColumns: 13, gap: 2 }}>
            {CAL.flatMap((week, wi) => week.map((m, di) => <div key={`${wi}-${di}`} style={{ borderRadius: 1, background: wi === 11 && di === TODAY ? P.accent : CHALK[step(m)] }} />))}
          </div>
        </Row>
        <Row name="Long run" value="13.2 → 25 km"><Spark w={188} h={40} labels={false} /></Row>
        <Row name="16 km" value="Jan 24 – Feb 7"><RangeBar w={188} labels={false} /></Row>
      </Section>
    </Sheet>
  );
}

// ── gallery entries ──────────────────────────────────────────────────────────
export const screens: MockScreen[] = [
  {
    id: "vizweek-today",
    title: "Today, visualized",
    why: "Keep today's long run one tap from Start while showing the week as something alive, with room for the feed below.",
    variants: [
      { name: "Load and pillars", note: "Daily minutes against ghost plan, then training, protein and sleep as seven cells on the same day columns; strict DESIGN.md, densest but the gaps jump out.", render: () => <TodayLoad /> },
      { name: "Training calendar", note: "Twelve weeks shaded by load with the streak as the lead number, so the ramp is visible at a glance; today's run shrinks to a headline, and it bends one rule: the clay ramp (reserved for the recovery map) shades training load.", render: () => <TodayCalendar /> },
      { name: "Readiness first", note: "Answers “am I ready?” with bed times, a recovery map and today's step against past Saturdays; strict DESIGN.md, but says little about protein or the week.", render: () => <TodayReady /> },
    ],
  },
  {
    id: "vizweek-plan",
    title: "Plan, the season to Apr 11",
    why: "Show where this week sits on the way to race day, including honestly how far the training gets you.",
    variants: [
      { name: "Periodization", note: "Weekly minutes as bars with the long run on the same axis and phases underneath; strict DESIGN.md and the most information, but the most to decode.", render: () => <PlanPeriod /> },
      { name: "Long-run ladder", note: "Every Saturday as a rung against the 2 h 30 line, each with distance and time; strict DESIGN.md and the most readable, but shows only the long run.", render: () => <PlanLadder /> },
      { name: "The climb", note: "Long-run distance as an elevation profile to a summit flag, which makes the 25 → 42.2 km gap impossible to miss; bends two rules: the chart is full-bleed (no 24px side padding) and draws in once.", render: () => <PlanClimb /> },
    ],
  },
  {
    id: "vizweek-kit",
    title: "Week and plan visuals, kit",
    why: "One strict set of small charts that Today, Plan, Coach and the feed can reuse so the same number always looks the same.",
    frame: "card",
    variants: [
      { name: "Section size", note: "Each visual with its labels, ready to be a section of a screen; readable on its own but tall.", render: () => <KitFull /> },
      { name: "Row size", note: "The same visuals as one row each for feed entries and coach notes; compact, but the label beside it has to carry the point.", render: () => <KitRows /> },
    ],
  },
];
