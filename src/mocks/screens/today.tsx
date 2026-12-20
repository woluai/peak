// Today tab mocks. Static persona data (Alex, Sat Dec 19 2026); light state for tap-throughs only.
import { useState, type CSSProperties, type ReactNode } from "react";
import { C, mono, hexA } from "../../theme";
import { Card, Chip, GhostButton, Kicker, PrimaryButton, StreakBadge } from "../../components/ui";
import { ProgressRing } from "../../viz/ProgressRing";
import type { MockScreen } from "../kit";

// ── shared bits ──────────────────────────────────────────────────────────────
const num: CSSProperties = { fontFamily: mono, fontWeight: 700 };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: 12 };
const between: CSSProperties = { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 };
const small: CSSProperties = { fontSize: 12.5, color: C.sub, lineHeight: 1.45 };
const pageTitle: CSSProperties = { fontSize: 26, fontWeight: 700, color: C.ink, letterSpacing: "-0.8px", marginTop: 6 };

function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
      <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", borderRadius: 3, background: color, transition: "width .25s" }} />
    </div>
  );
}

function TabBar() {
  return (
    <div style={{ position: "sticky", bottom: 0, display: "flex", background: C.screen, borderTop: `1px solid ${C.line}`, padding: "0 12px 22px" }}>
      {["Today", "Plan", "Coach", "You"].map((t, i) => (
        <div key={t} style={{ flex: 1, textAlign: "center", paddingTop: 13, fontSize: 12, fontWeight: 600, color: i === 0 ? C.accent : C.muted, borderTop: `2px solid ${i === 0 ? C.accent : "transparent"}`, marginTop: -1 }}>{t}</div>
      ))}
    </div>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: 844, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, padding: "54px 20px 24px" }}>{children}</div>
      <TabBar />
    </div>
  );
}

function Header({ title }: { title: string }) {
  return (
    <div style={{ ...row, justifyContent: "space-between" }}>
      <div>
        <Kicker>Sat · Dec 19</Kicker>
        <div style={pageTitle}>{title}</div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center" }}><StreakBadge streak={11} /></div>
        <div style={{ fontSize: 10, color: C.muted, marginTop: 4 }}>day streak</div>
      </div>
    </div>
  );
}

function Milestone() {
  return (
    <div>
      <div style={between}>
        <span style={{ fontSize: 14, fontWeight: 700, color: C.ink, whiteSpace: "nowrap" }}>Long run 16 km <span style={{ fontWeight: 500, color: C.sub }}>≈ 1 h 35</span></span>
        <span style={{ ...num, fontSize: 11, color: C.muted }}>Jan 24 – Feb 7</span>
      </div>
      <div style={{ margin: "10px 0 7px" }}><Bar pct={75} color={C.accent} /></div>
      <div style={small}>Best in 30 days: 12 km. 4 km to go, on the way to the Apr 11 marathon.</div>
    </div>
  );
}

// ── today-home A: rings + one action ─────────────────────────────────────────
function Ring({ pct, color, value, label }: { pct: number; color: string; value: string; label: string }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ position: "relative" }}>
        <ProgressRing pct={pct} color={color} size={92} strokeWidth={7} />
        <div style={{ ...num, position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: C.ink }}>{value}</div>
      </div>
      <div style={{ fontSize: 11.5, color: C.sub, marginTop: 8 }}>{label}</div>
    </div>
  );
}

function HomeRings() {
  const [started, setStarted] = useState(false);
  return (
    <Page>
      <Header title="Long run day" />
      <div style={{ display: "flex", margin: "26px 0" }}>
        <Ring pct={66} color={C.accent} value="2/3" label="sessions this week" />
        <Ring pct={51} color={C.mint} value="64" label="of 125 g protein" />
        <Ring pct={88} color={C.blue} value="6.6h" label="slept, aim 7.5" />
      </div>
      <Card glow={C.accent}>
        <div style={{ ...num, fontSize: 40, color: C.ink, letterSpacing: "-2px" }}>13.2 <span style={{ fontSize: 16, color: C.sub }}>km easy</span></div>
        <div style={{ fontSize: 14, color: C.ink3, marginTop: 4 }}>09:00 · park · about 1 h 20</div>
        <div style={{ ...small, margin: "10px 0 14px" }}>Capped at 10% over your 12 km best. Backup: Sun 18:00, 20 min.</div>
        <PrimaryButton onClick={() => setStarted(!started)}>{started ? "Running · tap to finish" : "Start long run"}</PrimaryButton>
      </Card>
      <div style={{ margin: "22px 2px" }}>
        {[
          ["✓", "Tue and Thu done. Today completes your week."],
          ["★", "Today's 13.2 km, about 1 h 20, would be your longest run in 30 days."],
        ].map(([g, t]) => (
          <div key={t} style={{ display: "flex", gap: 10, fontSize: 13.5, color: C.ink2, marginBottom: 10 }}>
            <span style={{ color: C.accent, width: 14 }}>{g}</span>{t}
          </div>
        ))}
      </div>
      <Milestone />
    </Page>
  );
}

// ── today-home B: day timeline ───────────────────────────────────────────────
function Stop({ time, title, sub, state, children, last }: { time: string; title: ReactNode; sub: string; state: "done" | "next" | "later"; children?: ReactNode; last?: boolean }) {
  const col = state === "later" ? C.muted : C.accent;
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <div style={{ ...num, width: 40, fontSize: 11, color: state === "next" ? C.accent : C.muted, paddingTop: 3 }}>{time}</div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 14 }}>
        <div style={{ width: 11, height: 11, borderRadius: 6, marginTop: 4, background: state === "done" ? col : C.screen, border: `2px solid ${col}`, boxShadow: state === "next" ? `0 0 0 5px ${hexA(C.accent, 0.16)}` : "none" }} />
        {!last && <div style={{ flex: 1, width: 1, background: C.line2, marginTop: 4 }} />}
      </div>
      <div style={{ flex: 1, paddingBottom: 20 }}>
        <div style={{ fontSize: state === "next" ? 20 : 15, fontWeight: 700, color: state === "done" ? C.sub : C.ink }}>{title}</div>
        <div style={{ ...small, marginTop: 2 }}>{sub}</div>
        {children && <div style={{ marginTop: 10 }}>{children}</div>}
      </div>
    </div>
  );
}

function HomeTimeline() {
  const [lunch, setLunch] = useState(false);
  const [dinner, setDinner] = useState(false);
  const g = 64 + (lunch ? 30 : 0) + (dinner ? 31 : 0);
  const meal = (on: boolean, set: (v: boolean) => void, grams: number) => (
    <GhostButton color={C.mint} onClick={() => set(!on)}>{on ? `✓ ${grams} g logged` : `+ ${grams} g`}</GhostButton>
  );
  return (
    <Page>
      <Header title="Your Saturday" />
      <div style={{ ...row, margin: "18px 0 24px" }}>
        <span style={{ ...num, fontSize: 13, color: C.ink, whiteSpace: "nowrap" }}>{g}/125 g</span>
        <div style={{ flex: 1 }}><Bar pct={(g / 125) * 100} color={C.mint} /></div>
        <span style={{ ...num, fontSize: 13, color: C.sub, whiteSpace: "nowrap" }}>week 2/3</span>
      </div>
      <Stop time="06:45" title="Woke up" sub="6.6 h sleep. Week average 6.9, target 7.5." state="done" />
      <Stop time="08:00" title="Breakfast" sub="64 g protein: shake, eggs, yogurt" state="done" />
      <Stop time="09:00" title={<>Long run · 13.2 km <span style={{ fontSize: 14, fontWeight: 500, color: C.sub, whiteSpace: "nowrap" }}>· about 1 h 20</span></>} sub="Park, easy pace. Backup: Sun 18:00, 20 min." state="next">
        <PrimaryButton>Start long run</PrimaryButton>
      </Stop>
      <Stop time="13:00" title="Lunch" sub="About 30 g, e.g. chicken" state={lunch ? "done" : "later"}>{meal(lunch, setLunch, 30)}</Stop>
      <Stop time="19:00" title="Dinner" sub="About 31 g closes the day" state={dinner ? "done" : "later"}>{meal(dinner, setDinner, 31)}</Stop>
      <Stop time="23:00" title="Bedtime" sub="Lights out for 7.5 h" state="later" last />
    </Page>
  );
}

// ── today-home C: coach briefing first ───────────────────────────────────────
function Action({ color, title, sub, button }: { color: string; title: string; sub: string; button: ReactNode }) {
  return (
    <div style={{ ...row, padding: "16px 0", borderTop: `1px solid ${C.line}` }}>
      <div style={{ width: 3, alignSelf: "stretch", borderRadius: 2, background: color }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 15.5, fontWeight: 700, color: C.ink }}>{title}</div>
        <div style={{ ...small, marginTop: 2 }}>{sub}</div>
      </div>
      {button}
    </div>
  );
}

function HomeBriefing() {
  return (
    <Page>
      <Kicker>Sat · Dec 19 · week 3</Kicker>
      <div style={{ fontSize: 27, fontWeight: 600, color: C.ink, lineHeight: 1.3, letterSpacing: "-0.6px", margin: "20px 0 14px" }}>
        Run <span style={{ color: C.accent }}>13.2 km</span> today, easy, about 1 h 20. You are training as planned. Sleep is the gap: <span style={{ color: C.orange }}>6.9 h</span> against 7.5.
      </div>
      <div style={{ ...small, marginBottom: 26 }}>Get to bed by 23:00 tonight. If the morning slips, do 20 minutes Sunday at 18:00.</div>
      <Action color={C.accent} title="Long run · 13.2 km" sub="09:00, park · about 1 h 20" button={<GhostButton>Start</GhostButton>} />
      <Action color={C.mint} title="61 g protein to go" sub="64 of 125 so far" button={<GhostButton color={C.mint}>Log</GhostButton>} />
      <Action color={C.blue} title="Bed at 23:00" sub="Last night 6.6 h" button={<span style={{ ...num, fontSize: 13, color: C.blue }}>7.5 h</span>} />
      <Card style={{ marginTop: 18 }}>
        <div style={{ ...row, marginBottom: 16 }}>
          <span style={{ ...num, fontSize: 40, color: C.accent, letterSpacing: "-2px" }}>11</span>
          <span style={{ fontSize: 13.5, color: C.ink2, lineHeight: 1.45 }}>plan days in a row. One more session completes this week, 3 of 3.</span>
        </div>
        <Milestone />
      </Card>
    </Page>
  );
}

// ── today-quick-log ──────────────────────────────────────────────────────────
function Backdrop({ children }: { children: ReactNode }) {
  return (
    <div style={{ height: 844, position: "relative", overflow: "hidden" }}>
      <div style={{ padding: "54px 20px", opacity: 0.3 }}>
        <Header title="Long run day" />
        <Card style={{ marginTop: 24, height: 150 }}><Milestone /></Card>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "92%", overflowY: "auto", background: C.card, borderRadius: "28px 28px 0 0", borderTop: `1px solid ${C.line2}`, padding: "12px 18px 30px" }}>
        <div style={{ width: 38, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.2)", margin: "0 auto 18px" }} />
        {children}
      </div>
    </div>
  );
}

function ProteinTotal({ g }: { g: number }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={between}>
        <span style={{ ...num, fontSize: 40, color: C.ink, letterSpacing: "-2px" }}>{g}<span style={{ fontSize: 15, color: C.sub, letterSpacing: 0 }}> / 125 g</span></span>
        <span style={{ fontSize: 13, color: g >= 125 ? C.accent : C.sub }}>{g >= 125 ? "✓ Target hit" : `${125 - g} g to go`}</span>
      </div>
      <div style={{ marginTop: 8 }}><Bar pct={(g / 125) * 100} color={C.mint} /></div>
    </div>
  );
}

function Stepper({ label, value, onStep }: { label: string; value: string; onStep: (dir: number) => void }) {
  const btn = (dir: number) => (
    <button aria-label={`${dir < 0 ? "Less" : "More"} ${label}`} onClick={() => onStep(dir)} style={{ width: 40, height: 40, borderRadius: 20, border: `1px solid ${C.line2}`, background: C.inner, color: C.ink, fontSize: 18, cursor: "pointer" }}>{dir < 0 ? "−" : "+"}</button>
  );
  return (
    <div style={{ ...row, justifyContent: "space-between", padding: "8px 0" }}>
      <span style={{ fontSize: 14, color: C.sub, width: 76 }}>{label}</span>
      {btn(-1)}
      <span style={{ ...num, flex: 1, textAlign: "center", fontSize: 24, color: C.ink }}>{value}</span>
      {btn(1)}
    </div>
  );
}

const clock = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

function SleepEntry() {
  const [bed, setBed] = useState(9); // minutes after midnight
  const [wake, setWake] = useState(405);
  return (
    <>
      <div style={between}>
        <span style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Last night</span>
        <span style={{ ...num, fontSize: 18, color: C.blue }}>{((wake - bed) / 60).toFixed(1)} h</span>
      </div>
      <div style={{ ...small, marginTop: 2, marginBottom: 4 }}>No watch data, so enter it by hand.</div>
      <Stepper label="In bed" value={clock(bed)} onStep={(d) => setBed(bed + d * 15)} />
      <Stepper label="Woke" value={clock(wake)} onStep={(d) => setWake(wake + d * 15)} />
    </>
  );
}

const FOODS: [string, number][] = [["Shake", 20], ["Chicken", 30], ["Greek yogurt", 25], ["3 eggs", 19], ["Tuna can", 26], ["Glass of milk", 8]];

function LogSheet() {
  const [tab, setTab] = useState<"Protein" | "Sleep">("Protein");
  const [added, setAdded] = useState<[string, number][]>([]);
  const g = 64 + added.reduce((n, [, x]) => n + x, 0);
  return (
    <Backdrop>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {(["Protein", "Sleep"] as const).map((t) => <Chip key={t} active={tab === t} onClick={() => setTab(t)}>{t}</Chip>)}
      </div>
      {tab === "Sleep" ? (
        <>
          <SleepEntry />
          <PrimaryButton style={{ marginTop: 14 }}>Save sleep</PrimaryButton>
        </>
      ) : (
        <>
          <ProteinTotal g={g} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
            {FOODS.map((f) => (
              <button key={f[0]} onClick={() => setAdded([...added, f])} style={{ ...between, padding: "15px 13px", borderRadius: 14, border: `1px solid ${C.line2}`, background: C.inner, color: C.ink, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                {f[0]}<span style={{ ...num, fontSize: 13, color: C.mint }}>+{f[1]}</span>
              </button>
            ))}
          </div>
          {added.length > 0 && (
            <div style={{ ...row, justifyContent: "space-between", marginTop: 14, fontSize: 13, color: C.ink2 }}>
              <span>✓ Added {added[added.length - 1][0]}</span>
              <GhostButton onClick={() => setAdded(added.slice(0, -1))}>Undo</GhostButton>
            </div>
          )}
        </>
      )}
    </Backdrop>
  );
}

function LogPad() {
  const [kind, setKind] = useState<"Protein" | "Calories">("Protein");
  const [entry, setEntry] = useState("30");
  const [logged, setLogged] = useState({ Protein: 64, Calories: 0 });
  const n = Number(entry) || 0;
  const total = logged[kind] + n;
  const press = (k: string) => setEntry(k === "⌫" ? entry.slice(0, -1) : (entry + k).slice(0, kind === "Protein" ? 3 : 4));
  return (
    <div style={{ height: 844, boxSizing: "border-box", display: "flex", flexDirection: "column", padding: "54px 20px 30px" }}>
      <div style={{ display: "flex", gap: 8 }}>
        {(["Protein", "Calories"] as const).map((k) => <Chip key={k} active={kind === k} onClick={() => { setKind(k); setEntry(""); }}>{k}</Chip>)}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div style={{ ...num, fontSize: 88, color: entry ? C.ink : C.muted, letterSpacing: "-4px", lineHeight: 1 }}>{entry || "0"}</div>
        <div style={{ fontSize: 14, color: C.sub, marginTop: 6 }}>{kind === "Protein" ? "grams of protein" : "kcal"}</div>
        <div style={{ ...num, fontSize: 15, color: C.ink2, marginTop: 22 }}>
          {logged[kind]} + {n} = <span style={{ color: C.mint }}>{total}</span>{kind === "Protein" ? " of 125 g" : " kcal today"}
        </div>
        <div style={{ width: 240, marginTop: 10 }}>
          {kind === "Protein" ? <Bar pct={(total / 125) * 100} color={C.mint} /> : <div style={{ ...small, textAlign: "center" }}>Optional. Your plan only asks for protein.</div>}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", marginBottom: 12 }}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
          k ? (
            <button key={i} aria-label={k === "⌫" ? "Delete" : k} onClick={() => press(k)} style={{ ...num, fontSize: 24, padding: "15px 0", background: "none", border: "none", color: C.ink, cursor: "pointer" }}>{k}</button>
          ) : <div key={i} />
        )}
      </div>
      <PrimaryButton disabled={!n} onClick={() => { setLogged({ ...logged, [kind]: total }); setEntry(""); }}>
        {n ? `Add ${n} ${kind === "Protein" ? "g" : "kcal"}` : "Enter an amount"}
      </PrimaryButton>
    </div>
  );
}

function CheckIn() {
  const [g, setG] = useState(64);
  const [kg, setKg] = useState(780); // tenths of a kg
  const [saved, setSaved] = useState(false);
  return (
    <div style={{ padding: "54px 20px 30px" }}>
      <Kicker>Sat · Dec 19</Kicker>
      <div style={pageTitle}>Daily check-in</div>
      <div style={{ ...small, margin: "4px 0 18px" }}>Three numbers, one save.</div>
      <Card>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.ink, marginBottom: 6 }}>Protein</div>
        <ProteinTotal g={g} />
        <div style={{ display: "flex", gap: 8 }}>
          {[10, 20, 30].map((x) => <Chip key={x} onClick={() => setG(g + x)}>+{x} g</Chip>)}
          {g > 64 && <Chip color={C.orange} onClick={() => setG(64)}>Reset</Chip>}
        </div>
        <div style={{ height: 1, background: C.line, margin: "18px -16px 10px" }} />
        <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Weight</div>
        <Stepper label="kg" value={(kg / 10).toFixed(1)} onStep={(d) => setKg(kg + d)} />
        <div style={{ height: 1, background: C.line, margin: "10px -16px 16px" }} />
        <SleepEntry />
      </Card>
      <PrimaryButton style={{ marginTop: 16 }} onClick={() => setSaved(true)}>{saved ? "✓ Saved" : "Save check-in"}</PrimaryButton>
    </div>
  );
}

// ── today-pillar-strip ───────────────────────────────────────────────────────
// Day cells Mon..Sun: x hit · o logged, short · m planned, missed · ? no log · > today, still open · . rest / future
type Week = { state: string; tone: string; sessions: number | null; protein: number; sleep: number; train: string; food: string; rest: string; verdict: string };
const WEEKS: Week[] = [
  { state: "On track", tone: C.accent, sessions: 2, protein: 127, sleep: 7.6, train: ".x.x.>.", food: "xxxxx>.", rest: "xxxxxx.", verdict: "Run 13.2 km today (about 1 h 20) and the week is complete." },
  { state: "Sleep is slipping", tone: C.orange, sessions: 2, protein: 112, sleep: 6.9, train: ".x.x.>.", food: "xooxo>.", rest: "xooxoo.", verdict: "Sleep is 0.6 h short a night. Bed at 23:00 tonight." },
  { state: "Gone quiet", tone: C.sub, sessions: null, protein: 128, sleep: 7.6, train: ".m.m.>.", food: "x????>.", rest: "x?????.", verdict: "Nothing logged since Monday. 10 minutes today gets you going again." },
];

function Strips({ render }: { render: (w: Week) => ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {WEEKS.map((w) => (
        <Card key={w.state}>
          <div style={{ fontSize: 14, fontWeight: 700, color: w.tone, marginBottom: 12 }}>{w.state}</div>
          {render(w)}
        </Card>
      ))}
    </div>
  );
}

/** [label, value text, bar %, color] per pillar; a quiet week shows the last logged day, never a zero. */
function pillars(w: Week): [string, string, number, string][] {
  const q = w.sessions == null;
  return [
    ["Train", q ? "none logged" : `${w.sessions} of 3`, w.sessions == null ? 0 : (w.sessions / 3) * 100, C.accent],
    ["Protein", q ? "Mon only" : `${w.protein} g`, q ? 0 : (w.protein / 125) * 100, C.mint],
    ["Sleep", q ? "Mon only" : `${w.sleep} h`, q ? 0 : (w.sleep / 7.5) * 100, w.sleep < 7.5 ? C.orange : C.blue],
  ];
}

const stripBars = () => (
  <Strips render={(w) => (
    <>
      {pillars(w).map(([label, value, pct, color]) => (
        <div key={label} style={{ ...row, marginBottom: 9 }}>
          <span style={{ width: 52, fontSize: 12.5, color: C.sub }}>{label}</span>
          <div style={{ flex: 1 }}><Bar pct={pct} color={color} /></div>
          <span style={{ ...num, width: 86, textAlign: "right", fontSize: 12, color: C.ink2 }}>{value}</span>
        </div>
      ))}
      <div style={{ ...small, marginTop: 4 }}>{w.verdict}</div>
    </>
  )} />
);

function Dot({ c, color }: { c: string; color: string }) {
  const style: CSSProperties =
    c === "x" ? { background: color }
    : c === "o" ? { border: `2px solid ${hexA(color, 0.55)}` }
    : c === "m" ? { border: `2px solid ${C.orange}` }
    : c === ">" ? { border: `2px solid ${color}`, boxShadow: `0 0 0 3px ${hexA(color, 0.2)}` }
    : c === "?" ? { border: `1.5px dashed ${C.muted2}` }
    : { background: "rgba(255,255,255,0.08)", transform: "scale(0.4)" };
  return <div style={{ display: "flex", justifyContent: "center" }}><div style={{ width: 14, height: 14, borderRadius: 7, boxSizing: "border-box", ...style }} /></div>;
}

const grid: CSSProperties = { display: "grid", gridTemplateColumns: "52px repeat(7, 1fr) 74px", alignItems: "center", rowGap: 10 };

const stripDots = () => (
  <Strips render={(w) => {
    const cells = [w.train, w.food, w.rest];
    return (
      <>
        <div style={grid}>
          <span />
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} style={{ ...num, textAlign: "center", fontSize: 10, color: i === 5 ? C.ink : C.muted }}>{d}</span>)}
          <span />
          {pillars(w).map(([label, value], p) => (
            <div key={label} style={{ display: "contents" }}>
              <span style={{ fontSize: 12.5, color: C.sub }}>{label}</span>
              {cells[p].split("").map((c, i) => <Dot key={i} c={c} color={[C.accent, C.mint, C.blue][p]} />)}
              <span style={{ ...num, textAlign: "right", fontSize: 11, color: C.ink2 }}>{value}</span>
            </div>
          ))}
        </div>
        <div style={{ ...small, marginTop: 12 }}>{w.verdict}</div>
      </>
    );
  }} />
);

const Hl = ({ color, children }: { color: string; children: ReactNode }) => <span style={{ ...num, color }}>{children}</span>;

const stripSentence = () => (
  <Strips render={(w) => (
    <div style={{ fontSize: 17, lineHeight: 1.55, color: C.ink2 }}>
      {w.sessions == null ? (
        <>No logs since <Hl color={C.ink}>Monday</Hl>, and <Hl color={C.orange}>Tue and Thu</Hl> were planned. Do <Hl color={C.accent}>10 minutes</Hl> today, or restart clean on Monday.</>
      ) : (
        <>
          <Hl color={C.accent}>{w.sessions} of 3</Hl> sessions, <Hl color={C.mint}>{w.protein} g</Hl> protein a day, <Hl color={w.sleep < 7.5 ? C.orange : C.blue}>{w.sleep} h</Hl> of sleep.
          {w.sleep < 7.5 ? " Sleep is 0.6 h short of 7.5: bed at 23:00 tonight." : " Run 13.2 km today (about 1 h 20) and the week is complete."}
        </>
      )}
    </div>
  )} />
);

export const screens: MockScreen[] = [
  {
    id: "today-home",
    title: "Today",
    why: "Answer “what do I do today” in one glance across training, protein and sleep, and show a short-term win.",
    variants: [
      { name: "Rings and one action", note: "Three pillar rings, then one big run card. Fastest glance, but meals and bedtime are only numbers, not actions.", render: () => <HomeRings /> },
      { name: "Day timeline", note: "Run, meals and bedtime in time order, logged in place. Most actionable, but longer to scroll and it assumes times Alex may not keep.", render: () => <HomeTimeline /> },
      { name: "Coach briefing", note: "One honest sentence leads, then three actions and the streak. Feels like a coach, but depends on the sentence being good every day.", render: () => <HomeBriefing /> },
    ],
  },
  {
    id: "today-quick-log",
    title: "Quick log",
    why: "Log protein and sleep in seconds, so every pillar the plan depends on is actually measured.",
    variants: [
      { name: "Preset sheet", note: "Bottom sheet where one tap adds a usual food, with undo and a sleep tab. Fastest, but only as accurate as the presets.", render: () => <LogSheet /> },
      { name: "Number pad", note: "Type the grams and watch the running total, calories optional. Exact for label readers, but the user has to know the number.", render: () => <LogPad /> },
      { name: "One check-in", note: "Protein, weight and last night’s sleep on one card with one save. One daily habit, but protein gets logged late and from memory.", render: () => <CheckIn /> },
    ],
  },
  {
    id: "today-pillar-strip",
    title: "Pillar strip",
    why: "Show this week’s exercise, nutrition and sleep adherence honestly, reusable on Today and in the weekly review.",
    frame: "card",
    variants: [
      { name: "Three bars", note: "One bar per pillar against target. Compact and clear on how far short, but hides which days slipped.", render: stripBars },
      { name: "Week dot grid", note: "Seven days by three pillars. Shows patterns and gaps at a glance, but takes more decoding.", render: stripDots },
      { name: "One sentence", note: "Numbers inline in plain language. Smallest and most honest-sounding, but hard to compare week to week.", render: stripSentence },
    ],
  },
];
