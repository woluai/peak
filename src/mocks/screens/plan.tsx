// Plan mocks: milestone ladder, first-month ramp, this week. Static data only.
import { useState, type CSSProperties, type ReactNode } from "react";
import { C, mono, hexA } from "../../theme";
import { Card, Kicker, PrimaryButton } from "../../components/ui";
import type { MockScreen } from "../kit";

// ── Local helpers ────────────────────────────────────────────────────────────
function Screen({ tabs, children }: { tabs?: boolean; children: ReactNode }) {
  return (
    <div style={{ minHeight: "100%", display: "flex", flexDirection: "column", color: C.ink }}>
      <div style={{ flex: 1, padding: "54px 20px 28px" }}>{children}</div>
      {tabs && (
        <div style={{ position: "sticky", bottom: 0, display: "flex", background: C.screen, borderTop: `1px solid ${C.line}`, padding: "14px 0 26px" }}>
          {["Today", "Plan", "Coach", "You"].map((t) => (
            <div key={t} style={{ flex: 1, textAlign: "center", fontSize: 12, fontWeight: t === "Plan" ? 700 : 500, color: t === "Plan" ? C.accent : C.muted }}>{t}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function Head({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <Kicker>{kicker}</Kicker>
      <div style={{ fontSize: 27, fontWeight: 700, letterSpacing: "-0.6px", lineHeight: 1.15, marginTop: 8 }}>{title}</div>
      {sub && <div style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.5, marginTop: 8 }}>{sub}</div>}
    </div>
  );
}

const Mono = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <span style={{ fontFamily: mono, ...style }}>{children}</span>;

const Bar = ({ pct, color = C.accent }: { pct: number; color?: string }) => (
  <div style={{ height: 6, borderRadius: 3, background: C.line2, overflow: "hidden" }}>
    <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 3 }} />
  </div>
);

// ── Milestones ───────────────────────────────────────────────────────────────
// from/to = days after Dec 1 2026, for the timeline.
const CAP_LINE = "2 h 30 caps your longest run near 25 km. That is enough to finish on Apr 11, not to race it.";
const LADDER = [
  { title: "10 km long run · about 1 h 00", when: "Done", need: "Your longest run since is 12 km." },
  { title: "Long run 16 km · about 1 h 35", when: "Jan 24 – Feb 7", need: "Longest is 12 km. Today's cap is 13.2 km, about 1 h 20.", from: 54, to: 68 },
  { title: "Half marathon 21.1 km · about 2 h 05", when: "Feb 14 – 28", need: "Run easy, the whole way.", from: 75, to: 89 },
  { title: "Long run 25 km · about 2 h 30", note: CAP_LINE, when: "Mar 7 – 21", need: "The last big one. Past Mar 21 there's no room for it.", from: 96, to: 110 },
  { title: "Taper", when: "Starts Mar 22", need: "Less distance, same days. Arrive fresh.", from: 111, to: 130 },
  { title: "Marathon", when: "Sun Apr 11", need: "Race day. The goal is to finish.", from: 131, to: 131 },
];

function MilestoneTrail() {
  return (
    <Screen tabs>
      <Head kicker="Marathon · 16 weeks out" title="Next win: 16 km, in 5 to 7 weeks" />
      {LADDER.map((m, i) => {
        const done = i === 0, now = i === 1, race = i === LADDER.length - 1;
        return (
          <div key={m.title} style={{ display: "flex", gap: 14 }}>
            <div style={{ width: 22, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ width: 22, height: 22, borderRadius: 11, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: done ? C.accent : "transparent", border: `2px solid ${done || now ? C.accent : C.line2}`, color: done ? C.screen : C.sub }}>
                {done ? "✓" : race ? "★" : now ? <span style={{ width: 8, height: 8, borderRadius: 4, background: C.accent }} /> : null}
              </div>
              {!race && <div style={{ flex: 1, width: 2, background: done ? C.accent : C.line2 }} />}
            </div>
            <div style={{ flex: 1, paddingBottom: 22 }}>
              <div style={{ fontSize: now ? 19 : 15, fontWeight: now ? 700 : 600, color: done ? C.sub : C.ink }}>{m.title}</div>
              <Mono style={{ display: "block", fontSize: 12, marginTop: 4, color: now ? C.accent : C.muted }}>{now ? `Expected ${m.when}` : m.when}</Mono>
              {m.note && <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.45, marginTop: 6 }}>{m.note}</div>}
              {now && (
                <Card style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
                    <Mono style={{ fontSize: 24, fontWeight: 700 }}>12<span style={{ fontSize: 13, color: C.muted }}> / 16 km</span></Mono>
                    <span style={{ fontSize: 12, color: C.sub }}>4 km to go</span>
                  </div>
                  <Bar pct={75} />
                  <div style={{ fontSize: 13, color: C.ink3, lineHeight: 1.5, marginTop: 12 }}>The range holds if you train 4 days a week from Dec 28. Train less and it moves, and I'll tell you.</div>
                </Card>
              )}
            </div>
          </div>
        );
      })}
    </Screen>
  );
}

function MilestoneTimeline() {
  const [sel, setSel] = useState(1);
  const x = (d: number) => `${(d / 136) * 100}%`;
  return (
    <Screen tabs>
      <Head kicker="Road to Apr 11" title="Every date is a window" sub="Each bar is when I expect you to get there on 4 days a week. Not a promise." />
      <div style={{ position: "relative", height: 16, fontFamily: mono, fontSize: 10, color: C.muted, textTransform: "uppercase" }}>
        {([["Dec", 0], ["Jan", 31], ["Feb", 62], ["Mar", 90], ["Apr", 121]] as const).map(([m, d]) => <span key={m} style={{ position: "absolute", left: x(d) }}>{m}</span>)}
      </div>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, left: x(18), width: 1, background: hexA(C.accent, 0.45) }} />
        {LADDER.map((m, i) => (
          <div key={m.title} onClick={() => setSel(i)} style={{ position: "relative", padding: "12px 0", borderTop: `1px solid ${C.line}`, cursor: "pointer" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
              <span style={{ fontSize: 14, fontWeight: sel === i ? 700 : 500, color: sel === i ? C.ink : C.ink3, background: C.screen, paddingRight: 6 }}>{m.title}</span>
              <Mono style={{ fontSize: 11, color: sel === i || i === 0 ? C.accent : C.muted, background: C.screen, paddingLeft: 6, whiteSpace: "nowrap" }}>{i === 0 ? "✓ done" : m.when}</Mono>
            </div>
            <div style={{ position: "relative", height: 10, marginTop: 8 }}>
              {m.from != null && (m.from === m.to
                ? <span style={{ position: "absolute", left: x(m.from), top: -5, fontSize: 15, color: C.accent, transform: "translateX(-50%)" }}>★</span>
                : <div style={{ position: "absolute", left: x(m.from), width: x(m.to - m.from), height: 10, borderRadius: 5, background: sel === i ? C.accent : hexA(C.accent, 0.22) }} />)}
            </div>
            {m.note && <div style={{ position: "relative", background: C.screen, fontSize: 12, color: C.sub, lineHeight: 1.45, marginTop: 8 }}>{m.note}</div>}
          </div>
        ))}
      </div>
      <Card style={{ marginTop: 8 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{LADDER[sel].title}</div>
        <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.5, marginTop: 6 }}>{LADDER[sel].need}</div>
      </Card>
    </Screen>
  );
}

function MilestoneHero() {
  const [open, setOpen] = useState(false);
  return (
    <Screen tabs>
      <Kicker>Current milestone · 2 of 6</Kicker>
      <div style={{ textAlign: "center", padding: "40px 0 30px" }}>
        <Mono style={{ display: "block", fontSize: 96, fontWeight: 700, color: C.accent, letterSpacing: "-6px", lineHeight: 1 }}>16</Mono>
        <div style={{ fontSize: 18, fontWeight: 600, marginTop: 6 }}>km long run · about 1 h 35</div>
        <Mono style={{ display: "block", fontSize: 15, color: C.ink3, marginTop: 14 }}>Jan 24 – Feb 7</Mono>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>expected window, 5 to 7 weeks away</div>
      </div>
      <Bar pct={75} />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.sub, marginTop: 8 }}>
        <span>Longest <Mono style={{ color: C.ink }}>12 km</Mono></span>
        <span>Today's cap <Mono style={{ color: C.ink }}>13.2 km · about 1 h 20</Mono></span>
      </div>
      <div style={{ fontSize: 14, color: C.ink3, lineHeight: 1.55, margin: "26px 0" }}>This window assumes 4 days a week from Dec 28. If your weeks come in short, I move it and say why.</div>
      <div onClick={() => setOpen(!open)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 0", borderTop: `1px solid ${C.line2}`, borderBottom: `1px solid ${C.line2}`, cursor: "pointer" }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Then 4 more to race day</div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>Marathon · Sun Apr 11</div>
        </div>
        <span style={{ color: C.accent, fontSize: 18 }}>{open ? "↑" : "↓"}</span>
      </div>
      {open && LADDER.slice(2).map((m) => (
        <div key={m.title} style={{ padding: "13px 0", borderBottom: `1px solid ${C.line}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14 }}>
            <span style={{ color: C.ink3 }}>{m.title}</span>
            <Mono style={{ fontSize: 12, color: C.muted, whiteSpace: "nowrap" }}>{m.when}</Mono>
          </div>
          {m.note && <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.45, marginTop: 6 }}>{m.note}</div>}
        </div>
      ))}
    </Screen>
  );
}

// ── First month ──────────────────────────────────────────────────────────────
// n × min = weekday sessions. long = Saturday long run in minutes, on its own allowance.
const RAMP = [
  { label: "W1", dates: "Nov 30", n: 2, min: 25, long: 60, longText: "1 h 00" },
  { label: "W2", dates: "Dec 7", n: 2, min: 30, long: 70, longText: "1 h 10" },
  { label: "W3", dates: "Dec 14", n: 2, min: 40, long: 80, longText: "≤1 h 20" },
  { label: "W4", dates: "Dec 21", n: 2, min: 45, long: 82, longText: "≤1 h 22" },
  { label: "W5+", dates: "Dec 28", n: 3, min: 45, long: 90, longText: "≤1 h 30" },
];
const NOW = 2;

function RampBars() {
  const [sel, setSel] = useState(0);
  const why = [
    "Easy on purpose. The only job in week 1 was to turn up three times.",
    "Same three slots. Weekdays 5 minutes longer, the long run 10.",
    "You are here. 40-minute weekdays, long run today. 2 of 3 done.",
    "Full 45-minute weekdays. The long run barely moves, so only one thing changes at a time.",
    "Your full commitment: 3 × 45 plus the long run, which grows toward 2 h 30. Milestone dates assume this.",
  ];
  return (
    <Screen>
      <Head kicker="First month · week 3" title="You start small. You finish at 3 × 45 + a long run." />
      <div style={{ display: "flex", gap: 10, alignItems: "flex-end", height: 260 }}>
        {RAMP.map((w, i) => {
          const seg = (minutes: number, color: string): CSSProperties => ({ height: minutes, borderRadius: 10, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: mono, fontSize: 11, fontWeight: 700, background: i < NOW ? hexA(color, 0.3) : i === NOW ? color : "transparent", color: i === NOW ? C.screen : C.ink, border: i > NOW ? `1.5px dashed ${hexA(color, 0.5)}` : "none", outline: sel === i ? `2px solid ${C.ink}` : "none", outlineOffset: 1 });
          return (
            <div key={w.label} onClick={() => setSel(i)} style={{ flex: 1, cursor: "pointer", textAlign: "center" }}>
              <Mono style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.mint, marginBottom: 6 }}>{w.longText}</Mono>
              <div style={seg(w.long, C.mint)} />
              <div style={{ ...seg(w.n * w.min, C.accent), marginTop: 4 }}>{w.n}×{w.min}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
        {RAMP.map((w, i) => (
          <div key={w.label} style={{ flex: 1, textAlign: "center", fontFamily: mono, fontSize: 11, color: i === NOW ? C.accent : C.muted }}>{w.label}{i < NOW ? " ✓" : ""}</div>
        ))}
      </div>
      <div style={{ fontSize: 11, color: C.muted, marginTop: 8, textAlign: "center" }}><span style={{ color: C.mint }}>■ Saturday long run</span> · <span style={{ color: C.accent }}>■ weekday minutes</span></div>
      <Card style={{ marginTop: 22 }}>
        <Mono style={{ fontSize: 12, color: C.accent }}>{RAMP[sel].label} · {RAMP[sel].n} × {RAMP[sel].min} min + long run {RAMP[sel].longText} · from {RAMP[sel].dates}</Mono>
        <div style={{ fontSize: 15, lineHeight: 1.5, marginTop: 8 }}>{why[sel]}</div>
      </Card>
    </Screen>
  );
}

function RampCalendar() {
  return (
    <Screen>
      <Head kicker="First month" title="Same days, a little longer each week" sub="The habit comes first. Volume follows." />
      <div style={{ display: "grid", gridTemplateColumns: "36px repeat(7, 1fr)", gap: 5, alignItems: "center", fontFamily: mono, fontSize: 11 }}>
        <span />
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} style={{ textAlign: "center", color: C.muted }}>{d}</span>)}
        {RAMP.map((w, wi) => [
          <span key={w.label} style={{ color: wi === NOW ? C.accent : C.muted, fontWeight: 700 }}>{w.label}</span>,
          ...Array.from({ length: 7 }, (_, d) => {
            const session = d === 1 || d === 3 || d === 5;
            const done = session && (wi < NOW || (wi === NOW && d < 5));
            const today = wi === NOW && d === 5;
            const long = d === 5;
            const color = long ? C.mint : C.accent;
            return (
              <div key={`${w.label}-${d}`} style={{ height: 44, borderRadius: 9, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, background: done ? color : session ? "transparent" : C.inner, color: done ? C.screen : long ? C.mint : C.sub, border: today ? `2px solid ${C.accent}` : session && !done ? `1.5px dashed ${C.line2}` : "none" }}>
                {long ? `${Math.floor(w.long / 60)}:${String(w.long % 60).padStart(2, "0")}` : session ? w.min : ""}
              </div>
            );
          }),
        ])}
      </div>
      <div style={{ fontSize: 12, color: C.muted, marginTop: 12, lineHeight: 1.5 }}>Tue and Thu are minutes. <span style={{ color: C.mint }}>Sat is the long run</span>, hours:minutes, with its own time limit; from W3 they are upper limits. Filled is done, outlined is today.</div>
      <div style={{ fontSize: 14, color: C.ink3, lineHeight: 1.55, margin: "24px 0 16px" }}>From Dec 28 you add a 4th day: a third 45-minute weekday. That is what you signed up for, and what your milestone dates assume.</div>
      <PrimaryButton>Pick the 4th day</PrimaryButton>
    </Screen>
  );
}

function RampContract() {
  return (
    <Screen>
      <div style={{ paddingTop: 20 }}>
        <Kicker>Why week 1 looked easy</Kicker>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.8px", lineHeight: 1.15, marginTop: 12 }}>You offered 3 × 45 + a long run. I started you at 2 × 25 + 1 h.</div>
        <div style={{ fontSize: 15, color: C.ink3, lineHeight: 1.6, marginTop: 16 }}>The first weeks decide who is still training in a year. So the job is showing up, not proving anything.</div>
      </div>
      <div style={{ margin: "26px 0" }}>
        {RAMP.map((w, i) => (
          <div key={w.label} style={{ display: "flex", alignItems: "center", padding: "11px 0", borderTop: `1px solid ${C.line}`, fontFamily: mono, fontSize: 14 }}>
            <span style={{ width: 52, color: C.muted }}>{w.label}</span>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontWeight: 700, color: i === NOW ? C.accent : i < NOW ? C.sub : C.ink }}>{w.n} × {w.min} min</span>
              <span style={{ display: "block", fontSize: 12, color: C.mint, marginTop: 3 }}>+ long run {w.longText}</span>
            </span>
            <span style={{ fontSize: 12, color: i === NOW ? C.accent : C.muted }}>{i < NOW ? "✓ done" : i === NOW ? "this week" : w.dates}</span>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.6 }}>
        <span style={{ color: C.ink, fontWeight: 600 }}>Your part:</span> turn up. A short session counts.<br />
        <span style={{ color: C.ink, fontWeight: 600 }}>My part:</span> tell you straight if the race date slips out of reach.
      </div>
    </Screen>
  );
}

// ── This week ────────────────────────────────────────────────────────────────
const BACKUP = "Sun 18:00, 20 min";
const SESSIONS = [
  { day: 1, when: "Tue 07:00", where: "home", title: "Easy run", detail: "40 min, conversational pace", done: true },
  { day: 3, when: "Thu 07:00", where: "home", title: "Pull-ups + dips", detail: "40 min, toward your muscle-up", done: true },
  { day: 5, when: "Sat 09:00", where: "park", title: "Long run", detail: "Easy, up to 13.2 km · about 1 h 20", done: false },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PROTEIN = [105, 128, 98, 126, 103]; // avg 112
const SLEEP = [6.5, 7.6, 6.4, 7.2, 6.8]; // avg 6.9

const CapNote = () => (
  <div style={{ fontSize: 12, color: C.orange, lineHeight: 1.45, marginTop: 6 }}>13.2 km cap: 10% over your longest run in 30 days (12 km). Bigger jumps raise injury risk.</div>
);

function WeekAgenda() {
  return (
    <Screen tabs>
      <Head kicker="Week 3 · Dec 14 – 20" title="2 of 3 done. Long run today." />
      <div style={{ display: "flex", gap: 24, marginBottom: 14 }}>
        {([["Protein", "112", "/ 125 g", 90, C.orange], ["Sleep", "6.9", "/ 7.5 h", 92, C.blue]] as const).map(([label, v, of, p, c]) => (
          <div key={label} style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: C.sub }}>{label}, daily avg</div>
            <Mono style={{ display: "block", fontSize: 22, fontWeight: 700, margin: "4px 0 8px" }}>{v}<span style={{ fontSize: 12, color: C.muted }}> {of}</span></Mono>
            <Bar pct={p} color={c} />
          </div>
        ))}
      </div>
      <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.5, marginBottom: 10 }}>Sleep is the gap: 36 min a night short. In bed by 23:00 tonight.</div>
      {DAYS.map((d, i) => {
        const s = SESSIONS.find((x) => x.day === i);
        const today = i === 5;
        return (
          <div key={d} style={{ display: "flex", gap: 14, padding: s ? "14px 0" : "9px 0", borderTop: `1px solid ${C.line}` }}>
            <div style={{ width: 36, fontFamily: mono, fontSize: 13, fontWeight: 700, color: today ? C.accent : s ? C.ink3 : C.muted }}>{d}</div>
            {s ? (
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{s.title}</span>
                  <span style={{ color: s.done ? C.mint : C.accent, fontSize: 13, fontWeight: 700 }}>{s.done ? "✓" : "Today"}</span>
                </div>
                <Mono style={{ display: "block", fontSize: 11.5, color: C.sub, marginTop: 4 }}>{s.when} · {s.where}</Mono>
                <div style={{ fontSize: 13, color: C.ink3, marginTop: 4 }}>{s.detail}</div>
                {today && <CapNote />}
                {!s.done && <Mono style={{ display: "block", fontSize: 11.5, color: C.accent, marginTop: 8 }}>If missed → {BACKUP}</Mono>}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: C.muted }}>{i === 6 ? `Rest. Backup 18:00, 20 min, if needed` : "Rest"}</div>
            )}
          </div>
        );
      })}
    </Screen>
  );
}

function WeekGrid() {
  const [day, setDay] = useState(5);
  const s = SESSIONS.find((x) => x.day === day);
  const rows = [
    { name: "Train", target: "3 sessions", color: C.accent, cell: (i: number) => { const x = SESSIONS.find((q) => q.day === i); return x ? { text: x.done ? "✓" : "○", hit: x.done } : { text: "", hit: false }; } },
    { name: "Protein", target: "125 g", color: C.orange, cell: (i: number) => ({ text: PROTEIN[i] ? String(PROTEIN[i]) : "", hit: PROTEIN[i] >= 125 }) },
    { name: "Sleep", target: "7.5 h · bed 23:00", color: C.blue, cell: (i: number) => ({ text: SLEEP[i] ? SLEEP[i].toFixed(1) : "", hit: SLEEP[i] >= 7.5 }) },
  ];
  return (
    <Screen tabs>
      <Head kicker="Week 3 · Dec 14 – 20" title="Three things, seven days" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, fontFamily: mono }}>
        {DAYS.map((d, i) => (
          <div key={d} onClick={() => setDay(i)} style={{ textAlign: "center", fontSize: 11, fontWeight: 700, padding: "6px 0", borderRadius: 8, cursor: "pointer", background: day === i ? C.card : "transparent", color: i === 5 ? C.accent : day === i ? C.ink : C.muted }}>{d}</div>
        ))}
        {rows.map((r) => [
          <div key={r.name} style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", margin: "16px 0 4px" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: r.color }}>{r.name}</span>
            <span style={{ fontSize: 11, color: C.muted }}>{r.target}</span>
          </div>,
          ...DAYS.map((d, i) => {
            const c = r.cell(i);
            return (
              <div key={r.name + d} onClick={() => setDay(i)} style={{ height: 40, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, cursor: "pointer", background: c.hit ? hexA(r.color, 0.22) : C.inner, color: c.hit ? r.color : C.sub }}>{c.text}</div>
            );
          }),
        ])}
      </div>
      <Card style={{ marginTop: 22 }}>
        {s ? (
          <>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{s.title}{s.done && <span style={{ color: C.mint }}> ✓</span>}</div>
            <Mono style={{ display: "block", fontSize: 12, color: C.accent, marginTop: 6 }}>{s.when} · {s.where}</Mono>
            <div style={{ fontSize: 13, color: C.ink3, marginTop: 6 }}>{s.detail}</div>
            {day === 5 && <CapNote />}
            <div style={{ fontSize: 13, color: C.sub, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.line}` }}>If you miss it: <Mono style={{ color: C.ink }}>{BACKUP}</Mono></div>
          </>
        ) : (
          <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.5 }}>No session. {day === 6 ? `The ${BACKUP} backup lives here.` : "Rest is part of the plan."} Protein 125 g, bed by 23:00.</div>
        )}
      </Card>
      <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.5, marginTop: 16 }}>Averages so far: protein 112 g, sleep 6.9 h. Both under target.</div>
    </Screen>
  );
}

function WeekCards() {
  const [flipped, setFlipped] = useState<number | null>(null);
  return (
    <Screen tabs>
      <Head kicker="Week 3 · 2 of 3 done" title="Your if-then plan" sub="Swipe for each session. Tap a card for its backup." />
      {/* row-reverse + reversed list opens on today's card without scroll-on-mount code */}
      <div style={{ display: "flex", flexDirection: "row-reverse", gap: 12, overflowX: "auto", scrollSnapType: "x mandatory", margin: "0 -20px", padding: "0 20px 4px" }}>
        {[...SESSIONS].reverse().map((s) => {
          const back = flipped === s.day;
          return (
            <div key={s.title} onClick={() => setFlipped(back ? null : s.day)} style={{ flex: "0 0 300px", scrollSnapAlign: "center", height: 330, borderRadius: 24, padding: 22, boxSizing: "border-box", cursor: "pointer", display: "flex", flexDirection: "column", background: back ? hexA(C.accent, 0.12) : C.card, border: `1px solid ${back || !s.done ? hexA(C.accent, 0.4) : C.line2}` }}>
              <Mono style={{ fontSize: 12, color: C.muted, textTransform: "uppercase", letterSpacing: 1 }}>{back ? "If you miss it" : s.done ? "✓ done" : "Today"}</Mono>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <Mono style={{ fontSize: 34, fontWeight: 700, color: C.accent }}>{back ? "Sun 18:00" : s.when}</Mono>
                <div style={{ fontSize: 15, color: C.sub, marginTop: 4 }}>{back ? "20 minutes" : `at the ${s.where === "home" ? "house" : s.where}`}</div>
                <div style={{ fontSize: 22, fontWeight: 700, marginTop: 24 }}>{back ? "A short one still counts" : s.title}</div>
                {!back && <div style={{ fontSize: 13, color: C.ink3, marginTop: 6 }}>{s.detail}</div>}
                {!back && s.day === 5 && <CapNote />}
              </div>
              <span style={{ fontSize: 13, color: C.accent, fontWeight: 700 }}>{back ? "← Main slot" : "Backup →"}</span>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 26 }}>
        {([["Protein", "125 g a day", "avg 112 g", C.orange], ["Sleep", "7.5 h, bed 23:00", "avg 6.9 h", C.blue]] as const).map(([n, target, avg, c]) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderTop: `1px solid ${C.line}` }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: c }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{n}</div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{target}</div>
            </div>
            <Mono style={{ fontSize: 13, color: C.ink3 }}>{avg}</Mono>
          </div>
        ))}
      </div>
    </Screen>
  );
}

export const screens: MockScreen[] = [
  {
    id: "plan-milestones",
    title: "Plan overview: milestones",
    why: "Show the road from today to Apr 11 as honest date ranges, with the first win close enough to care about.",
    frame: "phone",
    variants: [
      { name: "Trail ladder", note: "Vertical rail with the current step opened up; easiest to read, but ranges are only text.", render: () => <MilestoneTrail /> },
      { name: "Range timeline", note: "Each milestone is a bar across the months, so uncertainty and spacing are visible; denser, tap for detail.", render: () => <MilestoneTimeline /> },
      { name: "Next win hero", note: "One big target with the rest folded away; most motivating, weakest sense of the whole road.", render: () => <MilestoneHero /> },
    ],
  },
  {
    id: "plan-first-month",
    title: "First month: consistency ramp",
    why: "Explain why week 1 is below the commitment, so an easy start reads as the plan and not as a weak plan.",
    frame: "phone",
    variants: [
      { name: "Stepped minutes", note: "Bars make the climb obvious and each tap gives one sentence of reasoning; says little about which days.", render: () => <RampBars /> },
      { name: "Calendar grid", note: "Shows the same days repeating and the 4th day arriving; reasoning gets the least room.", render: () => <RampCalendar /> },
      { name: "Coach's deal", note: "The coach explains it in its own voice with a two-sided promise; most personal, most reading.", render: () => <RampContract /> },
    ],
  },
  {
    id: "plan-week",
    title: "This week",
    why: "Give every session a when, where and backup, and keep protein and sleep in the same view as training.",
    frame: "phone",
    variants: [
      { name: "Day agenda", note: "Familiar list with today expanded; nutrition and sleep are only weekly averages.", render: () => <WeekAgenda /> },
      { name: "Pillar grid", note: "Three pillars across seven days show where the week is thin; session detail needs a tap.", render: () => <WeekGrid /> },
      { name: "If-then cards", note: "One session per card with the backup on the back; strongest if-then framing, but the backup is hidden until tapped.", render: () => <WeekCards /> },
    ],
  },
];
