// Review & rewards mocks: session-end reveal, weekly review, self-league (docs/HABIT.md §1, §4).
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { C, mono, hexA } from "../../theme";
import { Card, PrimaryButton, Chip, Kicker } from "../../components/ui";
import { ProgressRing } from "../../viz/ProgressRing";
import type { MockScreen } from "../kit";

// ── shared bits ──────────────────────────────────────────────────────────────
const CSS = `
@keyframes rvIn { from { opacity: 0; transform: translateY(18px) scale(.97) } to { opacity: 1; transform: none } }
@keyframes rvPop { 0% { opacity: 0; transform: scale(.3) } 70% { opacity: 1; transform: scale(1.18) } 100% { opacity: 1; transform: scale(1) } }
@keyframes rvFill { from { width: var(--from) } to { width: var(--to) } }
@keyframes rvUp { from { transform: translate(var(--dx), var(--dy)) } to { transform: translate(0, 0) } }
@media (prefers-reduced-motion: reduce) { .rv { animation-duration: 1ms !important; animation-delay: 0ms !important } }
`;

const anim = (name: string, delay: number, dur = 0.45): CSSProperties => ({ animation: `${name} ${dur}s cubic-bezier(.2,.9,.3,1.2) ${delay}s both` });
const In = ({ d, children, style }: { d: number; children: ReactNode; style?: CSSProperties }) => (
  <div className="rv" style={{ ...anim("rvIn", d), ...style }}>{children}</div>
);

const page: CSSProperties = { minHeight: "100%", boxSizing: "border-box", padding: "54px 20px 28px", display: "flex", flexDirection: "column", color: C.ink };
const big = (size: number, color: string = C.ink): CSSProperties => ({ fontFamily: mono, fontSize: size, fontWeight: 700, color, letterSpacing: "-1px", lineHeight: 1 });
const small: CSSProperties = { fontSize: 13, color: C.sub, lineHeight: 1.45 };
const row: CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 };

function useCount(to: number, delay: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay * 1000;
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / 700));
      setV(to * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return v;
}

const clock = (sec: number) => {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
function WeekStrip({ d = 0 }: { d?: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      {DAYS.map((l, i) => {
        const done = i === 1 || i === 3 || i === 5;
        const today = i === 5;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <span style={{ fontFamily: mono, fontSize: 11, color: today ? C.accent : C.muted }}>{l}</span>
            <span
              className="rv"
              style={{
                width: 28, height: 28, borderRadius: 14, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 13, fontWeight: 700, color: "#0a0b0d", background: done ? (today ? C.accent : C.mint) : "transparent",
                border: done ? "none" : `1.5px solid ${C.line2}`, ...(today ? anim("rvPop", d) : {}),
              }}
            >
              {done ? "✓" : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Milestone bar: 6 km intake baseline → 16 km. `from`/`to` in km. */
function Milestone({ from = 12, to = 12.4, d = 0 }: { from?: number; to?: number; d?: number }) {
  const pct = (km: number) => `${((km - 6) / 10) * 100}%`;
  return (
    <div>
      <div style={{ height: 8, borderRadius: 4, background: "rgba(255,255,255,0.09)", overflow: "hidden" }}>
        <div className="rv" style={{ height: "100%", background: C.accent, borderRadius: 4, width: pct(to), ["--from" as string]: pct(from), ["--to" as string]: pct(to), animation: `rvFill .9s ease ${d}s both` }} />
      </div>
      <div style={{ ...row, marginTop: 7, fontFamily: mono, fontSize: 11, color: C.muted }}>
        <span>6 km at intake</span>
        <span style={{ color: C.ink }}>{to} km</span>
        <span>16 km</span>
      </div>
    </div>
  );
}

const COACH_END = "First time past 12 km, and all 3 sessions done this week. Your next long run tops out at 13.6 km, about 1 h 22. Sleep is the gap: 6.9 h against 7.5.";

function Coach({ children }: { children: ReactNode }) {
  return (
    <div style={{ borderLeft: `2px solid ${C.accent}`, paddingLeft: 13 }}>
      <Kicker>Coach</Kicker>
      <div style={{ fontSize: 15, lineHeight: 1.5, color: C.ink2, marginTop: 6 }}>{children}</div>
    </div>
  );
}

// ── 1. Session end ───────────────────────────────────────────────────────────
/** Mock-only: "Done" replays the reveal. */
function Replay({ render }: { render: (again: () => void) => ReactNode }) {
  const [n, setN] = useState(0);
  return <div key={n} style={{ height: "100%" }}>{render(() => setN(n + 1))}</div>;
}

function EndStacked({ again }: { again: () => void }) {
  const km = useCount(12.4, 0.2);
  const sec = useCount(4360, 0.2);
  return (
    <div style={{ ...page, gap: 12 }}>
      <In d={0}>
        <Kicker>Long run · Sat Dec 19</Kicker>
        <div style={{ ...big(64), marginTop: 12 }}>{km.toFixed(1)}<span style={{ fontSize: 22, color: C.sub }}> km</span></div>
        <div style={{ display: "flex", gap: 24, marginTop: 10, fontFamily: mono, fontSize: 17 }}>
          <span>{clock(sec)} <span style={{ fontSize: 11, color: C.muted }}>time</span></span>
          <span>5:51 <span style={{ fontSize: 11, color: C.muted }}>/km</span></span>
        </div>
      </In>
      <In d={0.7}>
        <Card glow={C.accent} style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span className="rv" style={{ width: 40, height: 40, borderRadius: 20, background: C.accent, color: "#0a0b0d", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, ...anim("rvPop", 0.95) }}>★</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Longest run yet</div>
            <div style={small}>12.4 km, up from 12.0 km</div>
          </div>
        </Card>
      </In>
      <In d={1.5}>
        <Card>
          <div style={{ ...row, marginBottom: 14 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>
              <span style={{ fontFamily: mono, color: C.muted }}>11 → </span>
              <span className="rv" style={{ display: "inline-block", ...big(30, C.orange), ...anim("rvPop", 1.9) }}>12</span> plan days
            </div>
            <span style={{ fontSize: 12, color: C.muted }}>2 to 14</span>
          </div>
          <WeekStrip d={1.9} />
        </Card>
      </In>
      <In d={2.3}>
        <Card>
          <div style={{ ...row, alignItems: "center", marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Long run 16 km ≈ 1 h 35</div>
              <div style={small}>Expected Jan 24 to Feb 7</div>
            </div>
            <div style={{ position: "relative", width: 52, height: 52 }}>
              <ProgressRing pct={100} color={C.mint} size={52} strokeWidth={5} />
              <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...big(13) }}>3/3</span>
            </div>
          </div>
          <Milestone d={2.6} />
        </Card>
      </In>
      <In d={2.9} style={{ padding: "4px 2px" }}><Coach>{COACH_END}</Coach></In>
      <In d={3.2} style={{ marginTop: "auto" }}><PrimaryButton onClick={again}>Done</PrimaryButton></In>
    </div>
  );
}

function EndBeats({ again }: { again: () => void }) {
  const [i, setI] = useState(0);
  const last = i === 3;
  const beats: { kicker: string; wash: string; body: ReactNode }[] = [
    {
      kicker: "The work", wash: C.blue,
      body: (
        <>
          <In d={0.05}><div style={big(92)}>12.4</div><div style={{ fontSize: 22, color: C.sub, marginTop: 4 }}>kilometres</div></In>
          <In d={0.35} style={{ marginTop: 36, fontFamily: mono, fontSize: 22 }}>1:12:40 <span style={{ color: C.muted }}>·</span> 5:51 /km</In>
        </>
      ),
    },
    {
      kicker: "Record", wash: C.accent,
      body: (
        <>
          <div className="rv" style={{ ...big(96, C.accent), ...anim("rvPop", 0.05, 0.6) }}>★</div>
          <In d={0.3} style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-1px", marginTop: 18 }}>Your longest run</In>
          <In d={0.5} style={{ ...small, fontSize: 16, marginTop: 8 }}>12.4 km. The old mark was 12.0 km.</In>
        </>
      ),
    },
    {
      kicker: "Streak", wash: C.orange,
      body: (
        <>
          <div className="rv" style={{ ...big(120, C.orange), ...anim("rvPop", 0.15, 0.6) }}>12</div>
          <div style={{ fontSize: 22, color: C.sub, marginBottom: 36 }}>plan days in a row</div>
          <div style={{ width: "100%" }}><WeekStrip d={0.5} /></div>
        </>
      ),
    },
    {
      kicker: "Progress", wash: C.mint,
      body: (
        <div style={{ width: "100%", textAlign: "left" }}>
          <div style={big(56, C.mint)}>3/3</div>
          <div style={{ ...small, fontSize: 16, margin: "6px 0 36px" }}>planned sessions this week</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Toward a 16 km long run ≈ 1 h 35</div>
          <Milestone d={0.3} />
          <In d={0.8} style={{ marginTop: 36 }}><Coach>{COACH_END}</Coach></In>
        </div>
      ),
    },
  ];
  const b = beats[i];
  return (
    <div
      onClick={() => !last && setI(i + 1)}
      style={{ ...page, height: "100%", cursor: last ? "default" : "pointer", background: `radial-gradient(120% 70% at 50% 40%, ${hexA(b.wash, 0.13)}, transparent)` }}
    >
      <div style={{ display: "flex", gap: 5 }}>
        {beats.map((_, n) => <span key={n} style={{ flex: 1, height: 3, borderRadius: 2, background: n <= i ? C.ink : "rgba(255,255,255,0.15)" }} />)}
      </div>
      <div style={{ marginTop: 18, textAlign: "center" }}><Kicker>{b.kicker}</Kicker></div>
      <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>{b.body}</div>
      {last
        ? <PrimaryButton onClick={again}>Done</PrimaryButton>
        : <div style={{ textAlign: "center", fontFamily: mono, fontSize: 11, color: C.muted, padding: 16 }}>tap to continue →</div>}
    </div>
  );
}

function ReceiptRow({ d, label, value, sub, color }: { d: number; label: string; value: ReactNode; sub?: string; color?: string }) {
  return (
    <In d={d} style={{ ...row, padding: "14px 0", borderBottom: `1px dashed ${C.line2}` }}>
      <span style={{ fontSize: 14, color: C.sub }}>{label}</span>
      <span style={{ textAlign: "right" }}>
        <span style={{ fontFamily: mono, fontSize: 16, fontWeight: 700, color: color ?? C.ink }}>{value}</span>
        {sub && <div style={{ fontSize: 11, color: C.muted, marginTop: 3, fontFamily: mono }}>{sub}</div>}
      </span>
    </In>
  );
}

function EndReceipt({ again }: { again: () => void }) {
  return (
    <div style={{ ...page, padding: "54px 26px 28px" }}>
      <In d={0}>
        <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.5px" }}>Long run, done</div>
        <div style={{ fontFamily: mono, fontSize: 11, color: C.muted, marginTop: 4, paddingBottom: 14, borderBottom: `1px solid ${C.line2}` }}>SAT DEC 19 · 09:00 · PARK</div>
      </In>
      <ReceiptRow d={0.2} label="Distance" value="12.4 km" />
      <ReceiptRow d={0.3} label="Time" value="1:12:40" />
      <ReceiptRow d={0.4} label="Pace" value="5:51 /km" />
      <ReceiptRow d={0.7} label="★ Longest run" value="12.4 km" sub="was 12.0" color={C.accent} />
      <ReceiptRow d={1.0} label="Plan-day streak" value="11 → 12" />
      <ReceiptRow d={1.2} label="This week" value="3 / 3" sub="Tue ✓  Thu ✓  Sat ✓" color={C.mint} />
      <In d={1.5} style={{ padding: "18px 0" }}>
        <div style={{ ...row, fontSize: 14, marginBottom: 10 }}>
          <span style={{ color: C.sub }}>Milestone: long run 16 km ≈ 1 h 35</span>
          <span style={{ fontFamily: mono, fontSize: 11, color: C.muted }}>Jan 24 to Feb 7</span>
        </div>
        <Milestone d={1.8} />
      </In>
      <In d={2.1}><Coach>{COACH_END}</Coach></In>
      <In d={2.3} style={{ marginTop: "auto", paddingTop: 20 }}><PrimaryButton onClick={again}>Done</PrimaryButton></In>
    </div>
  );
}

// ── 2. Weekly review ─────────────────────────────────────────────────────────
const WINS = [
  { v: "12.4 km", l: "Longest run yet" },
  { v: "11 → 14", l: "Plan-day streak, past the 14-day mark" },
  { v: "4 of 7", l: "Days you hit 125 g protein" },
];
const PILLARS = [
  { name: "Exercise", actual: "3 of 3", plan: "sessions", pct: 100, color: C.mint },
  { name: "Protein", actual: "112 g", plan: "of 125 g a day", pct: 90, color: C.orange },
  { name: "Sleep", actual: "6.9 h", plan: "of 7.5 h a night", pct: 92, color: C.orange },
];
const NEXT = "Week 4: weekday sessions grow to 45 min; Saturday's long run goes up to 13.6 km, about 1 h 22 of your 2 h 30.";

function Pillars() {
  return (
    <>
      {PILLARS.map((p) => (
        <div key={p.name} style={{ padding: "11px 0" }}>
          <div style={{ ...row, marginBottom: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</span>
            <span style={{ fontFamily: mono, fontSize: 13 }}>{p.actual} <span style={{ color: C.muted }}>{p.plan}</span></span>
          </div>
          <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)" }}>
            <div style={{ height: "100%", width: `${p.pct}%`, borderRadius: 3, background: p.color }} />
          </div>
        </div>
      ))}
    </>
  );
}

function Wins({ size = 22 }: { size?: number }) {
  return (
    <>
      {WINS.map((w, i) => (
        <div key={w.l} style={{ padding: "12px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
          <div style={big(size, i === 0 ? C.accent : C.ink)}>{w.v}</div>
          <div style={{ ...small, marginTop: 5 }}>{w.l}</div>
        </div>
      ))}
    </>
  );
}

function WeeklyStory() {
  const [i, setI] = useState(0);
  const cards: { kicker: string; title: string; body: ReactNode }[] = [
    { kicker: "Wins", title: "A week that counted", body: <Wins size={40} /> },
    { kicker: "Plan vs. actual", title: "Training landed. Food and sleep ran a bit short.", body: <Pillars /> },
    {
      kicker: "Milestone", title: "On track for a 16 km long run",
      body: (
        <>
          <Milestone from={6} />
          <div style={{ ...small, marginTop: 22 }}>Expected between Jan 24 and Feb 7, if you keep the plan. The April 11 marathon stays the target.</div>
        </>
      ),
    },
    {
      kicker: "Next week", title: NEXT,
      body: <div style={small}>Tue 07:00 and Thu 07:00 at home, Sat 09:00 at the park. Backup: Sun 18:00, 20 min.</div>,
    },
  ];
  const c = cards[i];
  const last = i === cards.length - 1;
  return (
    <div style={{ ...page, height: "100%" }}>
      <div style={{ display: "flex", gap: 5 }}>
        {cards.map((_, n) => <span key={n} style={{ flex: 1, height: 3, borderRadius: 2, background: n <= i ? C.accent : "rgba(255,255,255,0.15)" }} />)}
      </div>
      <div key={i} className="rv" style={{ flex: 1, paddingTop: 40, ...anim("rvIn", 0) }} onClick={() => !last && setI(i + 1)}>
        <Kicker>{c.kicker}</Kicker>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-1px", lineHeight: 1.15, margin: "10px 0 30px" }}>{c.title}</div>
        {c.body}
      </div>
      <PrimaryButton onClick={() => setI(last ? 0 : i + 1)}>{last ? "Start the week" : "Next"}</PrimaryButton>
    </div>
  );
}

function WeeklyLetter() {
  const n = (t: string, color: string = C.accent) => <span style={{ fontFamily: mono, fontWeight: 700, color }}>{t}</span>;
  const p: CSSProperties = { fontSize: 17, lineHeight: 1.65, color: C.ink2, margin: "0 0 18px" };
  return (
    <div style={{ ...page, padding: "54px 28px 28px" }}>
      <Kicker>Mon Dec 21 · from your coach</Kicker>
      <h3 style={{ fontSize: 28, letterSpacing: "-1px", margin: "14px 0 22px" }}>Alex, that was your longest run.</h3>
      <p style={p}>You ran {n("12.4 km")} on Saturday. At intake it was {n("6", C.ink)}. Your streak went from 11 to {n("14")} plan days, and you hit your protein target on {n("4 days")}.</p>
      <p style={p}>You did all {n("3 of 3")} sessions. Protein averaged {n("112 g", C.orange)} against 125, and sleep {n("6.9 h", C.orange)} against 7.5. The fourth training day starts Dec 28, and short nights will show up there first. Be in bed by 23:00.</p>
      <p style={p}>The 16 km milestone (≈ 1 h 35) is <b>on track</b> for Jan 24 to Feb 7.</p>
      <div style={{ borderTop: `1px solid ${C.line2}`, paddingTop: 18, marginBottom: 24 }}>
        <Kicker>Next week</Kicker>
        <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.45, marginTop: 8 }}>{NEXT}</div>
      </div>
      <div style={{ marginTop: "auto" }}><PrimaryButton>Start the week</PrimaryButton></div>
    </div>
  );
}

function WeeklyVerdict() {
  return (
    <div style={{ ...page, gap: 22 }}>
      <div>
        <Kicker>Week of Dec 14</Kicker>
        <div style={{ ...big(46, C.mint), fontFamily: "inherit", marginTop: 12 }}>On track</div>
        <div style={{ ...small, fontSize: 15, marginTop: 8, marginBottom: 18 }}>16 km long run (≈ 1 h 35), expected Jan 24 to Feb 7.</div>
        <Milestone from={6} />
      </div>
      <Card style={{ padding: "4px 16px" }}><Wins /></Card>
      <div><Pillars /></div>
      <div>
        <Kicker>Next week</Kicker>
        <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.45, marginTop: 8 }}>{NEXT}</div>
      </div>
      <PrimaryButton>Start the week</PrimaryButton>
    </div>
  );
}

// ── 3. League ────────────────────────────────────────────────────────────────
const TIERS = ["Trailhead", "Switchback", "Ridge", "Summit", "Peak"];
const PAST = [
  { w: "Oct 19", p: 22 }, { w: "Oct 26", p: 31 }, { w: "Nov 2", p: 14 }, { w: "Nov 9", p: 26 },
  { w: "Nov 16", p: 19 }, { w: "Nov 23", p: 41 }, { w: "Nov 30", p: 38 }, { w: "Dec 7", p: 49 },
];
const ranked = (now: number) => [...PAST, { w: "This week", p: now }].sort((a, b) => b.p - a.p);

type When = "week" | "monday";
const LEAGUE: Record<When, { pts: number; rank: string; tier: number; line: string }> = {
  week: { pts: 28, rank: "5th of 9", tier: 1, line: "Today's long run takes you to 38, level with Nov 30. One protein day more puts you in the top 3." },
  monday: { pts: 47, rank: "2nd of 9", tier: 2, line: "Three planned sessions did most of it. Short nights still cost you points." },
};
const TARGET = "This week: 3 sessions and 6 target days make 42 points, enough for the top 3.";

function WhenPicker({ when, set }: { when: When; set: (w: When) => void }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <Chip active={when === "week"} onClick={() => set("week")}>Saturday, in week</Chip>
      <Chip active={when === "monday"} onClick={() => set("monday")}>Monday result</Chip>
    </div>
  );
}

function WeekList({ pts }: { pts: number }) {
  const list = ranked(pts);
  const cut = (label: string, color: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: mono, fontSize: 10, color, letterSpacing: 1, textTransform: "uppercase", padding: "3px 0" }}>
      <span style={{ flex: 1, height: 1, background: hexA(color, 0.4) }} />{label}<span style={{ flex: 1, height: 1, background: hexA(color, 0.4) }} />
    </div>
  );
  return (
    <div>
      {list.map((x, i) => {
        const me = x.w === "This week";
        return (
          <div key={x.w}>
            {i === 3 && cut("top 3 move up", C.accent)}
            {i === 6 && cut("bottom 3 move down", C.orange)}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 12, background: me ? hexA(C.accent, 0.14) : "transparent" }}>
              <span style={{ width: 16, fontFamily: mono, fontSize: 12, color: C.muted }}>{i + 1}</span>
              <span style={{ flex: 1, fontSize: 14, fontWeight: me ? 700 : 500, color: me ? C.ink : C.ink3 }}>{me ? x.w : `Week of ${x.w}`}</span>
              <span style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: me ? C.accent : C.ink3 }}>{x.p}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LeagueList() {
  const [when, set] = useState<When>("monday");
  const s = LEAGUE[when];
  return (
    <div style={{ ...page, gap: 18 }}>
      <WhenPicker when={when} set={set} />
      <div key={when} className="rv" style={anim("rvIn", 0)}>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-1px" }}>{when === "monday" ? "Moved up to Ridge" : "Switchback · 5th of 9"}</div>
        <div style={{ ...small, marginTop: 6 }}>{when === "monday" ? `The week of Dec 14 finished ${s.rank} with ${s.pts} points. ` : `${s.pts} points so far. `}{s.line}</div>
      </div>
      <WeekList pts={s.pts} />
      <div style={small}>{when === "monday" ? TARGET : "Points count only what the plan asked for. Extra sessions earn 0."}</div>
    </div>
  );
}

// Camp positions up the slope, bottom-left to summit.
const CAMPS: [number, number][] = [[40, 300], [110, 244], [176, 178], [244, 112], [310, 36]];

function LeagueMountain() {
  const [when, set] = useState<When>("monday");
  const s = LEAGUE[when];
  const [x, y] = CAMPS[s.tier];
  const list = ranked(s.pts);
  return (
    <div style={{ ...page, gap: 18 }}>
      <WhenPicker when={when} set={set} />
      <div>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-1px" }}>{when === "monday" ? "Up to Ridge" : "On Switchback"}</div>
        <div style={{ ...small, marginTop: 6 }}>{s.rank} weeks, {s.pts} points. {s.line}</div>
      </div>
      <svg viewBox="0 0 350 330" width="100%" style={{ display: "block", flexShrink: 0, overflow: "visible" }}>
        <path d="M0 330 L40 300 L110 244 L176 178 L244 112 L310 36 L350 84 L350 330 Z" fill={hexA(C.accent, 0.06)} />
        <polyline points={CAMPS.map((c) => c.join(",")).join(" ")} fill="none" stroke={C.line2} strokeWidth={2} strokeDasharray="3 6" />
        <polyline points={CAMPS.slice(0, s.tier + 1).map((c) => c.join(",")).join(" ")} fill="none" stroke={C.accent} strokeWidth={3} />
        {CAMPS.map(([cx, cy], i) => (
          <g key={TIERS[i]}>
            <circle cx={cx} cy={cy} r={5} fill={i <= s.tier ? C.accent : C.card} stroke={i <= s.tier ? C.accent : C.muted} strokeWidth={1.5} />
            <text x={i === 4 ? cx - 12 : cx + 14} y={i === 4 ? cy + 2 : cy + 14} textAnchor={i === 4 ? "end" : "start"} fill={i === s.tier ? C.ink : C.muted} fontSize={13} fontWeight={i === s.tier ? 700 : 500}>{TIERS[i]}</text>
          </g>
        ))}
        <g key={when} className="rv" style={{ ["--dx" as string]: when === "monday" ? "-66px" : "0px", ["--dy" as string]: when === "monday" ? "66px" : "0px", animation: "rvUp 1.2s cubic-bezier(.3,.8,.3,1) .3s both" }}>
          <circle cx={x} cy={y} r={14} fill="none" stroke={C.accent} strokeWidth={2} />
          <text x={x - 20} y={y - 10} textAnchor="end" fill={C.accent} fontSize={12} fontFamily={mono} fontWeight={700}>YOU</text>
        </g>
      </svg>
      <div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 70 }}>
          {list.map((w, i) => (
            <div key={w.w} title={w.w} style={{ flex: 1, height: `${(w.p / 49) * 100}%`, borderRadius: 4, background: w.w === "This week" ? C.accent : i < 3 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.09)" }} />
          ))}
        </div>
        <div style={{ ...small, fontSize: 12, marginTop: 8 }}>Your 9 weeks, best first. Lime is this week; the brighter three move up.</div>
      </div>
      {when === "monday" && <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.45 }}>{TARGET}</div>}
    </div>
  );
}

function TierTicks({ tier }: { tier: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "flex-end", gap: 3, height: 22 }}>
      {TIERS.map((t, i) => <span key={t} style={{ width: 5, height: 6 + i * 4, borderRadius: 2, background: i <= tier ? C.accent : "rgba(255,255,255,0.14)" }} />)}
    </span>
  );
}

function LeagueRow({ label, tier, title, sub, onClick }: { label: string; tier: number; title: string; sub: string; onClick?: () => void }) {
  return (
    <div>
      <div style={{ marginBottom: 8 }}><Kicker>{label}</Kicker></div>
      <Card onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <TierTicks tier={tier} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
          <div style={{ ...small, fontSize: 12, marginTop: 2 }}>{sub}</div>
        </div>
        {onClick && <span style={{ color: C.muted }}>→</span>}
      </Card>
    </div>
  );
}

function LeagueCompact() {
  const [open, setOpen] = useState<When | null>(null);
  if (!open) {
    return (
      <div style={{ ...page, gap: 26 }}>
        <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.5px" }}>Row states</div>
        <LeagueRow label="During the week" tier={1} title="Switchback · 5th of 9" sub="28 points. Top 3 starts at 39." onClick={() => setOpen("week")} />
        <LeagueRow label="Monday" tier={2} title="Moved up to Ridge" sub="Dec 14 finished 2nd of 9 with 47." onClick={() => setOpen("monday")} />
        <LeagueRow label="Under 3 past weeks" tier={0} title="Trailhead · first month" sub="Any on-plan week moves you up." />
      </div>
    );
  }
  const s = LEAGUE[open];
  const earns: [string, string][] = open === "week"
    ? [["2 planned sessions", "20"], ["3 protein days", "6"], ["1 sleep night", "2"]]
    : [["3 planned sessions", "30"], ["Longest run record", "5"], ["4 protein days", "8"], ["2 sleep nights", "4"]];
  return (
    <div style={{ ...page, gap: 20 }}>
      <button onClick={() => setOpen(null)} aria-label="Back" style={{ alignSelf: "flex-start", width: 38, height: 38, borderRadius: 19, border: `1px solid ${C.line2}`, background: C.card, color: C.ink, fontSize: 16, cursor: "pointer" }}>←</button>
      <div style={{ ...row, alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.8px" }}>{TIERS[s.tier]}</div>
          <div style={small}>{s.rank} weeks</div>
        </div>
        <div style={big(52, C.accent)}>{s.pts}<span style={{ fontSize: 14, color: C.muted }}> pts</span></div>
      </div>
      <div style={{ ...small, color: C.ink2 }}>{s.line}</div>
      <div>
        {earns.map(([l, v]) => (
          <div key={l} style={{ ...row, padding: "9px 0", borderBottom: `1px solid ${C.line}`, fontSize: 14 }}>
            <span style={{ color: C.ink3 }}>{l}</span>
            <span style={{ fontFamily: mono, fontWeight: 700 }}>+{v}</span>
          </div>
        ))}
      </div>
      <WeekList pts={s.pts} />
    </div>
  );
}

// ── Screens ──────────────────────────────────────────────────────────────────
const withCss = (node: ReactNode) => <><style>{CSS}</style>{node}</>;

export const screens: MockScreen[] = [
  {
    id: "review-session-end",
    title: "Session complete",
    frame: "phone",
    why: "Make finishing feel earned in four seconds (work, record, streak, progress) and end on one honest coach line that points at what to do next.",
    variants: [
      { name: "Stacked reveal", note: "Four cards stagger in on one scroll; everything stays visible, but no single beat gets the whole stage. Done replays.", render: () => withCss(<Replay render={(again) => <EndStacked again={again} />} />) },
      { name: "Beat by beat", note: "One full screen per beat, tap to advance; the biggest payoff, at the cost of three extra taps every session.", render: () => withCss(<Replay render={(again) => <EndBeats again={again} />} />) },
      { name: "Receipt", note: "One dense, quiet ledger of the session; fast to scan and ages well, but records barely feel like an event.", render: () => withCss(<Replay render={(again) => <EndReceipt again={again} />} />) },
    ],
  },
  {
    id: "review-weekly",
    title: "Weekly review",
    frame: "phone",
    why: "Monday morning: wins first, then each pillar against plan, milestone status and the one thing that changes next week.",
    variants: [
      { name: "Story cards", note: "Four tap-through cards in a fixed order, so wins are always read first; harder to compare across cards.", render: () => withCss(<WeeklyStory />) },
      { name: "Coach letter", note: "Plain prose with the numbers set in mono; feels like a coach and explains why, but takes the longest to scan.", render: () => <WeeklyLetter /> },
      { name: "Verdict first", note: "One verdict, then evidence on one page; quickest to read, least personal.", render: () => <WeeklyVerdict /> },
    ],
  },
  {
    id: "review-league",
    title: "League against yourself",
    frame: "phone",
    why: "Give a weekly contest with no other people: this week against your last 8, scoring only what the plan asked for.",
    variants: [
      { name: "Nine weeks ranked", note: "A plain table with promotion and demotion lines; fully transparent, not much spectacle.", render: () => withCss(<LeagueList />) },
      { name: "The climb", note: "Tiers as camps up a mountain, with your marker moving up on Monday; memorable, but individual weeks shrink to bars.", render: () => withCss(<LeagueMountain />) },
      { name: "Row and page", note: "A compact row for the Today or Log tab (tap for the points breakdown); lightest footprint, easy to overlook.", render: () => <LeagueCompact /> },
    ],
  },
];
