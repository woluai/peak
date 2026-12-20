// Activity feed mocks: Peak's own training story, one visual per activity. See src/mocks/README.md.
// History used: today Sat Dec 19 (13.2 km planned 09:00; shown as just finished in feed-home C and
// feed-detail), Thu 17 easy run, Tue 15 strength, Sat 12 long run 12 km, weeks 1 and 2.
// Invented values: every per-km split, heart rate, elevation and route shape; heart-rate zone times;
// per-set reps and goblet weights; the Dec 1 and Dec 8 dip and pull-up history; the Dec 5 11 km run;
// weekday easy-run distances; the Fri 18 mobility session; per-muscle session load; daily protein and
// sleep; coach lines. Route shapes would need GPS from a phone app or watch import (no map tiles).
import { useState, type CSSProperties, type ReactNode } from "react";
import { FRONT, BACK } from "../../data/bodyGeometry";
import type { MockScreen } from "../kit";
import { T, COBALT, font, nums, hero, unit, title, between, label11, Btn, Page, Dot, WeekStrip, Pillars } from "./direction";

const P = COBALT;
const CLAY = ["#282320", "#4e372a", "#774c33", "#a6653e", "#d77e49"];

// ── data ─────────────────────────────────────────────────────────────────────
const RUN19 = [372, 368, 365, 362, 360, 361, 366, 364, 362, 358, 361, 366, 365, 356]; // s/km; last is 0.2 km
const RUN12 = [368, 363, 360, 357, 358, 362, 361, 356, 355, 359, 363, 358];
const RUN17 = [374, 370, 366, 368, 369, 363, 361];
const HR19 = [131, 136, 139, 140, 141, 142, 143, 143, 144, 145, 145, 147, 148, 149];
const ELEV = [12, 14, 18, 21, 19, 15, 13, 12, 15, 19, 17, 14, 12, 12];
const EASY = [350, 380]; // 5:50 – 6:20
const pace = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

type Lift = { name: string; goal: number; now: number[]; last: number[] };
const LIFTS: Lift[] = [
  { name: "Strict pull-up", goal: 10, now: [7, 7, 6], last: [6, 6, 5] },
  { name: "Dip", goal: 15, now: [11, 10, 9], last: [10, 9, 8] },
];
const LOAD: Record<string, number> = { lats: 4, biceps: 3, triceps: 3, chest: 2, forearms: 2, delts: 1, abs: 1, quads: 2, glutes: 1 };

type Week = { mins: number[]; plan?: number[]; protein: number[]; sleep: number[] };
const WEEK1: Week = { mins: [0, 25, 0, 25, 0, 67, 0], protein: [92, 108, 95, 126, 99, 104, 83], sleep: [6.4, 7.5, 6.6, 7.1, 6.5, 6.3, 7.6] };
const WEEK2: Week = { mins: [0, 30, 0, 30, 0, 72, 0], protein: [98, 122, 101, 127, 96, 118, 101], sleep: [6.6, 7.5, 6.5, 7.6, 6.4, 6.9, 7.5] };
const WEEK3: Week = { mins: [0, 40, 0, 38, 0, 80, 0], protein: [104, 121, 98, 126, 110, 131], sleep: [6.5, 7.2, 6.4, 7.4, 6.8, 7.0] };

// ── chart pieces ─────────────────────────────────────────────────────────────
// Splits as a step line inside the easy-pace band. Faster is up.
function PaceChart({ splits, h = 96, area, w = 342 }: { splits: number[]; h?: number; area?: boolean; w?: number }) {
  const km = splits === RUN19 ? 13.2 : splits.length;
  const x = (k: number) => 30 + (Math.min(k, km) / km) * (w - 30);
  const y = (s: number) => 8 + ((s - 336) / (394 - 336)) * (h - 24);
  const line = splits.map((s, i) => `${i ? "L" : "M"}${x(i)} ${y(s)}H${x(i + 1)}`).join("");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", display: "block" }} role="img" aria-label={`Pace per km, all inside the easy band ${pace(EASY[0])} to ${pace(EASY[1])}`}>
      <rect x={30} y={y(EASY[0])} width={w - 30} height={y(EASY[1]) - y(EASY[0])} fill={T.fill} />
      {EASY.map((e) => (
        <g key={e}>
          <line x1={30} x2={w} y1={y(e)} y2={y(e)} stroke={T.ghost} strokeDasharray="3 3" />
          <text x={0} y={y(e) + 4} fontSize="11" fill={T.ink3} style={nums}>{pace(e)}</text>
        </g>
      ))}
      {area && <path d={`${line}V${h - 14}H${x(0)}Z`} fill="rgba(238,235,229,0.09)" />}
      <path d={line} fill="none" stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
      <text x={30} y={h - 2} fontSize="11" fill={T.ink3}>km 1</text>
      <text x={w} y={h - 2} fontSize="11" fill={T.ink3} textAnchor="end" style={nums}>{km}</text>
    </svg>
  );
}

// An abstract loop, no map. ponytail: one parametric shape for every run; real shapes come from GPS.
const LOOP = Array.from({ length: 181 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2 * 0.97;
  return [170 + (128 + 22 * Math.sin(3 * a) + 9 * Math.cos(5 * a)) * Math.cos(a), 100 + (68 + 13 * Math.cos(2 * a + 1) + 8 * Math.sin(5 * a)) * Math.sin(a)];
});
const LEN = LOOP.map((_, i) => LOOP.slice(1, i + 1).reduce((s, p, j) => s + Math.hypot(p[0] - LOOP[j][0], p[1] - LOOP[j][1]), 0));
const atKm = (k: number, total: number) => LOOP[LEN.findIndex((l) => l >= (k / total) * LEN[LEN.length - 1] - 0.001)];

function Route({ km, h = 120, marks, sel, draw }: { km: number; h?: number; marks?: boolean; sel?: number; draw?: boolean }) {
  const d = LOOP.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  const end = LOOP[LOOP.length - 1];
  return (
    <svg viewBox="0 0 340 200" style={{ width: "100%", height: h, display: "block" }} role="img" aria-label={`Route shape, ${km} km loop`}>
      {draw && <style>{`.fd-draw{stroke-dasharray:1;animation:fd-draw 900ms cubic-bezier(.23,1,.32,1) both}@keyframes fd-draw{from{stroke-dashoffset:1}}@media (prefers-reduced-motion:reduce){.fd-draw{animation:none}}`}</style>}
      <path className={draw ? "fd-draw" : undefined} pathLength={1} d={d} fill="none" stroke={T.ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {marks && Array.from({ length: Math.floor(km) }, (_, i) => {
        const [x, y] = atKm(i + 1, km);
        const label = (i + 1) % 3 === 0;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="2.5" fill={T.ground} stroke={T.ink2} />
            {label && <text x={x + (x < 170 ? 9 : -9)} y={y + (y < 100 ? 14 : -7)} fontSize="11" fill={T.ink3} textAnchor={x < 170 ? "start" : "end"}>{i + 1}</text>}
          </g>
        );
      })}
      <circle cx={LOOP[0][0]} cy={LOOP[0][1]} r="5" fill={T.ink} />
      <circle cx={end[0]} cy={end[1]} r="5" fill={T.ground} stroke={T.ink} strokeWidth="2" />
      {sel != null && <circle cx={atKm(sel, km)[0]} cy={atKm(sel, km)[1]} r="7" fill={P.accent} stroke={T.ground} strokeWidth="2" />}
    </svg>
  );
}

// One bar per set, both lifts against their muscle-up gate; last session as a ghost behind.
function SetLadder({ h = 88 }: { h?: number }) {
  return (
    <div style={{ display: "flex", gap: 24 }}>
      {LIFTS.map((l) => (
        <div key={l.name} style={{ flex: 1 }}>
          <div style={{ ...label11, ...nums, textAlign: "right", paddingBottom: 3, borderBottom: `1px dashed ${T.ghost}` }}>gate {l.goal}</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: h }}>
            {l.now.map((r, i) => (
              <div key={i} style={{ flex: 1, height: "100%", display: "flex", alignItems: "flex-end", gap: 2 }}>
                <div style={{ width: 9, height: `${(l.last[i] / l.goal) * 100}%`, borderRadius: 3, border: `1.5px solid ${T.ink3}`, boxSizing: "border-box" }} />
                <div style={{ ...nums, flex: 1, height: `${(r / l.goal) * 100}%`, borderRadius: 3, background: T.ink, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 4, boxSizing: "border-box", fontSize: 12, fontWeight: 600, color: T.ground }}>{r}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: T.ink2, marginTop: 6 }}>{l.name}</div>
        </div>
      ))}
    </div>
  );
}

function BodyLoad({ w, load = LOAD }: { w: number; load?: Record<string, number> }) {
  return (
    <div style={{ display: "flex", gap: w / 6, justifyContent: "center" }}>
      {[FRONT, BACK].map((g, i) => (
        <svg key={i} viewBox={g.viewBox} style={{ width: w, display: "block" }} role="img" aria-label={`${i ? "Back" : "Front"} muscles by session load`}>
          <path d={g.silhouette} fill={T.overlay} />
          {Object.entries(g.muscles).map(([id, d]) => <path key={id} d={d} fill={CLAY[load[id] ?? 0]} stroke={T.ground} strokeWidth={3} />)}
        </svg>
      ))}
    </div>
  );
}

function ClayKey() {
  return (
    <div style={{ ...label11, display: "flex", alignItems: "center", gap: 6 }}>
      light
      {CLAY.slice(1).map((c) => <span key={c} style={{ width: 14, height: 6, borderRadius: 2, background: c }} />)}
      heavy
    </div>
  );
}

// First-set dips per session, climbing toward the gate.
function DipsTrack({ h = 92 }: { h?: number }) {
  const pts: [string, number][] = [["Dec 1", 9], ["Dec 8", 10], ["Dec 15", 11]];
  const x = (i: number) => 16 + i * 150;
  const y = (v: number) => 14 + ((15 - v) / 7) * (h - 32);
  return (
    <svg viewBox={`0 0 342 ${h}`} style={{ width: "100%", display: "block" }} role="img" aria-label="Dips best set: 9, 10, 11. Gate is 15.">
      <line x1={0} x2={342} y1={y(15)} y2={y(15)} stroke={T.ghost} strokeDasharray="3 3" />
      <text x={342} y={y(15) - 4} fontSize="11" fill={T.ink3} textAnchor="end">15 opens the dip gate</text>
      <path d={pts.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p[1])}`).join("")} fill="none" stroke={T.ink} strokeWidth="2" />
      {pts.map(([d, v], i) => (
        <g key={d}>
          <circle cx={x(i)} cy={y(v)} r={i === 2 ? 5 : 4} fill={i === 2 ? P.accent : T.ink} stroke={T.ground} strokeWidth="2" />
          <text x={x(i)} y={y(v) - 10} fontSize="12" fill={i === 2 ? T.ink : T.ink2} textAnchor="middle" style={nums}>{v}</text>
          <text x={x(i)} y={h - 2} fontSize="11" fill={T.ink3} textAnchor="middle">{d}</text>
        </g>
      ))}
    </svg>
  );
}

// Seven days: minutes trained, then whether protein and sleep hit their aim (filled) or missed (hollow).
function WeekViz({ week, h = 48, pillars = true, today }: { week: Week; h?: number; pillars?: boolean; today?: number }) {
  const cols: CSSProperties = { display: "grid", gridTemplateColumns: "76px repeat(7, 1fr)", alignItems: "center" };
  const hit = (v: number | undefined, aim: number) =>
    v == null ? <span /> : <span style={{ justifySelf: "center", width: 8, height: 8, borderRadius: 4, boxSizing: "border-box", background: v >= aim ? T.ink : "transparent", border: v >= aim ? "none" : `1.5px solid ${T.ghost}` }} />;
  return (
    <div>
      <div style={cols}>
        <span style={{ ...label11, alignSelf: "end" }}>Minutes</span>
        {week.mins.map((m, i) => (
          <div key={i} style={{ height: h + 14, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 3 }}>
            {m > 0 && <span style={{ ...label11, ...nums }}>{m}</span>}
            <div style={{ width: 18, height: m ? (m / 80) * h : 2, borderRadius: m ? 3 : 1, background: m ? T.ink : T.ghost }} />
          </div>
        ))}
      </div>
      <div style={{ ...cols, marginTop: 5 }}>
        <span />
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} style={{ ...label11, textAlign: "center", color: i === today ? T.ink : T.ink3, fontWeight: i === today ? 600 : 400 }}>{d}</span>)}
      </div>
      {pillars && ([["Protein 125 g", week.protein, 125], ["Sleep 7.5 h", week.sleep, 7.5]] as const).map(([k, vals, aim]) => (
        <div key={k} style={{ ...cols, height: 20 }}>
          <span style={{ ...label11, ...nums }}>{k}</span>
          {week.mins.map((_, i) => <span key={i} style={{ display: "contents" }}>{hit(vals[i], aim)}</span>)}
        </div>
      ))}
    </div>
  );
}

// 16 km milestone: what was already there in chalk, what this run added in cobalt.
function Milestone() {
  const pc = (km: number) => `${(km / 16) * 100}%`;
  return (
    <div>
      <div style={{ position: "relative", height: 16 }}>
        <div style={{ position: "absolute", top: 7, left: 0, right: 0, height: 2, background: T.ghost }} />
        <div style={{ position: "absolute", top: 5, left: 0, width: pc(12), height: 6, borderRadius: 3, background: T.ink }} />
        <div style={{ position: "absolute", top: 5, left: `calc(${pc(12)} + 2px)`, width: `calc(${pc(1.2)} - 2px)`, height: 6, borderRadius: 3, background: P.accent }} />
        <div style={{ position: "absolute", top: 2, right: 0, width: 12, height: 12, borderRadius: 6, boxSizing: "border-box", border: `2px solid ${P.accent}`, background: T.ground }} />
      </div>
      <div style={{ ...nums, position: "relative", height: 16, fontSize: 11, color: T.ink3, marginTop: 4 }}>
        <span style={{ position: "absolute", right: `calc(100% - ${pc(12)})` }}>12</span>
        <span style={{ position: "absolute", left: pc(12.4), color: T.ink }}>13.2</span>
        <span style={{ position: "absolute", right: 0 }}>16 km</span>
      </div>
    </div>
  );
}

// ── text pieces ──────────────────────────────────────────────────────────────
function Coach({ children }: { children: ReactNode }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ ...label11, marginBottom: 3 }}>Coach</div>
      <div style={{ fontSize: 15, lineHeight: "22px", color: T.ink, maxWidth: "38ch" }}>{children}</div>
    </div>
  );
}

function Stats({ items, size = 24 }: { items: [string, string, string?][]; size?: number }) {
  return (
    <div style={{ display: "flex", gap: 28 }}>
      {items.map(([k, v, u]) => (
        <div key={k}>
          <div style={label11}>{k}</div>
          <div style={{ ...nums, fontSize: size, lineHeight: "30px", fontWeight: 650, whiteSpace: "nowrap" }}>{v}{u && <span style={{ fontSize: 12, fontWeight: 500, color: T.ink2 }}>{"\u00a0"}{u}</span>}</div>
        </div>
      ))}
    </div>
  );
}

const Head = ({ name, meta, aside }: { name: ReactNode; meta: string; aside?: ReactNode }) => (
  <div style={{ marginBottom: 12 }}>
    <div style={between}>
      <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
      {aside}
    </div>
    <div style={{ ...nums, fontSize: 12, color: T.ink3, marginTop: 2 }}>{meta}</div>
  </div>
);
const Star = () => <span style={{ color: P.accent }}>★</span>;
const Gap = ({ h }: { h: number }) => <div style={{ height: h }} />;

// ── feed entries, classic ────────────────────────────────────────────────────
const LongRunA = ({ visual = "pace" }: { visual?: "pace" | "route" }) => (
  <div>
    <Head name="Long run" meta="Sat Dec 12 · 09:00 · park" />
    <Stats items={[["Distance", "12.0", "km"], ["Time", "1 h 12"], ["Pace", "6:00", "/km"]]} />
    <Gap h={12} />
    {visual === "pace" ? <PaceChart splits={RUN12} /> : <Route km={12} h={150} />}
    <Coach>Your longest run in 30 days. Next week can go to 13.2 km, about 1 h 20.</Coach>
  </div>
);
const EasyRunA = () => (
  <div>
    <Head name="Easy run" meta="Thu Dec 17 · 07:00 · home" />
    <Stats items={[["Distance", "6.2", "km"], ["Time", "38", "min"], ["Pace", "6:08", "/km"]]} />
    <Gap h={12} />
    <PaceChart splits={RUN17.slice(0, 6)} h={80} />
    <Coach>Heart rate stayed at 139. Easy stayed easy, which keeps Saturday fresh.</Coach>
  </div>
);
const StrengthA = () => (
  <div>
    <Head name="Muscle-up prep" meta="Tue Dec 15 · 07:00 · home" />
    <Stats items={[["Time", "40", "min"], ["Sets", "9"], ["Goblet squat", "14", "kg"]]} />
    <Gap h={14} />
    <SetLadder />
    <div style={{ ...label11, marginTop: 8 }}>Solid is this session, thin outline is Dec 8.</div>
    <Coach>Every set beat Dec 8 by one rep. Pull-ups need 3 more for the gate, dips 4.</Coach>
  </div>
);
const BestA = () => (
  <div>
    <Head name={<><Star /> Best dip set</>} meta="Tue Dec 15 · previous best 10" />
    <Stats items={[["Dips", "11"], ["Before", "10"], ["Gate", "15"]]} />
    <Gap h={6} />
    <DipsTrack />
  </div>
);
const RecapA = () => (
  <div>
    <Head name="Week 2" meta="Dec 7 – 13 · weekly recap" />
    <Stats items={[["Sessions", "3 of 3"], ["Time", "2 h 12"], ["Distance", "16.9", "km"]]} />
    <Gap h={10} />
    <WeekViz week={WEEK2} />
    <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 6 }}>Averages: protein 109 g, sleep 7.0 h. Plan-day streak 6.</div>
    <Coach>All three sessions done. Protein fell 16 g a day short, so that is this week's fix.</Coach>
  </div>
);

// ── feed entries, visual first (raised surfaces) ─────────────────────────────
const Slab = ({ children }: { children: ReactNode }) => <div style={{ background: T.raised, borderRadius: 14, padding: "16px 16px 18px", marginTop: 12, overflow: "hidden" }}>{children}</div>;
const Over = ({ value, u, side }: { value: string; u: string; side: string }) => (
  <div style={{ ...between, alignItems: "flex-end", marginBottom: 8 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}><span style={hero(64)}>{value}</span><span style={unit}>{u}</span></div>
    <div style={{ ...nums, fontSize: 12, lineHeight: "18px", color: T.ink2, textAlign: "right", whiteSpace: "pre-line" }}>{side}</div>
  </div>
);
const LongRunB = () => (
  <Slab>
    <Head name="Long run" meta="Sat Dec 12 · park" />
    <Over value="12.0" u="km" side={"1 h 12\n6:00 /km\nheart rate 143"} />
    <div style={{ margin: "0 -4px" }}><PaceChart splits={RUN12} h={150} area w={318} /></div>
    <Coach>All 12 km inside your easy band. Next week can go to 13.2 km, about 1 h 20.</Coach>
  </Slab>
);
const StrengthB = () => (
  <Slab>
    <Head name="Muscle-up prep" meta="Tue Dec 15 · home" aside={<ClayKey />} />
    <BodyLoad w={118} />
    <div style={{ height: 16 }} />
    <Stats size={20} items={[["Pull-ups", "7 · 7 · 6"], ["Dips", "11 · 10 · 9"], ["Time", "40", "min"]]} />
    <Coach>Lats and arms took the most. Legs only did light goblet squats.</Coach>
  </Slab>
);
const BestB = () => (
  <Slab>
    <Head name={<><Star /> Best dip set</>} meta="Tue Dec 15" />
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 20 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ ...hero(96), color: "transparent", WebkitTextStroke: `1.5px ${T.ink3}` }}>10</div>
        <div style={{ ...label11, marginTop: 6 }}>before</div>
      </div>
      <span style={{ fontSize: 20, color: T.ink3, paddingBottom: 52 }}>→</span>
      <div style={{ textAlign: "center" }}>
        <div style={hero(148)}>11</div>
        <div style={{ ...label11, color: T.ink, marginTop: 6 }}>dips, your best now</div>
      </div>
    </div>
    <div style={{ display: "flex", gap: 3, marginTop: 16 }}>
      {Array.from({ length: 15 }, (_, i) => <span key={i} style={{ flex: 1, height: 8, borderRadius: 2, boxSizing: "border-box", background: i === 10 ? P.accent : i < 10 ? T.ink : "transparent", border: i > 10 ? `1.5px solid ${T.ghost}` : "none" }} />)}
    </div>
    <div style={{ ...nums, ...between, ...label11, marginTop: 6 }}><span>11 of 15</span><span>4 to the dip gate</span></div>
  </Slab>
);
const RecapB = () => (
  <Slab>
    <Head name="Week 2" meta="Dec 7 – 13 · weekly recap" />
    <Over value="3" u="of 3 sessions" side={"2 h 12\n16.9 km\nstreak 6 days"} />
    <WeekViz week={WEEK2} h={88} />
    <Coach>All three sessions done. Protein averaged 109 g against 125, sleep 7.0 h against 7.5.</Coach>
  </Slab>
);

// ── feed entries, timeline rail ──────────────────────────────────────────────
function Rail({ date, name, stats, visual, coach }: { date: [string, string]; name: ReactNode; stats: string; visual?: ReactNode; coach?: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "34px 9px 1fr", columnGap: 10 }}>
      <div style={{ ...nums, textAlign: "right", lineHeight: "16px" }}>
        <div style={label11}>{date[0]}</div>
        <div style={{ fontSize: 15, fontWeight: 600 }}>{date[1]}</div>
      </div>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 4, width: 1, background: T.ghost }} />
        <div style={{ position: "absolute", top: 4, left: 0, width: 9, height: 9, borderRadius: 5, background: T.ink, boxShadow: `0 0 0 3px ${T.ground}` }} />
      </div>
      <div style={{ paddingBottom: 24, minWidth: 0 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600, lineHeight: "20px" }}>{name}</div>
            <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 2 }}>{stats}</div>
          </div>
          {visual && <div style={{ width: 112, flexShrink: 0 }}>{visual}</div>}
        </div>
        {coach && <div style={{ fontSize: 13, lineHeight: "19px", color: T.ink2, marginTop: 8 }}><span style={{ color: T.ink3 }}>Coach · </span>{coach}</div>}
      </div>
    </div>
  );
}
const Spark = ({ splits }: { splits: number[] }) => (
  <svg viewBox="0 0 112 36" style={{ width: 112, display: "block" }} aria-hidden>
    <rect y={6} width={112} height={24} fill={T.fill} />
    <path d={splits.map((s, i) => `${i ? "L" : "M"}${(i * 112) / splits.length} ${6 + ((s - 350) / 30) * 24}H${((i + 1) * 112) / splits.length}`).join("")} fill="none" stroke={T.ink} strokeWidth="1.5" />
  </svg>
);
const MiniBars = ({ values, goal, h = 36 }: { values: number[]; goal: number; h?: number }) => (
  <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end", gap: 3, height: h }}>
    {values.map((v, i) => <span key={i} style={{ width: 8, height: v ? (v / goal) * h : 2, borderRadius: 2, background: v ? T.ink : T.ghost }} />)}
  </div>
);
const RailRun12 = () => <Rail date={["Sat", "12"]} name="Long run 12.0 km" stats="1 h 12 · 6:00 /km · longest in 30 days" visual={<Spark splits={RUN12} />} coach="Next week can go to 13.2 km, about 1 h 20." />;
const RailStrength = () => <Rail date={["Tue", "15"]} name="Muscle-up prep" stats="40 min · pull 7 7 6 · dips 11 10 9" visual={<div style={{ display: "flex", justifyContent: "flex-end" }}><BodyLoad w={22} /></div>} coach="Every set one rep up on Dec 8." />;
const RailBest = () => <Rail date={["Tue", "15"]} name={<><Star /> Best dip set: 11</>} stats="was 10 · gate is 15" visual={<MiniBars values={[9, 10, 11]} goal={15} />} />;
const RailRecap = () => <Rail date={["Sun", "13"]} name="Week 2: 3 of 3 sessions" stats="2 h 12 · 16.9 km · 109 g · 7.0 h" visual={<MiniBars values={WEEK2.mins} goal={80} />} coach="Protein is this week's fix: 109 g against 125." />;

const Strip = ({ children, pad = 24 }: { children: ReactNode; pad?: number }) => (
  <div style={{ margin: -16, padding: `24px ${pad}px 28px`, borderRadius: 19, background: T.ground, color: T.ink, fontFamily: font }}>{children}</div>
);
const Stack = ({ children, gap = 44 }: { children: ReactNode; gap?: number }) => <div style={{ display: "flex", flexDirection: "column", gap }}>{children}</div>;

// ── feed home ────────────────────────────────────────────────────────────────
const DateLine = () => (
  <div style={{ ...between, fontSize: 13, color: T.ink2 }}>
    <span>Saturday, Dec 19</span>
    <span style={nums}>11 plan days</span>
  </div>
);
const Mobility = () => (
  <div style={between}>
    <div>
      <div style={{ fontSize: 15, fontWeight: 600 }}>Mobility · hips and ankles</div>
      <div style={{ ...nums, fontSize: 12, color: T.ink3, marginTop: 2 }}>Fri Dec 18 · extra, not in the plan</div>
    </div>
    <span style={{ ...nums, fontSize: 13, color: T.ink2 }}>10 min ✓</span>
  </div>
);

function HomeFeedFirst() {
  const [started, setStarted] = useState(false);
  return (
    <Page p={P} tab="Today">
      <div style={{ position: "sticky", top: 0, zIndex: 2, margin: "-54px -24px 0", padding: "54px 24px 16px", background: T.ground, boxShadow: `0 1px 0 ${T.hair}` }}>
        <DateLine />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginTop: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
              <span style={hero(48)}>13.2</span><span style={unit}>km long run</span>
            </div>
            <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 6 }}>{started ? "Running · 0:00:12" : "about 1 h 20 · 09:00 · park"}</div>
          </div>
          <Btn onClick={() => setStarted(!started)}>{started ? "Finish" : "Start"}</Btn>
        </div>
      </div>
      <div style={{ marginTop: 28 }}>
        <Stack>
          <Mobility />
          <EasyRunA />
          <StrengthA />
          <BestA />
          <RecapA />
          <LongRunA visual="route" />
        </Stack>
      </div>
    </Page>
  );
}

function HomeTodayThenFeed() {
  const [started, setStarted] = useState(false);
  return (
    <Page p={P} tab="Today">
      <DateLine />
      <h1 style={title}>Long run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}>
        <span style={{ fontSize: 15, color: T.ink2 }}>up to</span><span style={hero(64)}>13.2</span><span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20 · 09:00 · park</div>
      <div style={{ marginTop: 18 }}><Btn onClick={() => setStarted(!started)}>{started ? "Finish run" : "Start long run"}</Btn></div>
      <div style={{ ...between, marginTop: 36, marginBottom: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>This week</span>
        <span style={{ ...nums, fontSize: 12, color: T.ink3 }}>2 of 3 sessions</span>
      </div>
      <WeekStrip p={P} />
      <Pillars p={P} />
      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 36 }}>Activity</div>
      <div style={{ margin: "0 -12px" }}>
        <Slab>
          <Head name="Easy run" meta="Thu Dec 17 · 07:00" aside={<span style={{ ...nums, fontSize: 13, color: T.ink2 }}>38 min</span>} />
          <Route km={6.2} h={140} />
          <Stats items={[["Distance", "6.2", "km"], ["Pace", "6:08", "/km"], ["Heart rate", "139"]]} />
          <Coach>Easy stayed easy, which keeps Saturday fresh.</Coach>
        </Slab>
        <StrengthB />
        <BestB />
        <RecapB />
        <LongRunB />
      </div>
    </Page>
  );
}

type Filter = "All" | "Runs" | "Strength";
function WeekHead({ name, dates, week, totals, today }: { name: string; dates: string; week: Week; totals: [string, string, string?][]; today?: number }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ ...between, marginBottom: 10 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
        <span style={{ ...nums, fontSize: 12, color: T.ink3 }}>{dates}</span>
      </div>
      <Stats items={totals} />
      <Gap h={8} />
      <WeekViz week={week} h={40} pillars={false} today={today} />
    </div>
  );
}
function HomeWeeks() {
  const [f, setF] = useState<Filter>("All");
  const run = f !== "Strength", str = f !== "Runs";
  return (
    <Page p={P} tab="Today">
      <DateLine />
      <h1 style={title}>Your training</h1>
      <div style={{ display: "inline-flex", marginTop: 14, padding: 2, borderRadius: 6, background: T.fill }}>
        {(["All", "Runs", "Strength"] as const).map((v) => (
          <button key={v} className="dx-btn" onClick={() => setF(v)} aria-pressed={v === f} style={{ height: 28, padding: "0 16px", border: "none", borderRadius: 4, cursor: "default", font: `500 13px ${font}`, background: v === f ? T.overlay : "transparent", color: v === f ? T.ink : T.ink3 }}>{v}</button>
        ))}
      </div>

      <Gap h={28} />
      <WeekHead name="This week" dates="Dec 14 – 20" week={WEEK3} today={5} totals={[["Sessions", "3 of 3"], ["Time", "2 h 38"], ["Distance", "19.4", "km"]]} />
      <Stack gap={36}>
        {run && (
          <div>
            <Head name={<><Star /> Longest run: 13.2 km</>} meta="Today 09:00 · park · 1 h 20 · 6:04 /km" aside={<span style={{ ...label11 }}>just now</span>} />
            <Route km={13.2} h={170} marks />
            <Coach>Easy pace held at 6:04 /km with heart rate in zone 2 for 74 of 80 minutes. That's the aerobic base growing.</Coach>
          </div>
        )}
        {run && <EasyRunA />}
        {str && <StrengthA />}
      </Stack>

      <Gap h={56} />
      <WeekHead name="Week 2" dates="Dec 7 – 13" week={WEEK2} totals={[["Sessions", "3 of 3"], ["Time", "2 h 12"], ["Distance", "16.9", "km"]]} />
      <Stack gap={36}>
        {run && <LongRunA />}
        {str && <Dec8Row />}
      </Stack>

      <Gap h={56} />
      <WeekHead name="Week 1" dates="Nov 30 – Dec 6" week={WEEK1} totals={[["Sessions", "3 of 3"], ["Time", "1 h 57"], ["Distance", "15.1", "km"]]} />
      {run && (
        <div style={{ ...between, alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Long run</div>
            <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 2 }}>Sat Dec 5 · 11.0 km · 1 h 07</div>
          </div>
          <div style={{ width: 96 }}><Route km={11} h={56} /></div>
        </div>
      )}
    </Page>
  );
}
const Dec8Row = () => (
  <div style={{ ...between, alignItems: "center" }}>
    <div>
      <div style={{ fontSize: 15, fontWeight: 600 }}>Muscle-up prep</div>
      <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 2 }}>Tue Dec 8 · 30 min · pull 6 6 5 · dips 10 9 8</div>
    </div>
    <BodyLoad w={30} />
  </div>
);

// ── activity detail ──────────────────────────────────────────────────────────
const Back = () => (
  <div style={{ ...between, fontSize: 13, color: T.ink2 }}>
    <span><span style={{ fontSize: 17, marginRight: 6 }}>‹</span>Today</span>
    <span style={nums}>Sat Dec 19 · 09:00 · park</span>
  </div>
);
const Part = ({ name, aside, children }: { name: string; aside?: ReactNode; children: ReactNode }) => (
  <div style={{ marginTop: 36 }}>
    <div style={{ ...between, marginBottom: 12 }}>
      <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
      {aside && <span style={{ ...nums, fontSize: 12, color: T.ink3 }}>{aside}</span>}
    </div>
    {children}
  </div>
);
const NOTE = "Easy pace held at 6:04 /km with heart rate in zone 2 for 74 of 80 minutes. That's the aerobic base growing.";
const MilestonePart = () => (
  <Part name="16 km milestone" aside="expected Jan 24 – Feb 7">
    <Milestone />
    <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>12 → 13.2 of 16 km. Next Saturday can go to about 14.5.</div>
  </Part>
);

function Zones({ colors }: { colors: string[] }) {
  const z = [["Zone 1", 4], ["Zone 2", 74], ["Zone 3", 2]] as const;
  return (
    <Part name="Heart rate zones" aside="average 142">
      <div style={{ display: "flex", gap: 2, height: 12 }}>
        {z.map(([k, m], i) => <div key={k} style={{ flex: m, borderRadius: 3, background: colors[i] }} />)}
      </div>
      <div style={{ ...nums, display: "flex", gap: 20, marginTop: 8, fontSize: 12, color: T.ink2 }}>
        {z.map(([k, m], i) => <span key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}><Dot color={colors[i]} />{k} · {m} min</span>)}
      </div>
    </Part>
  );
}

// Each split is a dot placed on a shared pace scale; the shaded stretch is the easy band.
function Splits() {
  const at = (s: number) => `${((386 - s) / (386 - 344)) * 100}%`;
  const cols: CSSProperties = { ...nums, display: "grid", gridTemplateColumns: "28px 40px 1fr 28px", gap: 12, alignItems: "center" };
  return (
    <Part name="Splits" aside="dot right of another is faster">
      <div style={{ ...cols, ...label11, paddingBottom: 4 }}><span>Km</span><span>Pace</span><span>Easy 6:20 – 5:50</span><span>HR</span></div>
      {RUN19.map((s, i) => (
        <div key={i} style={{ ...cols, height: 26, fontSize: 13, color: T.ink2 }}>
          <span style={{ color: T.ink3 }}>{i === 13 ? "0.2" : i + 1}</span>
          <span style={{ color: T.ink }}>{pace(s)}</span>
          <span style={{ position: "relative", height: 10 }}>
            <span style={{ position: "absolute", left: at(380), right: `calc(100% - ${at(350)})`, top: -8, bottom: -8, background: T.fill }} />
            <span style={{ position: "absolute", left: `calc(${at(s)} - 4px)`, top: 1, width: 8, height: 8, borderRadius: 4, background: T.ink }} />
          </span>
          <span>{HR19[i]}</span>
        </div>
      ))}
    </Part>
  );
}

function Elevation() {
  const pts = ELEV.map((e, i) => `${(i / 13) * 342} ${54 - (e - 8) * 3.4}`).join("L");
  return (
    <Part name="Elevation" aside="low 12 m · high 21 m">
      <svg viewBox="0 0 342 56" style={{ width: "100%", display: "block" }} role="img" aria-label="Elevation, 12 to 21 metres">
        <path d={`M0 56L${pts}L342 56Z`} fill={T.fill} />
        <path d={`M${pts}`} fill="none" stroke={T.ink2} strokeWidth="1.5" />
      </svg>
    </Part>
  );
}

const DetailClassic = () => (
  <Page p={P}>
    <Back />
    <h1 style={title}>Long run</h1>
    <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}><span style={hero(64)}>13.2</span><span style={unit}>km</span></div>
    <div style={{ marginTop: 16 }}><Stats items={[["Time", "1 h 20"], ["Pace", "6:04", "/km"], ["Heart rate", "142"]]} /></div>
    <Gap h={20} />
    <Route km={13.2} h={200} marks />
    <Coach>{NOTE}</Coach>
    <MilestonePart />
    <Splits />
    <Zones colors={[T.ghost, T.ink, T.ink3]} />
    <Elevation />
  </Page>
);

// One km axis, three stacked measures. Move over the charts (or use arrow keys) to read a km.
function DetailScrub() {
  const [sel, setSel] = useState<number | null>(null);
  const x = (i: number) => (Math.min(i, 13.2) / 13.2) * 342;
  const step = (vals: number[], y: (v: number) => number) => vals.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}H${x(i + 1)}`).join("");
  const tracks = [
    { name: "Pace", note: "easy 5:50 – 6:20, faster is up", vals: RUN19, y: (v: number) => 8 + ((v - 346) / 40) * 54, band: EASY },
    { name: "Heart rate", note: "zone 2 is 133 – 150", vals: HR19, y: (v: number) => 62 - ((v - 126) / 28) * 54, band: [133, 150] },
    { name: "Elevation", note: "12 – 21 m", vals: ELEV, y: (v: number) => 62 - ((v - 8) / 16) * 54 },
  ];
  const read = (i: number) => (i === 0 ? pace(RUN19[sel!]) : i === 1 ? String(HR19[sel!]) : `${ELEV[sel!]} m`);
  return (
    <Page p={P}>
      <Back />
      <h1 style={title}>Long run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}>
        <span style={hero(64)}>{sel == null ? "13.2" : pace(RUN19[sel])}</span>
        <span style={unit}>{sel == null ? "km" : "/km"}</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>
        {sel == null ? "1 h 20 · 6:04 /km · heart rate 142" : `km ${sel === 13 ? "13.2" : sel + 1} · heart rate ${HR19[sel]} · ${ELEV[sel]} m`}
      </div>
      <Gap h={8} />
      <Route km={13.2} h={130} sel={sel == null ? undefined : Math.min(sel + 0.5, 13.1)} />
      <div
        tabIndex={0}
        aria-label="Run charts, arrow keys step by km"
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setSel(Math.min(13, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 13.2)))); }}
        onPointerLeave={() => setSel(null)}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) setSel(Math.min(13, Math.max(0, (sel ?? -d) + d))); }}
        style={{ position: "relative", touchAction: "pan-y", marginTop: 20 }}
      >
        {tracks.map((t, n) => (
          <div key={t.name} style={{ marginTop: n ? 16 : 0 }}>
            <div style={{ ...between, marginBottom: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{t.name}</span>
              <span style={{ ...label11, ...nums, color: sel == null ? T.ink3 : T.ink }}>{sel == null ? t.note : read(n)}</span>
            </div>
            <svg viewBox="0 0 342 70" style={{ width: "100%", display: "block" }} aria-hidden>
              {t.band && <rect x={0} width={342} y={Math.min(t.y(t.band[0]), t.y(t.band[1]))} height={Math.abs(t.y(t.band[1]) - t.y(t.band[0]))} fill={T.fill} />}
              <path d={step(t.vals, t.y)} fill="none" stroke={T.ink} strokeWidth="2" />
              {sel != null && <line x1={(x(sel) + x(sel + 1)) / 2} x2={(x(sel) + x(sel + 1)) / 2} y1={0} y2={70} stroke={T.ink2} strokeWidth="1" />}
            </svg>
          </div>
        ))}
        <div style={{ ...label11, ...nums, ...between }}><span>km 0</span><span>6.6</span><span>13.2</span></div>
      </div>
      <Coach>{NOTE}</Coach>
      <MilestonePart />
      <Zones colors={[CLAY[2], CLAY[3], CLAY[4]]} />
    </Page>
  );
}

function DetailStory() {
  return (
    <Page p={P}>
      <Back />
      <h1 style={title}><Star /> Your longest run yet</h1>
      <div style={{ margin: "8px -24px 0" }}><Route km={13.2} h={290} marks draw /></div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span style={hero(112)}>13.2</span><span style={unit}>km</span></div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 10 }}>1 h 20 · 6:04 /km · heart rate 142 · 1.2 km past last Saturday</div>
      <Coach>{NOTE}</Coach>
      <MilestonePart />
      <Part name="Three Saturdays" aside="km">
        {([["Dec 5", 11, "1 h 07"], ["Dec 12", 12, "1 h 12"], ["Dec 19", 13.2, "1 h 20"]] as const).map(([d, km, t], i) => (
          <div key={d} style={{ ...nums, display: "flex", alignItems: "center", gap: 10, height: 28, fontSize: 13 }}>
            <span style={{ width: 48, color: T.ink3 }}>{d}</span>
            <div style={{ flex: 1 }}><div style={{ width: `${(km / 13.2) * 100}%`, height: 10, borderRadius: 3, background: i === 2 ? P.accent : T.ink }} /></div>
            <span style={{ width: 96, textAlign: "right", color: T.ink2 }}>{km} · {t}</span>
          </div>
        ))}
      </Part>
      <Part name="Where it loaded you" aside={<ClayKey />}>
        <BodyLoad w={104} load={{ calves: 4, quads: 3, hams: 3, glutes: 2, shins: 1, lowerback: 1 }} />
      </Part>
      <Part name="Pace" aside="every km inside easy"><PaceChart splits={RUN19} h={104} /></Part>
      <Zones colors={[CLAY[2], CLAY[3], CLAY[4]]} />
    </Page>
  );
}

// ── gallery ──────────────────────────────────────────────────────────────────
export const screens: MockScreen[] = [
  {
    id: "feed-home",
    title: "Feed: where it lives",
    why: "Opening the app shows what to do today and, right under it, that the training so far is adding up.",
    variants: [
      { name: "Today is the feed", note: "Strava-style home: today's run shrinks to a pinned header and the stream owns the screen; most alive, but the week and pillars only appear inside recaps. Follows DESIGN.md; route shape needs GPS.", render: () => <HomeFeedFirst /> },
      { name: "Today, then activity", note: "Keeps today's lead and week, then a visual-first feed; safest change, but the feed starts below the fold. Bends “no cards” (raised entries), “one Display numeral per screen” and the clay ramp's recovery-only use; route needs GPS.", render: () => <HomeTodayThenFeed /> },
      { name: "Week chapters", note: "Shown just after today's run: the feed is grouped into weeks with totals and filters, so progress reads week over week; no Start lead here, so it suits the after state. Bends the clay ramp's recovery-only use (small body maps); route needs GPS.", render: () => <HomeWeeks /> },
    ],
  },
  {
    id: "feed-entry",
    title: "Feed: the entry",
    why: "Each activity makes one specific point with its own picture, then the coach says what it means.",
    frame: "card",
    variants: [
      { name: "Classic", note: "Title, three stats, one full-width chart, coach line; predictable and scannable, about one and a half entries per screen. Follows DESIGN.md.", render: () => <Strip><Stack><LongRunA /><StrengthA /><BestA /><RecapA /></Stack></Strip> },
      { name: "Visual first", note: "The picture is the entry and numbers sit on it; the richest, but one entry per screen. Bends “no cards” (#191714 surfaces), “one Display numeral per screen” and uses the clay ramp for session load, not only recovery.", render: () => <Strip pad={12}><LongRunB /><StrengthB /><BestB /><RecapB /></Strip> },
      { name: "Timeline rail", note: "Date rail with small inline visuals; four to five entries per screen, but charts are glyphs you tap to read. Bends only the clay ramp's recovery-only use.", render: () => <Strip pad={16}><RailBest /><RailStrength /><RailRecap /><RailRun12 /></Strip> },
    ],
  },
  {
    id: "feed-detail",
    title: "Feed: long-run page",
    why: "Tapping a run shows how it went and how far it moved the marathon. Shown just after today's 13.2 km.",
    variants: [
      { name: "Full report", note: "Hero, route, coach, milestone, then splits, zones and elevation; everything in reading order, at the cost of a long scroll. Follows DESIGN.md; route needs GPS.", render: () => <DetailClassic /> },
      { name: "Scrub the run", note: "Pace, heart rate and elevation on one km axis; point at a km and the hero and route follow. Best for digging in, weakest at a glance. Clay shades for zones bend the recovery-only rule; route needs GPS.", render: () => <DetailScrub /> },
      { name: "What it moved", note: "Leads with the record, a full-bleed route and the milestone; feels like a moment, with the numbers further down. Bends page padding (full-bleed), the hero size (112px), motion (one route draw-in) and clay outside recovery; route needs GPS.", render: () => <DetailStory /> },
    ],
  },
];
