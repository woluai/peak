// Goal detail (skill, event), the goal list, and home-screen widget states. Static mocks.
import { useState, type CSSProperties, type ReactNode } from "react";
import type { MockScreen } from "../kit";
import { C, mono, sans, radius, hexA } from "../../theme";
import { Card, Chip, PrimaryButton } from "../../components/ui";
import { ProgressRing } from "../../viz/ProgressRing";

// ── shared bits ───────────────────────────────────────────────────────────────
const num: CSSProperties = { fontFamily: mono, fontWeight: 700 };

const Page = ({ children, tab }: { children: ReactNode; tab?: boolean }) => (
  <div style={{ fontFamily: sans, color: C.ink, padding: `54px 20px ${tab ? 90 : 32}px` }}>{children}</div>
);

const Caps = ({ children, color = C.muted }: { children: ReactNode; color?: string }) => (
  <div style={{ fontFamily: mono, fontSize: 10.5, letterSpacing: 1.4, textTransform: "uppercase", color }}>{children}</div>
);

const Head = ({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) => (
  <div style={{ marginBottom: 22 }}>
    <Caps>{kicker}</Caps>
    <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.8, marginTop: 6 }}>{title}</div>
    {sub && <div style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 1.45 }}>{sub}</div>}
  </div>
);

const Bar = ({ pct, color = C.accent, height = 6 }: { pct: number; color?: string; height?: number }) => (
  <div style={{ height, borderRadius: height, background: C.inner, overflow: "hidden" }}>
    <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: height }} />
  </div>
);

const Pill = ({ children, color }: { children: ReactNode; color: string }) => (
  <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color, background: hexA(color, 0.13), padding: "3px 8px", borderRadius: radius.pill, whiteSpace: "nowrap" }}>
    {children}
  </span>
);

const Say = ({ children, color = C.accent }: { children: ReactNode; color?: string }) => (
  <div style={{ borderLeft: `2px solid ${color}`, paddingLeft: 12, fontSize: 13.5, lineHeight: 1.5, color: C.ink3 }}>{children}</div>
);

const rowLine: CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 };

// ── 1. skill goal ─────────────────────────────────────────────────────────────
const PREREQS = [
  { id: "pull", name: "Strict pull-ups", now: 7, goal: 10, from: 6, when: "Tue + Thu · 5 sets of 4" },
  { id: "dips", name: "Dips", now: 11, goal: 15, from: 9, when: "Tue + Thu · 4 sets of 7" },
  { id: "c2b", name: "Chest-to-bar pull-ups", now: 2, goal: 5, from: 1, when: "Thu · 6 singles" },
  { id: "trans", name: "Transition drills", now: 0, goal: 3, from: 0, when: "Starts after 5 chest-to-bar" },
];

function SkillChecklist() {
  return (
    <Page>
      <Head kicker="Skill goal · secondary" title="First strict muscle-up" sub="Four things have to be true before the first rep. Each one is measured." />
      <Card glow={C.accent} style={{ marginBottom: 24 }}>
        <Caps color={C.accent}>Next milestone</Caps>
        <div style={{ fontSize: 20, fontWeight: 700, marginTop: 8 }}>10 strict pull-ups</div>
        <div style={{ ...num, fontSize: 14, color: C.ink3, marginTop: 4 }}>Expected Jan 30 – Feb 20</div>
        <div style={{ fontSize: 12, color: C.sub, marginTop: 6 }}>If Tue and Thu happen. Now 7, started at 6.</div>
      </Card>
      {PREREQS.map((p) => (
        <div key={p.id} style={{ marginBottom: 20, opacity: p.now ? 1 : 0.55 }}>
          <div style={rowLine}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</span>
            <span style={{ ...num, fontSize: 15, whiteSpace: "nowrap" }}>
              {p.now ? <>{p.now} <span style={{ color: C.muted }}>/ {p.goal}</span></> : <span style={{ color: C.muted }}>not started</span>}
            </span>
          </div>
          <div style={{ margin: "8px 0 6px" }}><Bar pct={(p.now / p.goal) * 100} /></div>
          <div style={{ fontSize: 12, color: C.muted }}>{p.when}</div>
        </div>
      ))}
      <Say>The marathon comes first. If running needs a day, this date moves before the race date does.</Say>
    </Page>
  );
}

const NODES = [
  { id: "mu", x: 175, y: 36, label: "Muscle-up", val: "goal", pct: 0 },
  { id: "trans", x: 175, y: 146, label: "Transition", val: "0 / 3", pct: 0 },
  { id: "c2b", x: 100, y: 256, label: "Chest-to-bar", val: "2 / 5", pct: 40 },
  { id: "pull", x: 100, y: 366, label: "Pull-ups", val: "7 / 10", pct: 70 },
  { id: "dips", x: 262, y: 366, label: "Dips", val: "11 / 15", pct: 73 },
];
const NODE_INFO: Record<string, [string, string]> = {
  mu: ["Strict muscle-up", "Done when you mark it done. A video is optional."],
  trans: ["Transition drills", "Low-bar transitions and negatives. Locked until chest-to-bar reaches 5."],
  c2b: ["Chest-to-bar pull-ups", "Now 2, need 5. Thu: 6 singles with full pull height."],
  pull: ["Strict pull-ups", "First milestone: 10, expected Jan 30 – Feb 20. Now 7."],
  dips: ["Dips", "Now 11, need 15. Tue and Thu: 4 sets of 7."],
};

function SkillTree() {
  const [sel, setSel] = useState("pull");
  const [title, body] = NODE_INFO[sel];
  return (
    <Page>
      <Head kicker="Skill goal · secondary" title="Muscle-up path" sub="Build from the bottom up. Tap a step." />
      <div style={{ position: "relative", height: 420 }}>
        <svg width={350} height={420} style={{ position: "absolute", inset: 0 }} fill="none" stroke={C.line2} strokeWidth={2}>
          <path d="M175 70 V112" strokeDasharray="4 5" />
          <path d="M175 180 C175 215 100 195 100 222" strokeDasharray="4 5" />
          <path d="M100 290 V332" stroke={hexA(C.accent, 0.6)} />
          <path d="M262 332 C262 250 240 190 205 165" stroke={hexA(C.accent, 0.6)} />
        </svg>
        {NODES.map((n) => (
          <button key={n.id} onClick={() => setSel(n.id)} aria-pressed={sel === n.id}
            style={{ position: "absolute", left: n.x - 72, top: n.y - 34, width: 144, height: 68, borderRadius: radius.xl, cursor: "pointer", fontFamily: sans, background: C.card, color: n.pct ? C.ink : C.sub, border: `1.5px solid ${sel === n.id ? C.accent : C.line2}`, padding: "8px 14px" }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{n.label}</div>
            <div style={{ ...num, fontSize: 12, color: n.pct ? C.accent : C.muted, margin: "2px 0 6px" }}>{n.val}</div>
            <Bar pct={n.pct} height={3} />
          </button>
        ))}
      </div>
      <Card style={{ marginTop: 18 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.5, marginTop: 6 }}>{body}</div>
      </Card>
    </Page>
  );
}

function SkillFocus() {
  return (
    <Page>
      <Caps>Muscle-up · next unlock</Caps>
      <div style={{ position: "relative", width: 220, margin: "30px auto 18px" }}>
        <ProgressRing pct={70} color={C.accent} size={220} strokeWidth={14} />
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ ...num, fontSize: 56, letterSpacing: -2 }}>7<span style={{ color: C.muted, fontSize: 24 }}>/10</span></div>
          <div style={{ fontSize: 13, color: C.sub }}>strict pull-ups</div>
        </div>
      </div>
      <div style={{ textAlign: "center", marginBottom: 26 }}>
        <div style={{ ...num, fontSize: 18 }}>Jan 30 – Feb 20</div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>expected, if Tue and Thu happen</div>
      </div>
      <Card style={{ marginBottom: 26 }}>
        <Caps color={C.accent}>Tue 07:00 · home</Caps>
        <div style={{ fontSize: 17, fontWeight: 700, marginTop: 8 }}>Pull-ups 5 × 4</div>
        <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>Leave 2 reps in the tank on every set.</div>
      </Card>
      <Caps>Then</Caps>
      {[["Dips to 15", "now 11"], ["Chest-to-bar to 5", "now 2"], ["Transition drills", "locked"], ["First muscle-up", "goal"]].map(([a, b]) => (
        <div key={a} style={{ ...rowLine, padding: "13px 0", borderBottom: `1px solid ${C.line}`, color: C.muted }}>
          <span style={{ fontSize: 14 }}>{a}</span>
          <span style={{ fontFamily: mono, fontSize: 12 }}>{b}</span>
        </div>
      ))}
    </Page>
  );
}

// ── 2. event goal ─────────────────────────────────────────────────────────────
// durations are at Alex's easy pace, about 6:00 /km
const LADDER: { km: string; time?: string; label: string; when: string; state: string; note?: string }[] = [
  { km: "12 km", time: "1 h 12", label: "Longest, last 30 days", when: "done", state: "done" },
  { km: "≤ 13.2 km", time: "1 h 20", label: "Today's long run", when: "Sat 09:00", state: "now" },
  { km: "16 km", time: "1 h 35", label: "Current milestone", when: "Jan 24 – Feb 7", state: "next" },
  { km: "21.1 km", time: "2 h 05", label: "Half distance", when: "Feb 14 – 28", state: "later" },
  { km: "25 km", time: "2 h 30", label: "Peak long run", when: "Mar 7 – 21", state: "later", note: "2 h 30 caps your longest run near 25 km. That is enough to finish on Apr 11, not to race it." },
  { km: "Taper", label: "Shorter, fresher", when: "Mar 22", state: "later" },
  { km: "42.2 km", time: "4 h 15", label: "Race day", when: "Sun Apr 11", state: "later" },
];

function GuardNote() {
  return (
    <Card style={{ padding: 14 }}>
      <div style={rowLine}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Today: up to 13.2 km · about 1 h 20</span>
        <span style={{ fontFamily: mono, fontSize: 11, color: C.muted }}>12 + 10%</span>
      </div>
      <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.5, marginTop: 6 }}>
        One run more than 10% past your 30-day longest is the clearest injury signal in running research.
      </div>
    </Card>
  );
}

function EventCountdown() {
  return (
    <Page>
      <Caps>Marathon · Sun Apr 11 2027</Caps>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, margin: "10px 0 8px" }}>
        <span style={{ ...num, fontSize: 84, lineHeight: 0.95, letterSpacing: -5 }}>16</span>
        <span style={{ fontSize: 16, color: C.sub, paddingBottom: 8 }}>weeks left</span>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 22 }}>
        <Pill color={C.mint}>On track</Pill>
        <span style={{ fontSize: 12.5, color: C.sub }}>3 spare Saturdays before the taper</span>
      </div>
      <GuardNote />
      <div style={{ margin: "24px 0 12px" }}><Caps>Long-run ladder</Caps></div>
      {LADDER.map((r, i) => {
        const col = r.state === "done" ? C.mint : r.state === "later" ? C.muted : C.accent;
        return (
          <div key={r.km} style={{ display: "flex", gap: 14 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ width: 12, height: 12, borderRadius: 6, boxSizing: "border-box", marginTop: 4, border: `2px solid ${col}`, background: r.state === "done" || r.state === "now" ? col : "transparent" }} />
              {i < LADDER.length - 1 && <span style={{ flex: 1, width: 2, background: r.state === "done" ? C.mint : C.line2 }} />}
            </div>
            <div style={{ flex: 1, paddingBottom: 18 }}>
              <div style={rowLine}>
                <div>
                  <div style={{ ...num, fontSize: 16, color: r.state === "later" ? C.ink3 : C.ink }}>{r.km}{r.time && <span style={{ fontSize: 12.5, fontWeight: 400, color: C.sub }}> · {r.time}</span>}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{r.label}</div>
                </div>
                <span style={{ fontFamily: mono, fontSize: 11.5, color: r.state === "next" ? C.accent : C.sub }}>{r.when}</span>
              </div>
              {r.note && <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.5, marginTop: 8 }}>{r.note}</div>}
            </div>
          </div>
        );
      })}
    </Page>
  );
}

// ponytail: hand-placed bars; a real chart would scale from logged runs.
const RUNS: { d: string; km: number; plan?: boolean }[] = [
  { d: "Nov 21", km: 12 }, { d: "28", km: 5 }, { d: "Dec 5", km: 6 }, { d: "12", km: 8 },
  { d: "19", km: 13.2, plan: true }, { d: "26", km: 14, plan: true }, { d: "Jan 2", km: 11, plan: true }, { d: "9", km: 15, plan: true }, { d: "16", km: 15.5, plan: true }, { d: "23", km: 16, plan: true },
];

function EventChart() {
  const y = (km: number) => 200 - km * 7.5;
  return (
    <Page>
      <Head kicker="Marathon · 16 weeks left" title="Your long run" sub="12 km is your longest in 30 days. The target by Jan 24 – Feb 7 is 16 km, about 1 h 35." />
      <svg viewBox="0 0 350 224" style={{ width: "100%", display: "block" }} role="img" aria-label="Long run distance by week, with today's 13.2 km cap, the 16 km milestone and the 25 km Saturday ceiling">
        {[{ km: 25, t: "2 h 30 allowance ≈ 25 km", c: C.muted }, { km: 16, t: "16 km milestone · 1 h 35", c: C.accent }, { km: 13.2, t: "13.2 km cap today · 1 h 20", c: C.orange }].map((l) => (
          <g key={l.km}>
            <line x1={0} x2={350} y1={y(l.km)} y2={y(l.km)} stroke={l.c} strokeDasharray="4 5" />
            <text x={0} y={y(l.km) - 5} fill={l.c} fontSize={10.5} fontFamily={mono}>{l.t}</text>
          </g>
        ))}
        {RUNS.map((r, i) => (
          <g key={r.d}>
            <rect x={i * 35 + 7} y={y(r.km)} width={21} height={r.km * 7.5} rx={4} fill={r.plan ? hexA(C.accent, i === 4 ? 0.45 : 0.18) : C.mint} />
            <text x={i * 35 + 17.5} y={216} fill={i === 4 ? C.ink : C.muted} fontSize={9.5} textAnchor="middle" fontFamily={mono}>{r.d}</text>
          </g>
        ))}
      </svg>
      <div style={{ display: "flex", gap: 16, fontSize: 11, color: C.muted, margin: "10px 0 22px" }}>
        <span><span style={{ color: C.mint }}>■</span> run</span>
        <span><span style={{ color: hexA(C.accent, 0.45) }}>■</span> planned ceiling</span>
      </div>
      <Say color={C.orange}>
        Today stops at 13.2 km, about 1 h 20, even if you feel good. A jump of more than 10% over your 30-day longest is where injuries show up.
      </Say>
      <div style={{ display: "flex", marginTop: 26, borderTop: `1px solid ${C.line}` }}>
        {[["On track", "for 16 km · 1 h 35"], ["3", "spare Saturdays"], ["Apr 11", "race day"]].map(([v, l], i) => (
          <div key={l} style={{ flex: 1, paddingTop: 14 }}>
            <div style={{ ...num, fontSize: 17, color: i === 0 ? C.mint : C.ink }}>{v}</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>{l}</div>
          </div>
        ))}
      </div>
    </Page>
  );
}

function EventReadiness() {
  const pillars = [
    { name: "Running", val: "12 km", of: "16 km milestone · 1 h 35", pct: 75, color: C.mint, note: "2 of 3 sessions this week. Long run is today.", tag: "On track" },
    { name: "Protein", val: "112 g", of: "125 g a day", pct: 90, color: C.accent, note: "13 g short. One yogurt or two eggs closes it.", tag: "Close" },
    { name: "Sleep", val: "6.9 h", of: "7.5 h a night", pct: 92, color: C.orange, note: "36 minutes short a night. In bed by 23:00 fixes it.", tag: "Behind" },
  ];
  return (
    <Page>
      <Head kicker="Marathon · Apr 11 · 16 weeks" title="On track, with little slack" sub="Week 3 is too early to call the finish. Here is what the call depends on." />
      {pillars.map((p) => (
        <div key={p.name} style={{ padding: "16px 0", borderTop: `1px solid ${C.line}` }}>
          <div style={rowLine}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</span>
            <Pill color={p.color}>{p.tag}</Pill>
          </div>
          <div style={{ margin: "8px 0" }}>
            <span style={{ ...num, fontSize: 24 }}>{p.val}</span>
            <span style={{ fontSize: 12, color: C.muted, marginLeft: 8 }}>of {p.of}</span>
          </div>
          <Bar pct={p.pct} color={p.color} />
          <div style={{ fontSize: 12.5, color: C.sub, marginTop: 8 }}>{p.note}</div>
        </div>
      ))}
      <div style={{ margin: "8px 0 16px" }}>
        <Say>Saturdays have 2 h 30. Today's run uses about 1 h 20 of it; the peak 25 km run fills it.</Say>
      </div>
      <GuardNote />
    </Page>
  );
}

// ── 3. all goals ──────────────────────────────────────────────────────────────
function TabBar() {
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 778, height: 66, display: "flex", background: C.screen, borderTop: `1px solid ${C.line}`, fontFamily: sans }}>
      {["Today", "Plan", "Coach", "You"].map((t) => (
        <div key={t} style={{ flex: 1, textAlign: "center", paddingTop: 16, fontSize: 12, fontWeight: 600, color: t === "Plan" ? C.accent : C.muted }}>{t}</div>
      ))}
    </div>
  );
}

const field: CSSProperties = { width: "100%", boxSizing: "border-box", background: C.inner, border: `1px solid ${C.line2}`, borderRadius: radius.xl, padding: "14px 16px", color: C.ink, fontSize: 15, fontFamily: sans, outline: "none" };
const EXAMPLES = ["Bench 100 kg", "Sub-25 5k", "15% body fat"];

/** First step of adding a goal: free text, plus the honest cost up front. */
function AddGoal() {
  const [text, setText] = useState("");
  return (
    <>
      <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>What do you want to do?</div>
      <input style={field} value={text} onChange={(e) => setText(e.target.value)} placeholder="Say it in your own words" aria-label="New goal" />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 16px" }}>
        {EXAMPLES.map((x) => <Chip key={x} onClick={() => setText(x)}>{x}</Chip>)}
      </div>
      <div style={{ marginBottom: 16 }}>
        <Say>It shares your 4 days with the marathon. I'll show what slows down before anything changes.</Say>
      </div>
      <PrimaryButton disabled={!text}>Talk it through</PrimaryButton>
    </>
  );
}

function GoalsStack() {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Page tab>
        <Head kicker="Plan" title="Your goals" />
        <Card glow={C.accent} style={{ marginBottom: 12, padding: 20 }}>
          <div style={rowLine}>
            <Caps color={C.accent}>Primary</Caps>
            <Pill color={C.mint}>On track</Pill>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 10 }}>Finish a marathon</div>
          <div style={{ ...num, fontSize: 48, letterSpacing: -2, margin: "8px 0 0" }}>16<span style={{ fontSize: 14, color: C.sub, letterSpacing: 0, marginLeft: 8 }}>weeks · Apr 11</span></div>
          <div style={{ margin: "14px 0 8px" }}><Bar pct={75} /></div>
          <div style={{ fontSize: 12.5, color: C.sub }}>Long run 12 of 16 km (1 h 35) · Jan 24 – Feb 7</div>
        </Card>
        <Card style={{ marginBottom: 12 }}>
          <div style={rowLine}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Strict muscle-up</span>
            <span style={{ ...num, fontSize: 14 }}>7 / 10</span>
          </div>
          <div style={{ margin: "10px 0 8px" }}><Bar pct={70} color={C.blue} /></div>
          <div style={{ fontSize: 12.5, color: C.sub }}>Pull-ups · Jan 30 – Feb 20</div>
        </Card>
        <Card style={{ marginBottom: 20 }}>
          <div style={rowLine}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Reach my potential</span>
            <span style={{ ...num, fontSize: 24 }}>55</span>
          </div>
          <div style={{ fontSize: 12.5, color: C.sub, marginTop: 4 }}>Peak Score · rolling, no end date</div>
        </Card>
        <PrimaryButton onClick={() => setAdding(true)}>Add a goal</PrimaryButton>
      </Page>
      <TabBar />
      {adding && (
        <div onClick={() => setAdding(false)} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 844, background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "flex-end", fontFamily: sans, color: C.ink }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", background: C.card, borderRadius: "28px 28px 0 0", padding: "24px 20px 30px" }}>
            <AddGoal />
          </div>
        </div>
      )}
    </>
  );
}

function GoalsList() {
  const rows = [
    { t: "Finish a marathon", s: "Apr 11 · next: 16 km long run, 1 h 35", tag: "On track", color: C.mint },
    { t: "Strict muscle-up", s: "Next: 10 pull-ups, now 7", tag: "Building", color: C.blue },
    { t: "Reach my potential", s: "Peak Score 55 · no end date", tag: "Rolling", color: C.sub },
  ];
  const [text, setText] = useState("");
  return (
    <>
      <Page tab>
        <Head kicker="Plan" title="Goals" sub="In priority order. When time is short, the one at the top wins." />
        {rows.map((r, i) => (
          <div key={r.t} style={{ display: "flex", gap: 14, alignItems: "center", padding: "20px 0", borderTop: `1px solid ${C.line}` }}>
            <span style={{ ...num, fontSize: 13, color: i ? C.muted : C.accent }}>{i + 1}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{r.t}</div>
              <div style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{r.s}</div>
            </div>
            <Pill color={r.color}>{r.tag}</Pill>
            <span style={{ color: C.muted }}>›</span>
          </div>
        ))}
        <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 22 }}>
          <div style={{ fontSize: 13, color: C.sub, marginBottom: 10 }}>This week: 2 of 3 sessions, all shared between the first two.</div>
        </div>
        <div style={{ marginTop: 150, display: "flex", gap: 8 }}>
          <input style={{ ...field, flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell your coach a new goal" aria-label="New goal" />
          <button aria-label="Send to coach" style={{ width: 50, borderRadius: radius.xl, border: "none", cursor: "pointer", fontSize: 20, background: text ? C.accent : C.card, color: text ? C.screen : C.muted }}>→</button>
        </div>
      </Page>
      <TabBar />
    </>
  );
}

const FOCUS = [
  { chip: "Marathon", title: "Finish a marathon", pct: 75, color: C.accent, big: "12", unit: "of 16 km · 1 h 35", when: "Expected Jan 24 – Feb 7", next: "Long run today, up to 13.2 km, about 1 h 20", say: "On track. Sleep is the thing to watch: 6.9 h against 7.5." },
  { chip: "Muscle-up", title: "Strict muscle-up", pct: 70, color: C.blue, big: "7", unit: "of 10 pull-ups", when: "Expected Jan 30 – Feb 20", next: "Tue 07:00: pull-ups 5 × 4", say: "Secondary. It moves as fast as your Tue and Thu sessions do." },
  { chip: "Potential", title: "Reach my potential", pct: 55, color: C.mint, big: "55", unit: "Peak Score", when: "Rolling, no finish line", next: "Weakest tested area gets the next open slot", say: "No separate sessions for this yet. The other two goals move it." },
];

function GoalsSwitcher() {
  const [i, setI] = useState(0);
  const g = FOCUS[i];
  return (
    <>
      <Page tab>
        <div style={{ display: "flex", gap: 6, marginBottom: 34 }}>
          {FOCUS.map((f, k) => <Chip key={f.chip} active={k === i} onClick={() => setI(k)}>{f.chip}</Chip>)}
          <Chip active={i === 3} onClick={() => setI(3)}>＋</Chip>
        </div>
        {!g ? <AddGoal /> : (
          <>
            <div style={{ textAlign: "center", fontSize: 22, fontWeight: 700, marginBottom: 22 }}>{g.title}</div>
            <div style={{ position: "relative", width: 230, margin: "0 auto 20px" }}>
              <ProgressRing pct={g.pct} color={g.color} size={230} strokeWidth={12} />
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <span style={{ ...num, fontSize: 60, letterSpacing: -3 }}>{g.big}</span>
                <span style={{ fontSize: 13, color: C.sub }}>{g.unit}</span>
              </div>
            </div>
            <div style={{ ...num, textAlign: "center", fontSize: 13, color: C.ink3, marginBottom: 28 }}>{g.when}</div>
            <Card style={{ marginBottom: 20 }}>
              <Caps>Next</Caps>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 6 }}>{g.next}</div>
            </Card>
            <Say color={g.color}>{g.say}</Say>
          </>
        )}
      </Page>
      <TabBar />
    </>
  );
}

// ── 4. widget states ──────────────────────────────────────────────────────────
type Day = "done" | "today" | "risk" | "plan" | "rest";
const WEEK: Day[] = ["rest", "done", "rest", "done", "rest", "plan", "rest"]; // Mon Dec 14 – Sun Dec 20
const withSat = (d: Day) => WEEK.map((x, i) => (i === 5 ? d : x));

const STATES: { key: string; tag: string; color: string; title: string; sub: string; line: string; glyph: ReactNode; streak: string; week: Day[] }[] = [
  { key: "New record", tag: "New record", color: C.accent, title: "13.2 km", sub: "Your longest run yet", line: "Record: 13.2 km run · 12 days", glyph: "★", streak: "12-day", week: withSat("done") },
  { key: "Done", tag: "Done", color: C.mint, title: "Done", sub: "Next: Tue 07:00, home", line: "Done · next Tue 07:00", glyph: "✓", streak: "12-day", week: withSat("done") },
  { key: "Rest day", tag: "Rest day", color: C.blue, title: "Rest day", sub: "It counts. In bed by 23:00.", line: "Rest day · bed 23:00", glyph: "○", streak: "13-day", week: ["rest", "done", "rest", "done", "rest", "done", "today"] },
  { key: "Up next", tag: "Up next", color: C.accent, title: "Long run", sub: "09:00 park · up to 13.2 km, about 1 h 20", line: "09:00 long run · ≤ 13.2 km · 1 h 20", glyph: "→", streak: "11-day", week: withSat("today") },
  { key: "Backup slot", tag: "Backup", color: C.ink, title: "Sun 18:00", sub: "20 easy minutes counts", line: "Backup Sun 18:00 · 20 min", glyph: "↻", streak: "11-day", week: ["rest", "done", "rest", "done", "rest", "today", "plan"] },
  { key: "At risk", tag: "At risk", color: C.orange, title: "20 minutes", sub: "Keeps your streak. By Mon.", line: "20 min keeps 11 days · by Mon", glyph: <Hourglass />, streak: "11-day", week: ["rest", "done", "rest", "done", "rest", "risk", "today"] },
  { key: "Fresh start", tag: "Fresh start", color: C.mint, title: "Monday", sub: "Fresh start. Longest: 11 days.", line: "Fresh start Mon · longest 11", glyph: "→", streak: "", week: ["plan", "rest", "plan", "rest", "rest", "plan", "rest"] },
];

function Hourglass() {
  return (
    <svg width="0.85em" height="1em" viewBox="0 0 10 12" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" role="img" aria-label="hourglass">
      <path d="M1 1h8M1 11h8M2 1c0 3 6 3 6 5s-6 2-6 5M8 1c0 3-6 3-6 5s6 2 6 5" />
    </svg>
  );
}

const widget = (color: string, risk: boolean): CSSProperties => ({
  background: risk ? `linear-gradient(160deg, ${hexA(color, 0.18)}, ${C.card} 70%)` : C.card,
  border: `1px solid ${risk ? hexA(color, 0.4) : C.line2}`,
  borderRadius: 22,
  fontFamily: sans,
  color: C.ink,
  boxSizing: "border-box",
});

function SmallWidgets() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px 14px" }}>
      {STATES.map((s) => (
        <div key={s.key}>
          <div style={{ ...widget(s.color, s.key === "At risk"), height: 172, padding: 14, display: "flex", flexDirection: "column" }}>
            <div style={rowLine}>
              <Caps color={s.color}>{s.tag}</Caps>
              <span style={{ color: s.color, fontSize: 14 }}>{s.glyph}</span>
            </div>
            <div style={{ fontSize: s.title.length > 8 ? 22 : 27, fontWeight: 700, letterSpacing: -0.8, marginTop: "auto" }}>{s.title}</div>
            <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.35, marginTop: 4, minHeight: 33 }}>{s.sub}</div>
            <div style={{ ...num, fontSize: 11, color: C.muted, marginTop: 8 }}>{s.key === "Fresh start" ? "from Dec 21" : `${s.streak} streak`}</div>
          </div>
          <div style={{ fontSize: 11, color: C.muted, textAlign: "center", marginTop: 6, fontFamily: sans }}>{s.key}</div>
        </div>
      ))}
    </div>
  );
}

function WeekStrip({ week, color }: { week: Day[]; color: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      {week.map((d, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
          <span style={{ fontFamily: mono, fontSize: 10, color: C.muted }}>{"MTWTFSS"[i]}</span>
          <span style={{ width: 24, height: 24, borderRadius: 12, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700,
            background: d === "done" ? C.mint : d === "risk" ? hexA(C.orange, 0.18) : "transparent",
            color: d === "done" ? C.screen : C.orange,
            border: d === "today" ? `2px solid ${color}` : d === "plan" ? `1.5px dashed ${C.muted}` : d === "risk" ? `1.5px solid ${C.orange}` : "none" }}>
            {d === "done" ? "✓" : d === "risk" ? "!" : d === "rest" ? <span style={{ width: 4, height: 4, borderRadius: 2, background: C.muted }} /> : null}
          </span>
        </div>
      ))}
    </div>
  );
}

function MediumWidgets() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {STATES.map((s) => (
        <div key={s.key} style={{ ...widget(s.color, s.key === "At risk"), padding: 16 }}>
          <div style={rowLine}>
            <Caps color={s.color}>{s.glyph} {s.tag}</Caps>
            <span style={{ ...num, fontSize: 11, color: C.sub }}>{s.key === "Fresh start" ? "Week of Dec 21" : `${s.streak} streak`}</span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "8px 0 14px", flexWrap: "wrap" }}>
            <span style={{ fontSize: 21, fontWeight: 700, letterSpacing: -0.5 }}>{s.title}</span>
            <span style={{ fontSize: 12, color: C.sub }}>{s.sub}</span>
          </div>
          <WeekStrip week={s.week} color={s.color} />
        </div>
      ))}
    </div>
  );
}

function LockWidgets() {
  return (
    <div style={{ background: "linear-gradient(180deg, #1d2430, #0d1015)", borderRadius: 16, padding: "24px 18px", fontFamily: sans, color: C.ink }}>
      <div style={{ textAlign: "center", fontSize: 13, color: C.ink3 }}>Saturday, December 19</div>
      <div style={{ textAlign: "center", ...num, fontSize: 64, letterSpacing: -3, marginBottom: 18 }}>8:12</div>
      {STATES.map((s) => (
        <div key={s.key} style={{ marginTop: 12 }}>
          <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>{s.key}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.10)", borderRadius: radius.pill, padding: "11px 16px", border: s.key === "At risk" ? `1px solid ${hexA(C.orange, 0.7)}` : "1px solid transparent" }}>
            <span style={{ width: 14, textAlign: "center", color: s.key === "At risk" ? C.orange : C.ink }}>{s.glyph}</span>
            <span style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap" }}>{s.line}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── screens ───────────────────────────────────────────────────────────────────
export const screens: MockScreen[] = [
  {
    id: "goals-skill",
    title: "Skill goal: first muscle-up",
    why: "Turn a skill that can't be logged as a number into measurable prerequisites, with an honest range for the first one.",
    frame: "phone",
    variants: [
      { name: "Prerequisite checklist", note: "Every prerequisite with its bar and session; easiest to scan, but hides what depends on what.", render: () => <SkillChecklist /> },
      { name: "Skill path", note: "A tappable dependency graph that explains the order; details are one tap away.", render: () => <SkillTree /> },
      { name: "Next unlock", note: "One big target and today's prescription, the rest dimmed; most motivating, least overview.", render: () => <SkillFocus /> },
    ],
  },
  {
    id: "goals-event",
    title: "Event goal: the marathon",
    why: "Show weeks left, the long-run ladder, whether it is on track, and why the next run is capped.",
    frame: "phone",
    variants: [
      { name: "Countdown and ladder", note: "Time left leads, then the guard and every rung; clear path, long scroll.", render: () => <EventCountdown /> },
      { name: "Long-run chart", note: "Distance by week against the cap and milestone lines; best for the guard, silent on food and sleep.", render: () => <EventChart /> },
      { name: "Readiness by pillar", note: "A verdict and the three pillars behind it; most honest, least sense of the route.", render: () => <EventReadiness /> },
    ],
  },
  {
    id: "goals-all",
    title: "All goals and adding one",
    why: "Make the priority between goals obvious and start a new one through the coach, with its cost stated first.",
    frame: "phone",
    variants: [
      { name: "Hero and cards", note: "The primary goal gets the space and Add opens a sheet; familiar, but it fills up past three goals.", render: () => <GoalsStack /> },
      { name: "Ranked list", note: "Numbered rows with status and a coach input at the bottom; scales well, little progress detail.", render: () => <GoalsList /> },
      { name: "One goal at a time", note: "A switcher shows one goal in full; calm and focused, but you can't compare them.", render: () => <GoalsSwitcher /> },
    ],
  },
  {
    id: "goals-widget-states",
    title: "Home-screen widget states",
    why: "One glance says what today asks and whether it is done, with no guilt and no zero.",
    frame: "card",
    variants: [
      { name: "Small square", note: "One headline per state; fits any home screen, no week context.", render: () => <SmallWidgets /> },
      { name: "Medium with week strip", note: "Adds the week so the streak and misses are visible; takes twice the space.", render: () => <MediumWidgets /> },
      { name: "Lock screen line", note: "A single tinted line seen most often; almost no room for the why.", render: () => <LockWidgets /> },
    ],
  },
];
