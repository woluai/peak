// Stats and grades: self-improvement as a game, physical ability only.
// Numbers and shared parts live in ../game. Session details follow the Alex persona in ../README.md.
import { useState, type CSSProperties, type ReactNode } from "react";
import type { MockScreen } from "../kit";
import { Figure3D, type Side } from "../../viz/fit/Figure3D";
import { COBALT, T, hero, unit, nums, title, prose, between, label11, font, Btn, Page, Section, SetRow, FIG_HEAT, FIG_UNTESTED_NAMES, FIG_LOOK } from "./direction";
import { Check, Delta, GRADES, GradeBar, Line, Mark, OVERALL, STATS, gradeOf, nextOf, pts, stat, stepOf, type Stat } from "../game";

const TABS = ["Today", "Plan", "Stats", "Coach"];
const p = COBALT;
const row: CSSProperties = { display: "flex", alignItems: "center", gap: 12 };
const bare: CSSProperties = { border: "none", background: "transparent", padding: 0, color: "inherit", font: "inherit", textAlign: "left", cursor: "default" };
const S = (s: Stat) => s.score as number;

const Seg = ({ options, on, set }: { options: string[]; on: string; set: (v: string) => void }) => (
  <div style={{ display: "inline-flex", padding: 2, borderRadius: 7, background: T.fill }}>
    {options.map((o) => (
      <button key={o} className="dx-btn" aria-pressed={o === on} onClick={() => set(o)} style={{ height: 28, padding: "0 12px", border: "none", borderRadius: 5, cursor: "default", font: `500 13px ${font}`, background: o === on ? T.overlay : "transparent", color: o === on ? T.ink : T.ink3 }}>{o}</button>
    ))}
  </div>
);
const Coach = ({ children, top = 32 }: { children: ReactNode; top?: number }) => (
  <div style={{ marginTop: top }}><div style={{ ...label11, marginBottom: 6 }}>Coach</div><Line>{children}</Line></div>
);

// ── 1. Your stats ────────────────────────────────────────────────────────────
function Report() {
  return (
    <Page p={p} tab="Stats" tabs={TABS}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 20 }}>
        <Mark g={gradeOf(OVERALL.score)} size={148} style={{ lineHeight: 0.78 }} />
        <div>
          <div style={{ fontSize: 13, color: T.ink2 }}>Overall</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 4 }}><span style={hero(40)}>{OVERALL.score}</span><span style={unit}>/ 100</span></div>
          <div style={{ ...label11, ...nums, marginTop: 6 }}>{OVERALL.was} four weeks ago</div>
        </div>
      </div>
      <div style={{ marginTop: 28 }}><GradeBar score={OVERALL.score} was={OVERALL.was} letters /></div>

      <Section name="Stats" aside="change in 4 weeks" top={36}>
        {STATS.map((s) => {
          const next = s.score == null ? null : nextOf(s.score);
          return (
            <div key={s.id} style={{ ...row, minHeight: 58 }}>
              <Mark g={s.score == null ? null : gradeOf(s.score)} size={30} style={{ width: 24 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...between, marginBottom: 7 }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{s.name}</span>
                  <span style={{ ...nums, ...label11 }}>{next ? `${pts(next.from - S(s))} to ${next.g}` : "not tested"}</span>
                </div>
                <GradeBar score={s.score} was={s.was} h={5} />
              </div>
              <div style={{ width: 34, textAlign: "right" }}>
                <div style={{ ...nums, fontSize: 15, fontWeight: 600, color: s.score == null ? T.ink3 : T.ink }}>{s.score ?? "–"}</div>
                {s.score != null && s.was != null && <Delta now={s.score} was={s.was} />}
              </div>
            </div>
          );
        })}
      </Section>
      <Coach>Stamina is two points from D. Run 5 km under 25:48 and it's yours.</Coach>
      <div style={{ marginTop: 16 }}><Btn>Take the Stamina test</Btn></div>
    </Page>
  );
}

function Columns() {
  const [sel, setSel] = useState("stamina");
  const s = stat(sel);
  const H = 300;
  const next = s.score == null ? null : nextOf(s.score);
  return (
    <Page p={p} tab="Stats" tabs={TABS}>
      <h1 style={title}>Grade {gradeOf(OVERALL.score)}, {pts(5)} from C</h1>

      <div style={{ position: "relative", height: H, marginTop: 34, marginLeft: 22 }}>
        {GRADES.map((x) => (
          <div key={x.g} style={{ position: "absolute", left: -22, right: 0, bottom: `${x.from}%` }}>
            <div style={{ position: "absolute", left: 22, right: 0, height: 1, background: T.ghost, opacity: x.from ? 0.55 : 1 }} />
            <span style={{ position: "absolute", left: 0, bottom: 5, fontSize: 13, fontWeight: 650, color: x.g === "S" ? p.accent : T.ink3 }}>{x.g}</span>
          </div>
        ))}
        <div style={{ position: "absolute", inset: 0, display: "flex", padding: "0 4px" }}>
          {STATS.map((x) => {
            const on = x.id === sel;
            return (
              <button key={x.id} className="dx-btn" aria-label={`${x.name}, ${x.score == null ? "not tested" : `grade ${gradeOf(x.score)}, ${x.score}`}`} aria-pressed={on} onClick={() => setSel(x.id)} style={{ ...bare, flex: 1, position: "relative", height: H }}>
                {x.was != null && <span style={{ position: "absolute", left: "50%", marginLeft: -13, width: 26, bottom: 0, height: `${x.was}%`, border: `1px solid ${T.ghost}`, borderBottom: "none", borderRadius: "3px 3px 0 0", boxSizing: "border-box" }} />}
                {x.score != null
                  ? <span style={{ position: "absolute", left: "50%", marginLeft: -9, width: 18, bottom: 0, height: `${x.score}%`, borderRadius: "2px 2px 0 0", background: p.ramp[Math.max(2, stepOf(x.score))], opacity: on ? 1 : 0.6 }} />
                  : <span style={{ position: "absolute", left: "50%", marginLeft: -9, width: 18, bottom: 0, height: 12, border: `1px dashed ${T.ghost}`, borderBottom: "none", borderRadius: 2, boxSizing: "border-box" }} />}
                {x.score != null && <span style={{ ...nums, position: "absolute", left: 0, right: 0, textAlign: "center", bottom: `calc(${Math.max(x.score, x.was ?? 0)}% + 6px)`, fontSize: 13, fontWeight: 600, color: on ? T.ink : T.ink2 }}>{x.score}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div style={{ display: "flex", padding: "8px 4px 0 26px" }}>
        {STATS.map((x) => <span key={x.id} style={{ flex: 1, textAlign: "center", fontSize: 11, color: x.id === sel ? T.ink : T.ink3, fontWeight: x.id === sel ? 600 : 400 }}>{x.name}</span>)}
      </div>
      <div style={{ ...label11, marginTop: 10, textAlign: "right" }}>Outlines are four weeks ago</div>

      <div style={{ display: "flex", gap: 18, marginTop: 28, minHeight: 128 }}>
        <Mark g={s.score == null ? null : gradeOf(s.score)} size={76} style={{ width: 52, lineHeight: 0.85 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{s.name}</div>
          <div style={{ fontSize: 13, color: T.ink2, marginTop: 2 }}>{s.means[0].toUpperCase() + s.means.slice(1)}.</div>
          {next && s.score != null
            ? <div style={{ ...nums, fontSize: 13, lineHeight: "20px", marginTop: 10 }}>{next.g} takes {s.takes[stepOf(s.score)]} ({s.test.toLowerCase()}). You're at {s.now}.</div>
            : <div style={{ fontSize: 13, lineHeight: "20px", marginTop: 10 }}>One test places it: {s.test.toLowerCase()}.</div>}
          <div style={{ marginTop: 14 }}><Btn quiet>{s.score == null ? "Take the first test" : `See all of ${s.name}`}</Btn></div>
        </div>
      </div>
    </Page>
  );
}

function StatusWindow() {
  const [side, setSide] = useState<Side>("front");
  return (
    <Page p={p} tab="Stats" tabs={TABS}>
      <div style={{ position: "relative", height: 318, marginTop: -8 }}>
        <Figure3D heat={FIG_HEAT} untested={FIG_UNTESTED_NAMES} selected={[]} side={side} onSide={setSide} look={FIG_LOOK} width={342} height={318} shiftX={-64} />
        <div style={{ position: "absolute", left: 0, top: 14, pointerEvents: "none" }}>
          <div style={{ fontSize: 13, color: T.ink2 }}>Alex</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginTop: 28 }}>
            <Mark g={gradeOf(OVERALL.score)} size={92} style={{ lineHeight: 0.8 }} />
            <div style={{ ...nums, fontSize: 13, color: T.ink2 }}>overall<br />{OVERALL.score} / 100</div>
          </div>
        </div>
      </div>

      <div style={{ background: T.raised, borderRadius: 10, padding: "18px 18px 8px", marginTop: 14 }}>
        <div style={{ ...between, marginBottom: 8 }}><span style={{ fontSize: 15, fontWeight: 600 }}>Status</span><span style={label11}>grade · score · 4 weeks</span></div>
        {STATS.map((s) => (
          <div key={s.id} style={{ ...row, ...nums, height: 36, fontSize: 15 }}>
            <span style={{ flex: 1 }}>{s.name}</span>
            {s.score == null
              ? <span style={{ fontSize: 13, color: T.ink3 }}>not tested</span>
              : <><Mark g={gradeOf(s.score)} size={22} style={{ width: 20 }} /><span style={{ width: 28, textAlign: "right", color: T.ink2 }}>{s.score}</span><span style={{ width: 36, textAlign: "right" }}><Delta now={s.score} was={s.was!} /></span></>}
          </div>
        ))}
      </div>

      <Section name="Log" top={28}>
        {[["Today", "Stamina is two points from D. A test is open."], ["Dec 15", "Endurance rose to 52. Eleven dips in one set."], ["Dec 12", "Power rose to 41. A 33 cm jump."]].map(([d, t]) => (
          <div key={d} style={{ display: "flex", gap: 14, fontSize: 13, lineHeight: "20px", marginBottom: 10 }}><span style={{ ...nums, width: 44, color: T.ink3, flexShrink: 0 }}>{d}</span><span>{t}</span></div>
        ))}
      </Section>
    </Page>
  );
}

// ── 2. One stat ──────────────────────────────────────────────────────────────
function Takes() {
  const [id, setId] = useState("stamina");
  const s = stat(id);
  const at = stepOf(S(s));
  const next = nextOf(S(s))!;
  return (
    <Page p={p}>
      <div style={{ fontSize: 13, color: T.ink2 }}>‹ Stats</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 18, marginTop: 22 }}>
        <Mark g={gradeOf(S(s))} size={104} style={{ lineHeight: 0.8 }} />
        <div>
          <h1 style={{ ...title, margin: 0 }}>{s.name}</h1>
          <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 2 }}>{S(s)} / 100, {pts(next.from - S(s))} to {next.g}</div>
        </div>
      </div>
      <div style={{ marginTop: 24 }}><Seg options={["Stamina", "Endurance", "Strength"]} on={s.name} set={(v) => setId(v.toLowerCase())} /></div>

      <Section name="What each grade takes" aside={s.test} top={30}>
        <div style={{ position: "relative" }}>
          {[...GRADES].reverse().map((x) => {
            const i = GRADES.indexOf(x);
            const done = i <= at;
            const isNext = i === at + 1;
            return (
              <div key={x.g} style={{ ...row, height: isNext ? 64 : 48, position: "relative" }}>
                {isNext && <div style={{ position: "absolute", left: -12, top: 12, bottom: 12, width: 2, borderRadius: 1, background: p.accent }} />}
                <Mark g={x.g} size={isNext ? 34 : 24} style={{ width: 30, ...(!done && !isNext && x.g !== "S" ? { color: T.ink3 } : null) }} />
                <div style={{ flex: 1 }}>
                  <div style={{ ...nums, fontSize: isNext ? 22 : 15, fontWeight: isNext ? 650 : 500, color: isNext ? T.ink : done ? T.ink2 : T.ink3 }}>{i === 0 ? "Where everyone starts" : s.takes[i - 1]}</div>
                  {isNext && <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 2 }}>you're at {s.id === "stamina" ? "about " : ""}{s.now}</div>}
                </div>
                <span style={{ fontSize: 13, color: done ? T.ink : T.ink3 }}>{done ? "✓" : ""}</span>
              </div>
            );
          })}
        </div>
        <p style={prose}>For a man of 31 at 178 cm. S is about 1 in 200 people like you.</p>
      </Section>
      {next.from - S(s) <= 3
        ? <div style={{ marginTop: 24, ...row }}><Btn>Take the {next.g} test</Btn><span style={{ fontSize: 13, color: T.ink3 }}>or keep training</span></div>
        : <Line style={{ marginTop: 24 }}>The {next.g} test opens at {next.from - 3}, when you're close enough to pass it safely.</Line>}
    </Page>
  );
}

const CLIMB = [6, 7, 9, 9, 11, 13, 16, 18];
function Climb() {
  const W = 342, H = 250, max = 45;
  const x = (i: number) => 24 + (i / 11) * (W - 30);
  const y = (v: number) => H - (v / max) * H;
  return (
    <Page p={p}>
      <div style={{ fontSize: 13, color: T.ink2 }}>‹ Stats</div>
      <h1 style={{ ...title, marginTop: 20 }}>Stamina</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 14 }}>
        <Mark g="E" size={64} /><span style={hero(64)}>18</span><span style={unit}>/ 100</span>
      </div>
      <svg width={W} height={H + 26} style={{ display: "block", marginTop: 28, overflow: "visible" }} role="img" aria-label="Stamina rose from 6 to 18 in eight weeks. At this pace it reaches D between December 26 and January 5.">
        {GRADES.filter((g) => g.from <= max).map((g) => (
          <g key={g.g}>
            <line x1={24} x2={W} y1={y(g.from)} y2={y(g.from)} stroke={g.g === "D" ? p.accent : T.ghost} strokeWidth={1} strokeDasharray={g.g === "D" ? "4 4" : undefined} opacity={g.g === "D" ? 0.9 : 0.6} />
            <text x={0} y={y(g.from) - 6} fill={g.g === "D" ? p.accent : T.ink3} fontSize={15} fontWeight={650}>{g.g}</text>
          </g>
        ))}
        <path d={`M${x(7)} ${y(18)}L${x(11)} ${y(26)}L${x(11)} ${y(21.3)}Z`} fill={p.accent} opacity={0.18} />
        <path d={CLIMB.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("")} fill="none" stroke={T.ink} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(7)} cy={y(18)} r={5} fill={p.accent} />
        {[[0, "Oct 24"], [7, "now"], [10, "Jan 9"]].map(([i, t]) => <text key={t} x={x(i as number)} y={H + 20} fill={t === "now" ? T.ink : T.ink3} fontSize={11} textAnchor="middle">{t}</text>)}
      </svg>
      <Line style={{ marginTop: 20 }}>At this pace you reach D between Dec 26 and Jan 5.</Line>

      <Section name="What raises it" aside="last 2 weeks" top={36}>
        {[["Long run, 12 km", "Dec 12", 3], ["Easy run, 5.1 km", "Dec 10", 2], ["Muscle-up prep", "Dec 15", 0]].map(([n, d, v]) => (
          <div key={n} style={{ ...between, height: 34, alignItems: "center", fontSize: 13 }}><span>{n}<span style={{ color: T.ink3 }}> · {d}</span></span><span style={{ ...nums, color: v ? T.ink : T.ink3 }}>{v ? `+${v}` : "no change"}</span></div>
        ))}
      </Section>
      <Section name="Next objective" top={28}>
        <div style={row}><Check on={false} /><span style={{ fontSize: 15 }}>5 km under 25:48</span></div>
        <div style={{ marginTop: 18 }}><Btn>Schedule the test</Btn></div>
      </Section>
    </Page>
  );
}

// ── 3. Today ─────────────────────────────────────────────────────────────────
type Obj = { t: string; why: string };
const RUN: Obj[] = [
  { t: "Run up to 13.2 km, about 1 h 20", why: "Stamina" },
  { t: "Keep it easy, 6:00 /km or slower", why: "Stamina" },
  { t: "Hips and ankles, 5 min", why: "Mobility" },
];

function Objectives() {
  const [done, setDone] = useState<number[]>([]);
  const all = done.length === RUN.length;
  return (
    <Page p={p} tab="Today" tabs={TABS}>
      <div style={{ fontSize: 13, color: T.ink2 }}>Saturday, Dec 19</div>
      <h1 style={title}>{all ? "Objectives met" : "Today's objectives"}</h1>
      <div style={{ marginTop: 18 }}>
        {RUN.map((o, i) => {
          const on = done.includes(i);
          return (
            <button key={o.t} className="dx-btn" role="checkbox" aria-checked={on} onClick={() => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))} style={{ ...bare, ...row, width: "100%", minHeight: 60 }}>
              <Check on={on} size={24} />
              <span style={{ flex: 1 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: i ? 500 : 600, color: on ? T.ink2 : T.ink }}>{o.t}</span>
                <span style={{ fontSize: 12, color: T.ink3 }}>{o.why}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 18, ...row }}><Btn>{all ? "See what moved" : "Start long run"}</Btn><span style={{ fontSize: 13, color: T.ink3 }}>{all ? "" : "Backup Sun 18:00"}</span></div>

      <Section name="This week" aside="2 of 3 sessions" top={40}>
        {[["Three planned sessions", 2, 3], ["Dips: 12 in one set", 11, 12]].map(([n, a, b]) => (
          <div key={n} style={{ marginBottom: 18 }}>
            <div style={{ ...between, fontSize: 13 }}><span>{n}</span><span style={{ ...nums, color: T.ink2 }}>{a} / {b}</span></div>
            <div style={{ height: 4, borderRadius: 2, background: "rgba(238,235,229,0.09)", marginTop: 8 }}><div style={{ height: 4, borderRadius: 2, width: `${((a as number) / (b as number)) * 100}%`, background: T.ink }} /></div>
          </div>
        ))}
      </Section>
      <Section name="Main goal" aside="16 weeks left" top={24}>
        <div style={{ fontSize: 15 }}>Finish a marathon, Apr 11</div>
        <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 4 }}>Next milestone: 16 km, about 1 h 35</div>
      </Section>
    </Page>
  );
}

function GoalChain() {
  const steps = [
    { k: "Main goal", t: "Finish a marathon", s: "Apr 11 · 16 weeks left" },
    { k: "Milestone", t: "Long run of 16 km", s: "Jan 24 – Feb 7 · you're at 12 km" },
    { k: "This week", t: "Three planned sessions", s: "2 done, 1 left" },
  ];
  return (
    <Page p={p} tab="Today" tabs={TABS}>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Saturday, Dec 19</span></div>
      <div style={{ position: "relative", marginTop: 28 }}>
        <div style={{ position: "absolute", left: 5, top: 8, height: 268, width: 2, background: T.ghost }} />
        {steps.map((x) => (
          <div key={x.k} style={{ position: "relative", paddingLeft: 30, height: 86 }}>
            <span style={{ position: "absolute", left: 0, top: 4, width: 12, height: 12, borderRadius: 6, background: T.ground, border: `2px solid ${T.ink3}`, boxSizing: "border-box" }} />
            <div style={label11}>{x.k}</div>
            <div style={{ fontSize: 15, fontWeight: 600, marginTop: 3 }}>{x.t}</div>
            <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 2 }}>{x.s}</div>
          </div>
        ))}
        <div style={{ position: "relative", paddingLeft: 30 }}>
          <span style={{ position: "absolute", left: -2, top: 2, width: 16, height: 16, borderRadius: 8, background: p.accent, border: `4px solid ${T.ground}`, boxSizing: "border-box" }} />
          <div style={{ ...label11, color: T.ink }}>Today</div>
          <h1 style={{ ...title, marginTop: 2 }}>Long run</h1>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}><span style={hero(72)}>13.2</span><span style={unit}>km</span></div>
          <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20, easy</div>
        </div>
      </div>
      <div style={{ marginTop: 24, paddingLeft: 30 }}><Btn>Start long run</Btn></div>
      <div style={{ ...row, gap: 0, marginTop: 40 }}>
        {[["18 → 19", "Stamina, expected"]].map(([a, b]) => (
          <div key={b} style={{ flex: 1 }}><div style={{ ...hero(28) }}>{a}</div><div style={{ ...label11, marginTop: 4 }}>{b}</div></div>
        ))}
      </div>
    </Page>
  );
}

function NextGrade() {
  return (
    <Page p={p} tab="Today" tabs={TABS}>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Saturday, Dec 19</span></div>
      <h1 style={title}>Two points from D</h1>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 26 }}>
        <Mark g="E" size={120} style={{ lineHeight: 0.8 }} /><span style={{ fontSize: 28, color: T.ink3 }}>→</span><Mark g="D" size={120} dim style={{ lineHeight: 0.8 }} />
      </div>
      <div style={{ marginTop: 28 }}><GradeBar score={18} was={9} h={8} letters /></div>
      <p style={{ ...prose, marginTop: 12 }}>Stamina, 18 of 100. Nine points up in four weeks.</p>

      <Section name="Today counts toward it" top={32}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span style={hero(44)}>13.2</span><span style={unit}>km, about 1 h 20</span></div>
        <div style={{ marginTop: 18, ...row }}><Btn>Start long run</Btn></div>
      </Section>
      <Section name="Your other stats" top={36}>
        <div style={{ display: "flex" }}>
          {STATS.filter((s) => s.id !== "stamina").map((s) => (
            <div key={s.id} style={{ flex: 1 }}><Mark g={s.score == null ? null : gradeOf(s.score)} size={30} /><div style={{ ...label11, marginTop: 4 }}>{s.name}</div></div>
          ))}
        </div>
      </Section>
    </Page>
  );
}

// ── 4. Live workout ──────────────────────────────────────────────────────────
const DIPS = [["BW × 11", "12", "8"], ["BW × 10", "10", "8.5"], ["BW × 9", "9", "9"]];
const PULL = [["BW × 7", "8", "8"], ["BW × 7", "7", "8.5"], ["BW × 6", "6", "9"]];
const barStyle: CSSProperties = { position: "sticky", bottom: 0, background: T.raised, boxShadow: "0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)", padding: "14px 24px 30px", display: "flex", alignItems: "center", gap: 20 };

const Block = ({ name, goal, met, children }: { name: string; goal: string; met: boolean; children: ReactNode }) => (
  <div style={{ marginTop: 32 }}>
    <div style={{ fontSize: 15, fontWeight: 600 }}>{name}</div>
    <div style={{ ...row, gap: 8, marginTop: 6, marginBottom: 10, fontSize: 13, color: met ? T.ink : T.ink2 }}><Check on={met} size={16} />{goal}</div>
    {children}
  </div>
);

function LoggerObjectives() {
  const [n, setN] = useState(0);
  const met = 1 + (n > 0 ? 1 : 0);
  return (
    <Page p={p} footer={
      <div style={barStyle}>
        <div><div style={label11}>Rest</div><div style={{ ...hero(36), marginTop: 4 }}>{n ? "1:30" : "0:48"}</div></div>
        <div style={{ flex: 1, minWidth: 0 }}><div style={label11}>Next</div><div style={{ fontSize: 13, marginTop: 4, whiteSpace: "nowrap" }}>{n < 3 ? `Dip, set ${n + 1}` : "Goblet squat"}</div></div>
        <Btn quiet>+30 s</Btn><Btn quiet>Skip</Btn>
      </div>
    }>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span style={nums}>{3 + n} of 9 sets</span><span style={nums}>18:32</span></div>
      <h1 style={title}>Muscle-up prep</h1>
      <div style={{ ...row, gap: 6, marginTop: 16 }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < met ? T.ink : "rgba(238,235,229,0.12)" }} />)}
      </div>
      <div style={{ ...label11, marginTop: 8 }}>{met} of 3 objectives met</div>

      <Block name="Strict pull-up" goal="8 in one set" met>
        <div style={{ ...label11, display: "grid", gridTemplateColumns: "24px 1fr 44px 52px 44px 28px", padding: "2px 0 4px" }}><span>Set</span><span>Previous</span><span>kg</span><span>Reps</span><span>RPE</span><span /></div>
        {PULL.map(([prev, r, e], i) => <SetRow key={i} p={p} n={i + 1} prev={prev} reps={r} rpe={e} pr={i === 0} state="done" />)}
      </Block>
      <Block name="Dip" goal="12 in one set" met={n > 0}>
        {DIPS.map(([prev, r, e], i) => <SetRow key={i} p={p} n={i + 1} prev={prev} reps={r} rpe={e} pr={i === 0} state={i < n ? "done" : i === n ? "current" : "later"} onTick={() => setN(n + 1)} />)}
        {n > 0 && <div style={{ fontSize: 13, color: T.ink2, marginTop: 10 }}><span style={{ color: p.accent }}>★</span> 12 dips, one past your best. Endurance +1.</div>}
      </Block>
      <Block name="Goblet squat" goal="3 × 10 at 16 kg" met={false}><div style={{ ...label11 }}>Last time 3 × 10 at 14 kg</div></Block>
    </Page>
  );
}

function OneSet() {
  const [reps, setReps] = useState(12);
  const [logged, setLogged] = useState(false);
  const step: CSSProperties = { width: 56, height: 56, borderRadius: 28, border: "none", background: T.fill, color: T.ink, fontSize: 24, cursor: "default" };
  return (
    <Page p={p}>
      <div style={{ ...row, gap: 4 }}>
        {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, marginRight: i % 3 === 2 && i < 8 ? 6 : 0, background: i < 3 || (i === 3 && logged) ? T.ink : i === 3 ? p.accent : "rgba(238,235,229,0.12)" }} />)}
      </div>
      <div style={{ ...between, marginTop: 12, fontSize: 13, color: T.ink2 }}><span>Muscle-up prep</span><span style={nums}>18:32</span></div>

      <div style={{ height: 520, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {logged ? (
          <>
            <div style={{ fontSize: 15, color: T.ink2 }}>Rest</div>
            <div style={{ ...hero(132), marginTop: 10 }}>1:24</div>
            <div style={{ marginTop: 26, fontSize: 15, lineHeight: "22px" }}>{reps >= 12 ? <><span style={{ color: p.accent }}>★</span> {reps} dips. That beats your best of 11.</> : `${reps} dips. Your best is still 11.`}</div>
            <div style={{ fontSize: 13, color: T.ink2, marginTop: 6 }}>Next: dip, set 2 of 3. Last time 10.</div>
          </>
        ) : (
          <>
            <h1 style={{ ...title, margin: 0 }}>Dip</h1>
            <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 4 }}>Set 1 of 3 · bodyweight · last time 11</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 36 }}>
              <button className="dx-btn" aria-label="One rep less" onClick={() => setReps(Math.max(0, reps - 1))} style={step}>−</button>
              <span style={hero(168)}>{reps}</span>
              <button className="dx-btn" aria-label="One rep more" onClick={() => setReps(reps + 1)} style={step}>+</button>
            </div>
            <div style={{ ...row, justifyContent: "center", gap: 8, marginTop: 28, fontSize: 15 }}><Check on={reps >= 12} size={18} />Objective: 12 or more</div>
          </>
        )}
      </div>
      <button className="dx-btn" onClick={() => setLogged(!logged)} style={{ width: "100%", height: 56, borderRadius: 8, border: "none", cursor: "default", background: logged ? T.fill : T.ink, color: logged ? T.ink : T.ground, font: `600 16px ${font}` }}>{logged ? "Skip rest" : "Log set"}</button>
      <div style={{ textAlign: "center", fontSize: 13, color: T.ink3, marginTop: 18 }}>All sets</div>
    </Page>
  );
}

// ── 5. After the workout ─────────────────────────────────────────────────────
function Moved() {
  const [v, setV] = useState("A stat went up");
  const up = v === "A stat went up";
  return (
    <Page p={p}>
      <Seg options={["A stat went up", "Nothing moved"]} on={v} set={setV} />
      <div style={{ fontSize: 13, color: T.ink2, marginTop: 28 }}>Muscle-up prep · 40 min</div>
      {up ? (
        <>
          <h1 style={title}>Endurance went up</h1>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 24 }}>
            <span style={{ ...hero(56), color: T.ink3 }}>52</span><span style={{ fontSize: 24, color: T.ink3 }}>→</span><span style={hero(112)}>53</span><span style={unit}>/ 100</span>
          </div>
          <div style={{ marginTop: 24 }}><GradeBar score={53} was={52} h={8} letters /></div>
          <p style={{ ...prose, marginTop: 12 }}>12 dips in one set, your most ever. B is two points away.</p>
        </>
      ) : (
        <>
          <h1 style={title}>Session done</h1>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 24 }}><span style={hero(112)}>2</span><span style={unit}>of 3 this week</span></div>
          <p style={{ ...prose, marginTop: 16 }}>Nothing moved today, and that's normal. Most sessions build toward a change rather than show one. Endurance is still three points from B.</p>
        </>
      )}

      <Section name="Objectives" aside={up ? "3 of 3" : "2 of 3"} top={34}>
        {([["8 strict pull-ups in one set", true], ["12 dips in one set", up], ["Goblet squat, 3 × 10 at 16 kg", true], ["Finished the session", true]] as [string, boolean][]).map(([t, on]) => (
          <div key={t} style={{ ...row, height: 36, fontSize: 13, color: on ? T.ink : T.ink2 }}><Check on={on} size={16} /><span style={{ flex: 1 }}>{t}</span>{!on && <span style={{ ...nums, color: T.ink3 }}>11, one short</span>}</div>
        ))}
      </Section>
      {up && <Section name="No change" top={32}><div style={{ fontSize: 13, color: T.ink2, lineHeight: "20px" }}>Strength stays at 46. Power, Stamina and Speed weren't trained.</div></Section>}
      <div style={{ marginTop: 28 }}><Btn>Done</Btn></div>
    </Page>
  );
}

function Notices() {
  const lines: [string, string?][] = [
    ["All three objectives met."],
    ["Endurance rose to 53.", "12 dips in one set, your most ever"],
    ["Strength held at 46.", "Goblet squats alone won't move it"],
    ["Two points to grade B.", "39 push-ups in one set takes it"],
  ];
  return (
    <Page p={p}>
      <div style={{ minHeight: 700, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <div style={{ fontSize: 13, color: T.ink2, marginBottom: 26 }}>Muscle-up prep · 40 min</div>
        {lines.map(([a, b], i) => (
          <div key={a} style={{ marginBottom: 26 }}>
            <div style={{ fontSize: 28, lineHeight: "32px", fontWeight: 650, letterSpacing: "-0.01em", color: i === 2 ? T.ink3 : T.ink }}>{a}</div>
            <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 6 }}>{b}</div>
          </div>
        ))}
        <div style={{ marginTop: 16 }}><Btn>Done</Btn></div>
      </div>
    </Page>
  );
}

// ── 6. Grade test ────────────────────────────────────────────────────────────
function TestFlow() {
  const [v, setV] = useState("Before");
  return (
    <Page p={p}>
      <Seg options={["Before", "Passed", "Missed"]} on={v} set={setV} />
      {v === "Before" ? (
        <>
          <div style={{ fontSize: 13, color: T.ink2, marginTop: 30 }}>Grade test</div>
          <h1 style={title}>Stamina D</h1>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 26 }}><span style={hero(96)}>25:48</span></div>
          <div style={{ fontSize: 15, color: T.ink2, marginTop: 8 }}>or faster, over 5 km</div>
          <Section name="Where you stand" top={36}>
            {[["Our estimate for you", "26:10"], ["To find", "22 seconds"], ["Pace to hold", "5:09 /km"]].map(([a, b]) => <div key={a} style={{ ...between, height: 34, alignItems: "center", fontSize: 13 }}><span style={{ color: T.ink2 }}>{a}</span><span style={{ ...nums, fontWeight: 600 }}>{b}</span></div>)}
          </Section>
          <Coach top={26}>It's close. Go on fresh legs, not the day after a long run. A miss costs nothing.</Coach>
          <div style={{ marginTop: 28, ...row }}><Btn>Start the test</Btn><Btn quiet>Plan it for Tuesday</Btn></div>
        </>
      ) : v === "Passed" ? (
        <>
          <div style={{ fontSize: 13, color: T.ink2, marginTop: 30 }}>Stamina test passed</div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 30 }}><Mark g="E" size={84} dim /><span style={{ fontSize: 28, color: T.ink3 }}>→</span><Mark g="D" size={200} style={{ lineHeight: 0.8 }} /></div>
          <div style={{ ...nums, fontSize: 22, fontWeight: 650, marginTop: 34 }}>25:31, 17 seconds to spare</div>
          <div style={{ marginTop: 26 }}><GradeBar score={22} was={18} h={8} letters /></div>
          <p style={{ ...prose, marginTop: 14 }}>Stamina is now 22. Overall goes from 35 to 36. C takes 22:15.</p>
          <div style={{ marginTop: 28, ...row }}><Btn>Done</Btn><Btn quiet>Share</Btn></div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 13, color: T.ink2, marginTop: 30 }}>Stamina test</div>
          <h1 style={title}>12 seconds short</h1>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 26 }}><span style={hero(96)}>26:00</span><span style={unit}>best yet</span></div>
          <div style={{ marginTop: 28 }}><GradeBar score={19} was={18} h={8} letters /></div>
          <p style={{ ...prose, marginTop: 14 }}>Still E, and one point up. Nothing is lost.</p>
          <Coach>Your last two kilometres slowed by 15 seconds each. One faster run a week fixes that. Try again from Jan 3.</Coach>
          <div style={{ marginTop: 28 }}><Btn>Add the faster run</Btn></div>
        </>
      )}
    </Page>
  );
}

const upCss = `@keyframes gm-up{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}@keyframes gm-in{from{opacity:0}to{opacity:1}}
.gm-l{animation:gm-up 420ms cubic-bezier(.23,1,.32,1) both}.gm-t{animation:gm-in 260ms ease-out 420ms both}.gm-u{animation:gm-in 260ms ease-out 600ms both}
@media (prefers-reduced-motion:reduce){.gm-l,.gm-t,.gm-u{animation:none}}`;
function GradeUp() {
  const [k, setK] = useState(0);
  return (
    <Page p={p}>
      <style>{upCss}</style>
      <button key={k} onClick={() => setK(k + 1)} aria-label="Play again" style={{ ...bare, display: "flex", flexDirection: "column", width: "100%", height: 730 }}>
        <span className="gm-t" style={{ fontSize: 15, color: T.ink2 }}>Stamina</span>
        <span className="gm-l" style={{ flex: 1, display: "flex", alignItems: "center", marginLeft: -10 }}><Mark g="D" size={470} style={{ lineHeight: 0.75 }} /></span>
        <span className="gm-t" style={{ fontSize: 28, lineHeight: "34px", fontWeight: 650 }}>Stamina is no longer an E.</span>
        <span className="gm-u" style={{ ...nums, fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 10 }}>5 km in 25:31. It took nine weeks and 22 runs.<br />C takes 22:15.</span>
        <span className="gm-u" style={{ marginTop: 26, fontSize: 13, color: T.ink3 }}>Tap to play again</span>
      </button>
    </Page>
  );
}

export const screens: MockScreen[] = [
  {
    id: "game-stats", title: "Your stats",
    why: "The home of the whole system: a grade for each physical ability and how far the next grade is. Grades say what your body can do.",
    variants: [
      { name: "Report card", note: "One big overall grade, then every stat with its bar and the points to the next grade. Clearest to read, and closest to a student report.", render: () => <Report /> },
      { name: "Grade lines", note: "All six stats against the E to S lines at once, with outlines of a month ago; tap one for its next target. Best for seeing weak spots, less personal.", render: () => <Columns /> },
      { name: "Status window", note: "Your figure beside a plain status list and a log of changes, like a character sheet. The most game-like, but the stats start lower down.", render: () => <StatusWindow /> },
    ],
  },
  {
    id: "game-stat", title: "One stat",
    why: "Turns a grade into a goal you can act on: exactly what the next one takes, in real numbers for someone of your build.",
    variants: [
      { name: "What each grade takes", note: "Every grade from E to S with its real target, and the next one marked. The clearest set of goals in the app. Switch the stat to compare.", render: () => <Takes /> },
      { name: "The climb", note: "Your line rising toward the next grade, with an honest date range and what moved it. Shows progress best, but only the next target.", render: () => <Climb /> },
    ],
  },
  {
    id: "game-today", title: "Today's objectives",
    why: "The day as a short list you can finish, where each item says which stat it trains. It comes from the plan, so it never asks for more than you should do.",
    variants: [
      { name: "Objectives", note: "Three things to tick off, then the week and the main goal. Closest to a daily quest. Tap the circles.", render: () => <Objectives /> },
      { name: "Goal chain", note: "Marathon, milestone, week and today on one line, so you see why today matters. Calm, but less to tick off.", render: () => <GoalChain /> },
      { name: "Next grade", note: "The closest grade leads and today's workout is how you get there. Strong pull, but it hides the week.", render: () => <NextGrade /> },
    ],
  },
  {
    id: "game-workout", title: "Live workout",
    why: "Each exercise has one objective to beat, and logging a set takes one tap. No boxes, one rest bar.",
    variants: [
      { name: "Table with objectives", note: "The set table from the design doc, with an objective per exercise and a three-part bar at the top. Shows the whole workout. Tap ✓.", render: () => <LoggerObjectives /> },
      { name: "One set at a time", note: "Only the set in front of you, with a number you can read from the floor; then the rest timer takes over. Great mid-set, slower to look ahead. Tap Log set.", render: () => <OneSet /> },
    ],
  },
  {
    id: "game-finish", title: "After the workout",
    why: "Pays off the effort straight away and stays honest: what went up, what didn't, and what the next grade takes.",
    variants: [
      { name: "The stat that moved", note: "The change leads, large, then the objectives. Switch to the quieter version for days when nothing moves, which is most of them.", render: () => <Moved /> },
      { name: "Notices", note: "Short plain statements, like a system talking to you. Most character, least detail.", render: () => <Notices /> },
    ],
  },
  {
    id: "game-test", title: "Grade test",
    why: "The boss fight. Training brings you to the line; a real test earns the letter, so a grade always means something.",
    variants: [
      { name: "Test and result", note: "The target, where you stand, and what happens if you pass or miss. Switch the three states at the top.", render: () => <TestFlow /> },
      { name: "Grade up", note: "The letter takes the whole screen for the one moment that deserves it. Tap to replay the reveal.", render: () => <GradeUp /> },
    ],
  },
];
