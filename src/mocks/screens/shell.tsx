// App-structure mocks: Peak as a desktop window instead of a phone frame (Peak is desktop-only).
// Three shells around the same Today content. Four places (Today, Plan, Body, Coach); logging is
// an action, not a tab. Type, colour and the week strip, pillars and ladder come from direction.tsx.
// Invented values: Tuesday and Thursday session contents, daily protein and sleep, coach-note
// dates, planned and done minutes per week, the deload and taper weeks, the 21.1 km window.
import { useState, type CSSProperties, type ReactNode } from "react";
import { Phone, type MockScreen } from "../kit";
import { T, COBALT, font, nums, hero, unit, title, prose, between, label11, css, Btn, Section, WeekStrip, Pillars, Ladder, Body3D, TabBar, type TabKind } from "./direction";

const P = COBALT;

// ── window chrome ────────────────────────────────────────────────────────────
function Win({ children }: { children: ReactNode }) {
  return (
    <div style={{ width: 1180, height: 760, position: "relative", display: "flex", overflow: "hidden", borderRadius: 12, background: T.ground, color: T.ink, fontFamily: font, boxShadow: `0 0 0 1px ${T.hair}, 0 30px 80px -20px #000`, ["--dx-acc" as string]: P.accent } as CSSProperties}>
      <style>{css}</style>
      <div style={{ position: "absolute", top: 18, left: 18, display: "flex", gap: 8, zIndex: 20 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 6, background: T.ghost }} />)}
      </div>
      {children}
    </div>
  );
}

const Key = ({ k }: { k: string }) => (
  <span style={{ ...nums, fontSize: 11, lineHeight: "16px", color: T.ink3, border: `1px solid ${T.hair}`, borderRadius: 4, padding: "0 5px" }}>{k}</span>
);
const Tab = ({ name, on }: { name: string; on?: boolean }) => <span style={{ fontSize: 13, fontWeight: on ? 600 : 500, color: on ? T.ink : T.ink3 }}>{name}</span>;
const Search = () => <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.ink3 }}>Search<Key k="⌘K" /></span>;

// ── shared Today content ─────────────────────────────────────────────────────
function Lead({ size = 64 }: { size?: number }) {
  return (
    <>
      <h1 style={{ ...title, marginTop: 0 }}>Long run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 18 }}>
        <span style={{ fontSize: 15, color: T.ink2, marginRight: 2 }}>up to</span>
        <span style={hero(size)}>13.2</span>
        <span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20 · 09:00 · park</div>
      <p style={prose}>Easy, about 6:00 /km. You should be able to talk in full sentences the whole way.</p>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 22 }}>
        <Btn>Start long run</Btn>
        <span style={{ fontSize: 13, color: T.ink3 }}>Backup Sun 18:00, 20 min</span>
      </div>
    </>
  );
}

const COACH_NOW = "Capped at 13.2 km because your longest run in 30 days is 12 km. Next Saturday can go to about 14.5.";

function CoachLine() {
  return (
    <div style={{ marginTop: 36 }}>
      <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
      <div style={{ fontSize: 15, lineHeight: "22px", maxWidth: "40ch" }}>{COACH_NOW}</div>
    </div>
  );
}

// ── A: sidebar ───────────────────────────────────────────────────────────────
type Done = { day: string; when: string; name: string; meta: string; rows: [string, string][]; coach: string };
const DONE: Done[] = [
  {
    day: "Tue", when: "Tue, Dec 15 · 07:04 · home", name: "Muscle-up prep", meta: "40 min · 9 sets",
    rows: [["Strict pull-up", "7 · 7 · 6"], ["Dip", "11 · 10 · 9"], ["Goblet squat", "3 × 10 at 14 kg"]],
    coach: "Pull-ups have held at 7 for two weeks. Next Tuesday adds slow negatives to move them.",
  },
  {
    day: "Thu", when: "Thu, Dec 17 · 07:02 · home", name: "Easy run", meta: "6.2 km · 38 min",
    rows: [["Pace", "6:08 /km"], ["Heart rate", "142 avg"], ["Felt", "easy, RPE 4"]],
    coach: "The right effort for an easy day. Saturday is the same effort, just longer.",
  },
];

function Drawer({ s, onClose }: { s: Done; onClose: () => void }) {
  return (
    <div style={{ position: "absolute", top: 12, right: 12, bottom: 12, width: 380, boxSizing: "border-box", padding: "22px 28px", background: T.raised, borderRadius: 10, zIndex: 10, boxShadow: `0 0 0 1px ${T.hair}, 0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)` }}>
      <div style={{ ...between, alignItems: "center", fontSize: 12, color: T.ink3 }}>
        <span style={nums}>{s.when}</span>
        <button onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", padding: 0, cursor: "default" }}><Key k="Esc" /></button>
      </div>
      <h2 style={{ ...title, fontSize: 22, lineHeight: "28px", marginTop: 12 }}>{s.name}</h2>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 6 }}>{s.meta} · done</div>
      <div style={{ marginTop: 24 }}>
        {s.rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", alignItems: "center", height: 36, fontSize: 13 }}>
            <span style={{ width: 120, color: T.ink2 }}>{k}</span>
            <span style={nums}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 28 }}>
        <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
        <div style={{ fontSize: 13, lineHeight: "20px" }}>{s.coach}</div>
      </div>
    </div>
  );
}

const GOALS = [["Marathon", "Apr 11 · 16 weeks"], ["Muscle-up", "7 of 10 pull-ups"]];

function ShellSidebar() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Win>
      <aside style={{ width: 220, flexShrink: 0, boxSizing: "border-box", padding: "52px 10px 18px", background: T.raised, display: "flex", flexDirection: "column" }}>
        <div style={{ ...between, alignItems: "center", height: 32, padding: "0 10px", fontSize: 13, color: T.ink3 }}>Search or jump to<Key k="⌘K" /></div>
        <nav style={{ marginTop: 12 }}>
          {["Today", "Plan", "Body", "Coach"].map((n) => (
            <div key={n} style={{ display: "flex", alignItems: "center", height: 32, padding: "0 10px" }}><Tab name={n} on={n === "Today"} /></div>
          ))}
        </nav>
        <div style={{ ...label11, padding: "0 10px", margin: "28px 0 4px" }}>Goals</div>
        {GOALS.map(([g, s]) => (
          <div key={g} style={{ padding: "6px 10px" }}>
            <div style={{ fontSize: 13, color: T.ink2 }}>{g}</div>
            <div style={{ ...nums, fontSize: 11, color: T.ink3, marginTop: 2 }}>{s}</div>
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <div style={{ padding: "0 10px", fontSize: 12, color: T.ink3 }}><span style={{ ...nums, color: T.ink2 }}>11</span> plan days in a row</div>
      </aside>

      <main style={{ flex: 1, minWidth: 0, boxSizing: "border-box", padding: "52px 56px 40px" }}>
        <div style={{ ...between, fontSize: 13, color: T.ink2 }}>
          <span>Saturday, Dec 19</span>
          <span style={nums}>Week 3 of 19</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 320px", gap: 72, marginTop: 20 }}>
          <div>
            <Lead />
            <CoachLine />
            <Section name="Done this week">
              {DONE.map((s, i) => (
                <button key={s.day} onClick={() => setOpen(open === i ? null : i)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", height: 36, padding: 0, border: "none", background: "transparent", cursor: "default", textAlign: "left", font: `400 13px ${font}`, color: T.ink2 }}>
                  <span style={{ width: 32, color: T.ink3 }}>{s.day}</span>
                  <span style={{ flex: 1, color: T.ink, fontWeight: open === i ? 600 : 400 }}>{s.name}</span>
                  <span style={nums}>{s.meta}</span>
                  <span>✓</span>
                </button>
              ))}
            </Section>
          </div>
          <div style={{ paddingTop: 4 }}>
            <Section name="This week" aside="ramp week 3" top={0}>
              <WeekStrip p={P} />
              <Pillars p={P} />
            </Section>
            <Section name="Next milestone"><Ladder p={P} /></Section>
          </div>
        </div>
      </main>
      {open != null && <Drawer s={DONE[open]} onClose={() => setOpen(null)} />}
    </Win>
  );
}

// ── B: coach alongside ───────────────────────────────────────────────────────
// Newest first, read top-down like a training journal.
const NOTES = [
  { at: "Today, 07:40", text: COACH_NOW },
  { at: "Thu, Dec 17", text: "Sleep is averaging 6.9 h against 7.5. Lights out by 23:00 tonight brings the week back." },
  { at: "Mon, Dec 14 · plan changed", text: "Weekday sessions go from 30 to 40 minutes. Week 3 of the ramp, as planned." },
  { at: "Mon, Dec 14 · weekly review", text: "Week 2: 2 of 3 sessions and a 12 km long run, your longest yet. Protein averaged 104 g against 125." },
  { at: "Mon, Dec 7 · weekly review", text: "Week 1: all 3 sessions and an 11 km long run. The ramp starts below your 45 minutes on purpose." },
];

function Notes() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {NOTES.map((n, i) => (
        <div key={n.at}>
          <div style={{ ...nums, fontSize: 11, color: T.ink3 }}>{n.at}</div>
          <div style={{ fontSize: 13, lineHeight: "20px", color: i === 0 ? T.ink : T.ink2, marginTop: 4 }}>{n.text}</div>
          {i === 0 && <div style={{ ...label11, marginTop: 6 }}>Why</div>}
        </div>
      ))}
    </div>
  );
}

const Ask = () => (
  <div style={{ height: 40, flexShrink: 0, boxSizing: "border-box", display: "flex", alignItems: "center", padding: "0 12px", borderRadius: 6, border: `1px solid ${T.hair}`, background: T.ground, fontSize: 13, color: T.ink3 }}>
    Ask about your plan
  </div>
);

function ShellCoach() {
  return (
    <Win>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", gap: 22, padding: "0 32px 0 96px" }}>
          {["Today", "Plan", "Body"].map((n) => <Tab key={n} name={n} on={n === "Today"} />)}
          <div style={{ flex: 1 }} />
          <Search />
        </header>
        <main style={{ flex: 1, padding: "24px 56px 40px" }}>
          <div style={{ ...between, fontSize: 13, color: T.ink2 }}>
            <span>Saturday, Dec 19</span>
            <span style={nums}>Week 3 of 19</span>
          </div>
          <div style={{ marginTop: 18 }}><Lead /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56 }}>
            <Section name="This week" aside="ramp week 3"><WeekStrip p={P} /><Pillars p={P} /></Section>
            <Section name="Next milestone"><Ladder p={P} /></Section>
          </div>
        </main>
      </div>

      <aside style={{ width: 340, flexShrink: 0, boxSizing: "border-box", padding: "16px 22px 20px", background: T.raised, display: "flex", flexDirection: "column" }}>
        <div style={{ ...between, alignItems: "center", height: 20 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Coach</span>
          <Key k="⌘J" />
        </div>
        <div style={{ flex: 1, paddingTop: 24 }}><Notes /></div>
        <Ask />
      </aside>
    </Win>
  );
}

// ── C: season timeline ───────────────────────────────────────────────────────
// Planned minutes per week, Nov 30 (week 1) to the race week of Apr 5 (week 19); done so far.
const PLAN = [110, 132, 160, 175, 225, 235, 245, 185, 250, 260, 270, 190, 265, 280, 285, 285, 220, 180, 90];
const DONE_MIN = [116, 100, 78];
const NOW = 2;
const MONTHS: [number, string][] = [[0, "Dec"], [5, "Jan"], [9, "Feb"], [13, "Mar"], [17, "Apr"]];
const MARKS: Record<number, string> = { 7: "deload", 11: "deload", 16: "taper" };
const MILES = [
  { from: 7, to: 9, name: "16 km", sub: "Jan 24 – Feb 7", next: true },
  { from: 11, to: 12, name: "21.1 km", sub: "late Feb" },
  { from: 13, to: 15, name: "25 km", sub: "Mar 7 – 21" },
  { from: 18, to: 18, name: "Race", sub: "Apr 11" },
];
const COLS = "repeat(19, minmax(0, 1fr))";

function Season() {
  const h = 72, max = 300;
  const bar = (m: number) => (m / max) * h;
  return (
    <div>
      <div style={{ ...between, ...label11, marginBottom: 10 }}>
        <span>Minutes per week, planned and done</span>
        <span style={nums}>16 weeks to go</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: COLS, height: h + 18 }}>
        {PLAN.map((m, i) => (
          <div key={i} style={{ position: "relative" }}>
            {MARKS[i] && <span style={{ ...label11, position: "absolute", left: "50%", bottom: bar(m) + 4, transform: "translateX(-50%)" }}>{MARKS[i]}</span>}
            <div style={{ position: "absolute", left: "50%", bottom: 0, width: 20, marginLeft: -10, height: bar(m), boxSizing: "border-box", borderRadius: 3, border: `1.5px solid ${i === NOW ? P.accent : T.ghost}` }} />
            {DONE_MIN[i] != null && <div style={{ position: "absolute", left: "50%", bottom: 0, width: 20, marginLeft: -10, height: bar(DONE_MIN[i]), borderRadius: 3, background: T.ink }} />}
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: COLS, marginTop: 8 }}>
        {MONTHS.map(([i, m]) => <span key={m} style={{ ...label11, gridColumn: `${i + 1} / span 3`, gridRow: 1 }}>{m}</span>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: COLS, marginTop: 14 }}>
        {MILES.map((x) => (
          <div key={x.name} style={{ gridColumn: `${x.from + 1} / ${x.to + 2}`, gridRow: 1, padding: "0 6px" }}>
            <div style={{ height: 2, borderRadius: 1, background: x.next ? P.accent : T.ghost }} />
            <div style={{ ...nums, fontSize: 12, fontWeight: x.next ? 600 : 500, color: x.next ? T.ink : T.ink2, marginTop: 6, whiteSpace: "nowrap" }}>{x.name}</div>
            <div style={{ ...label11, ...nums, marginTop: 2, whiteSpace: "nowrap" }}>{x.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

type Day = { d: string; session?: [string, string]; today?: boolean; backup?: boolean; protein?: number; sleep?: number };
const DAYS: Day[] = [
  { d: "Mon 14", protein: 104, sleep: 6.5 },
  { d: "Tue 15", session: ["Muscle-up prep", "40 min · done"], protein: 121, sleep: 7.2 },
  { d: "Wed 16", protein: 98, sleep: 6.4 },
  { d: "Thu 17", session: ["Easy run 6.2 km", "38 min · done"], protein: 126, sleep: 7.4 },
  { d: "Fri 18", protein: 110, sleep: 6.8 },
  { d: "Sat 19", today: true, sleep: 7.0 },
  { d: "Sun 20", backup: true },
];
const DAY_COLS = "92px repeat(5, minmax(0, 1fr)) minmax(0, 1.7fr) minmax(0, 1fr)";

function DayCell({ x }: { x: Day }) {
  if (x.today)
    return (
      <div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>Long run</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 8 }}>
          <span style={{ fontSize: 13, color: T.ink2, marginRight: 2 }}>up to</span>
          <span style={hero(40)}>13.2</span>
          <span style={{ ...unit, fontSize: 13 }}>km</span>
        </div>
        <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 6 }}>about 1 h 20 · 09:00</div>
        <div style={{ marginTop: 14 }}><Btn>Start long run</Btn></div>
      </div>
    );
  if (x.backup)
    return (
      <div style={{ fontSize: 13, color: T.ink3 }}>
        Backup
        <div style={{ ...nums, fontSize: 12, marginTop: 4 }}>18:00 · 20 min</div>
        <div style={{ fontSize: 12, marginTop: 2 }}>if Saturday slips</div>
      </div>
    );
  if (x.session)
    return (
      <div>
        <div style={{ fontSize: 13, color: T.ink }}>{x.session[0]}</div>
        <div style={{ ...nums, fontSize: 12, color: T.ink2, marginTop: 4 }}>{x.session[1]} ✓</div>
      </div>
    );
  return <div style={{ fontSize: 13, color: T.ink3 }}>Rest</div>;
}

function ShellTimeline() {
  const cell: CSSProperties = { paddingRight: 14 };
  const rowLabel = (name: string, sub: string) => (
    <div>
      <div style={{ fontSize: 12, color: T.ink2 }}>{name}</div>
      <div style={{ ...label11, ...nums, marginTop: 2 }}>{sub}</div>
    </div>
  );
  return (
    <Win>
      <header style={{ position: "absolute", top: 0, left: 0, right: 0, height: 52, display: "flex", alignItems: "center", gap: 22, padding: "0 32px 0 96px" }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Marathon · Apr 11 <span style={{ color: T.ink3, fontWeight: 400, marginLeft: 2 }}>▾</span></span>
        <div style={{ flex: 1 }} />
        <Tab name="Body" />
        <Tab name="Coach" />
        <Search />
      </header>
      <main style={{ flex: 1, minWidth: 0, padding: "68px 40px 32px" }}>
        <Season />

        <div style={{ ...between, alignItems: "center", marginTop: 40, marginBottom: 16 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Week 3 <span style={{ ...nums, fontWeight: 400, color: T.ink2, marginLeft: 6 }}>Dec 14 – 20 · ramp week 3 · 2 of 3 sessions</span></span>
          <span style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 13, color: T.ink3 }}>‹<span style={{ color: T.ink2 }}>Today</span>›</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: DAY_COLS, rowGap: 12 }}>
          <span />
          {DAYS.map((x) => <span key={x.d} style={{ ...nums, fontSize: 11, fontWeight: x.today ? 600 : 400, color: x.today ? T.ink : T.ink3 }}>{x.d}</span>)}
          <div style={{ fontSize: 12, color: T.ink2 }}>Session</div>
          {DAYS.map((x) => <div key={x.d} style={cell}><DayCell x={x} /></div>)}
          {rowLabel("Protein", "112 avg · aim 125")}
          {DAYS.map((x) => <span key={x.d} style={{ ...nums, fontSize: 13, color: x.protein ? T.ink2 : T.ink3 }}>{x.protein ? `${x.protein} g` : "–"}</span>)}
          {rowLabel("Sleep", "6.9 avg · aim 7.5")}
          {DAYS.map((x) => <span key={x.d} style={{ ...nums, fontSize: 13, color: x.sleep ? T.ink2 : T.ink3 }}>{x.sleep ? `${x.sleep.toFixed(1)} h` : "–"}</span>)}
        </div>
        <CoachLine />
      </main>
    </Win>
  );
}

// ── mobile ───────────────────────────────────────────────────────────────────
// Three-phone flows: each structure is shown through Today, a second place, and its signature move.
// Invented values (beyond those above): the live-run distance, clock, pace and heart rate.
const pinned: CSSProperties = { flexShrink: 0, background: T.raised, boxShadow: "0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)" };
const floating = `0 0 0 1px ${T.hair}, 0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)`;

function MScreen({ children, bar }: { children: ReactNode; bar?: ReactNode }) {
  return (
    <div style={{ height: 844, position: "relative", display: "flex", flexDirection: "column", overflow: "hidden", background: T.ground, color: T.ink, fontFamily: font, ["--dx-acc" as string]: P.accent } as CSSProperties}>
      <style>{css}</style>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "54px 24px 32px" }}>{children}</div>
      {bar}
    </div>
  );
}

// A full-width primary for the thumb zone; one per screen, like Btn.
const Wide = ({ children, quiet }: { children: ReactNode; quiet?: boolean }) => (
  <button className="dx-btn" style={{ width: "100%", height: 48, border: "none", borderRadius: 6, cursor: "default", font: `600 15px ${font}`, background: quiet ? T.fill : T.ink, color: quiet ? T.ink : T.ground }}>{children}</button>
);

function Flow({ items }: { items: [string, ReactNode][] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "56px 40px" }}>
      {items.map(([cap, el]) => (
        <div key={cap}>
          <div style={{ fontFamily: font, fontSize: 13, color: T.ink2, marginBottom: 18 }}>{cap}</div>
          <Phone>{el}</Phone>
        </div>
      ))}
    </div>
  );
}

const Plus = () => (
  <button className="dx-btn" aria-label="Log a meal, weigh-in or session" style={{ width: 32, height: 32, borderRadius: 6, border: "none", background: T.fill, cursor: "default", display: "grid", placeItems: "center" }}>
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M7 2v10M2 7h10" stroke={T.ink} strokeWidth="1.5" strokeLinecap="round" /></svg>
  </button>
);
const TodayTop = () => (
  <div style={{ ...between, alignItems: "center", fontSize: 13, color: T.ink2 }}><span style={nums}>Saturday, Dec 19 · 11 plan days</span><Plus /></div>
);

function MToday({ coach = true }: { coach?: boolean }) {
  return (
    <>
      <TodayTop />
      <div style={{ marginTop: 6 }}><Lead /></div>
      {coach && <CoachLine />}
      <Section name="This week" aside="ramp week 3"><WeekStrip p={P} /><Pillars p={P} /></Section>
      <Section name="Next milestone"><Ladder p={P} /></Section>
    </>
  );
}

const WEEK_START = ["Nov 30", "Dec 7", "Dec 14", "Dec 21", "Dec 28", "Jan 4", "Jan 11", "Jan 18", "Jan 25", "Feb 1", "Feb 8", "Feb 15", "Feb 22", "Mar 1", "Mar 8", "Mar 15", "Mar 22", "Mar 29", "Apr 5"];

// The season as week rows: planned minutes as a ghost bar, done in chalk, this week outlined in cobalt.
function SeasonRows() {
  const w = 168, max = 300;
  return (
    <div>
      {PLAN.map((m, i) => {
        const mile = MILES.find((x) => x.from === i);
        const done = DONE_MIN[i];
        const now = i === NOW;
        return (
          <div key={i}>
            {mile && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, height: 30, paddingLeft: 76 }}>
                <span style={{ width: 14, height: 2, borderRadius: 1, background: mile.next ? P.accent : T.ghost }} />
                <span style={{ ...nums, fontSize: 12, fontWeight: mile.next ? 600 : 500, color: mile.next ? T.ink : T.ink2 }}>{mile.name}</span>
                <span style={{ ...label11, ...nums }}>{mile.sub}</span>
              </div>
            )}
            <div style={{ ...nums, display: "flex", alignItems: "center", height: 22, fontSize: 12 }}>
              <span style={{ width: 24, color: now ? T.ink : T.ink3, fontWeight: now ? 600 : 400 }}>{i + 1}</span>
              <span style={{ width: 52, color: now ? T.ink : T.ink3 }}>{WEEK_START[i]}</span>
              <div style={{ position: "relative", width: w, height: 10 }}>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: (m / max) * w, boxSizing: "border-box", borderRadius: 3, border: `1.5px solid ${now ? P.accent : T.ghost}` }} />
                {done != null && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: (done / max) * w, borderRadius: 3, background: T.ink }} />}
              </div>
              <span style={{ flex: 1, textAlign: "right", color: now ? T.ink : T.ink3 }}>{MARKS[i] ?? (done != null ? `${done} / ${m}` : m)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const WEEK_ROWS: [string, string, string][] = [
  ["Mon 14", "Rest", ""], ["Tue 15", "Muscle-up prep", "40 min ✓"], ["Wed 16", "Rest", ""], ["Thu 17", "Easy run 6.2 km", "38 min ✓"],
  ["Fri 18", "Rest", ""], ["Sat 19", "Long run, up to 13.2 km", "about 1 h 20"], ["Sun 20", "Backup", "18:00 · 20 min"],
];

function MPlan() {
  return (
    <>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Marathon · Apr 11</span><span style={nums}>16 weeks to go</span></div>
      <h1 style={title}>Plan</h1>
      <Section name="This week" aside="2 of 3 sessions" top={24}>
        {WEEK_ROWS.map(([d, n, m], i) => {
          const now = i === 5;
          return (
            <div key={d} style={{ position: "relative", display: "flex", alignItems: "center", height: 36, fontSize: 13 }}>
              {now && <div style={{ position: "absolute", left: -12, top: 9, bottom: 9, width: 2, borderRadius: 1, background: P.accent }} />}
              <span style={{ ...nums, width: 60, color: now ? T.ink : T.ink3, fontWeight: now ? 600 : 400 }}>{d}</span>
              <span style={{ flex: 1, color: n === "Rest" || n === "Backup" ? T.ink3 : T.ink, fontWeight: now ? 600 : 400 }}>{n}</span>
              <span style={{ ...nums, fontSize: 12, color: T.ink2 }}>{m}</span>
            </div>
          );
        })}
      </Section>
      <Section name="To Apr 11" aside="minutes per week">
        <SeasonRows />
      </Section>
    </>
  );
}

// A: four tabs, a live session takes the whole screen.
function MRun() {
  const bar = (
    <div style={{ ...pinned, display: "flex", gap: 12, padding: "14px 24px 34px" }}>
      <div style={{ width: 120 }}><Wide quiet>Pause</Wide></div>
      <Wide>Finish run</Wide>
    </div>
  );
  return (
    <MScreen bar={bar}>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Long run · park</span><span style={nums}>0:35:20</span></div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 36 }}>
        <span style={hero(112)}>5.8</span>
        <span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 10 }}>of up to 13.2 km · about 1 h 20</div>
      <div style={{ position: "relative", height: 44, marginTop: 28 }}>
        <div style={{ position: "absolute", top: 5, left: 0, right: 0, height: 2, background: T.ghost }} />
        <div style={{ position: "absolute", top: 5, left: 0, width: `${(5.8 / 13.2) * 100}%`, height: 2, background: T.ink }} />
        <div style={{ position: "absolute", top: 0, left: "50%", width: 12, height: 12, marginLeft: -6, boxSizing: "border-box", borderRadius: "50%", border: `2px solid ${P.accent}`, background: T.ground }} />
        <div style={{ ...label11, ...nums, position: "absolute", top: 20, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap" }}>turn at 6.6</div>
      </div>
      <div style={{ marginTop: 16 }}>
        {[["Pace", "6:05 /km", "easy is 5:50 – 6:20"], ["Heart rate", "144", "steady"]].map(([k, v, s]) => (
          <div key={k} style={{ display: "flex", alignItems: "center", height: 36, fontSize: 13 }}>
            <span style={{ width: 92, color: T.ink2 }}>{k}</span>
            <span style={{ ...nums, flex: 1 }}>{v}</span>
            <span style={{ fontSize: 12, color: T.ink3 }}>{s}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 32 }}>
        <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
        <div style={{ fontSize: 15, lineHeight: "22px", maxWidth: "34ch" }}>Turn around in 0.8 km. Hold this pace and you finish near 1 h 20.</div>
      </div>
    </MScreen>
  );
}

const FOUR = ["Today", "Plan", "Body", "Coach"];

function MCoach() {
  const bar = (
    <>
      <div style={{ flexShrink: 0, padding: "10px 24px 2px", background: T.ground }}><Ask /></div>
      <TabBar tabs={FOUR} on="Coach" />
    </>
  );
  return (
    <MScreen bar={bar}>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}><span>Saturday, Dec 19</span><span style={nums}>week 3 of 19</span></div>
      <h1 style={title}>Coach</h1>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 20 }}>
        <span style={{ width: 8, height: 8, borderRadius: 4, background: T.positive, flexShrink: 0 }} />
        <span style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600 }}>On track for Apr 11</span>
      </div>
      <p style={{ ...prose, maxWidth: "36ch" }}>Training is on plan. Sleep is the one thing slipping: 6.9 h against 7.5 this week.</p>
      <Section name="Notes"><Notes /></Section>
    </MScreen>
  );
}

const LOGS: [string, string][] = [
  ["Meal or snack", "Protein so far today: 0 of 125 g"],
  ["Weigh-in", "Last: 78.0 kg on Tuesday"],
  ["Unplanned session", "A run, lift or class outside the plan"],
];

function MQuickLog() {
  return (
    <div style={{ height: 844, position: "relative", overflow: "hidden", fontFamily: font }}>
      <MScreen bar={<TabBar tabs={FOUR} on="Today" />}><MToday /></MScreen>
      <div style={{ position: "absolute", inset: 0, background: "rgb(0 0 0 / .55)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "10px 24px 34px", background: T.raised, color: T.ink, borderRadius: "14px 14px 0 0", boxShadow: floating }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.ghost, margin: "0 auto 18px" }} />
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Log</div>
        {LOGS.map(([k, sub]) => (
          <div key={k} style={{ display: "flex", alignItems: "center", height: 60 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15 }}>{k}</div>
              <div style={{ ...nums, fontSize: 12, color: T.ink3, marginTop: 3 }}>{sub}</div>
            </div>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M5 3l4 4-4 4" fill="none" stroke={T.ink3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        ))}
      </div>
    </div>
  );
}

const FourTabs = () => (
  <Flow items={[
    ["Today", <MScreen bar={<TabBar tabs={FOUR} on="Today" />}><MToday /></MScreen>],
    ["Plan", <MScreen bar={<TabBar tabs={FOUR} on="Plan" />}><MPlan /></MScreen>],
    ["Body", <Body3D p={P} />],
    ["Coach", <MCoach />],
    ["+ on Today: quick logs", <MQuickLog />],
    ["Long run started: the tabs give way", <MRun />],
  ]} />
);

const BarStrip = ({ kind }: { kind: TabKind }) => (
  <div style={{ borderRadius: 12, overflow: "hidden", fontFamily: font }}>
    <TabBar tabs={FOUR} on="Today" kind={kind} />
  </div>
);

const MobileTabs = () => (
  <Flow items={[
    ["Today", <MScreen bar={<TabBar tabs={FOUR} on="Today" />}><MToday /></MScreen>],
    ["Plan", <MScreen bar={<TabBar tabs={FOUR} on="Plan" />}><MPlan /></MScreen>],
    ["Long run started: tabs give way", <MRun />],
  ]} />
);

// B: three tabs and the coach docked above them on every screen.
const THREE = ["Today", "Plan", "Body"];
function Dock() {
  return (
    <div style={{ ...pinned, display: "flex", alignItems: "center", gap: 14, padding: "12px 24px" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={label11}>Coach · 07:40</div>
        <div style={{ fontSize: 13, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{COACH_NOW}</div>
      </div>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3.5 8.5 7 5l3.5 3.5" fill="none" stroke={T.ink3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
}
const Docked = ({ on }: { on: string }) => <><Dock /><TabBar tabs={THREE} on={on} /></>;

function MCoachSheet() {
  return (
    <div style={{ height: 844, position: "relative", overflow: "hidden", background: T.ground, color: T.ink, fontFamily: font }}>
      <div style={{ padding: "54px 24px" }}><MToday coach={false} /></div>
      <div style={{ position: "absolute", inset: 0, background: "rgb(0 0 0 / .55)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 640, boxSizing: "border-box", display: "flex", flexDirection: "column", padding: "10px 24px 34px", background: T.raised, borderRadius: "14px 14px 0 0", boxShadow: floating }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.ghost, margin: "0 auto 18px" }} />
        <div style={{ fontSize: 15, fontWeight: 600 }}>Coach</div>
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden", marginTop: 20 }}><Notes /></div>
        <Ask />
      </div>
    </div>
  );
}

const MobileDock = () => (
  <Flow items={[
    ["Today", <MScreen bar={<Docked on="Today" />}><MToday coach={false} /></MScreen>],
    ["Coach pulled up from the dock", <MCoachSheet />],
    ["Plan, coach still docked", <MScreen bar={<Docked on="Plan" />}><MPlan /></MScreen>],
  ]} />
);

// C: no tab bar. Today is a day you swipe; the week strip pulls down into the season.
type PDay = { d: string; n: number; kind: "rest" | "done" | "today" | "backup" };
const PAGER: PDay[] = [
  { d: "M", n: 14, kind: "rest" }, { d: "T", n: 15, kind: "done" }, { d: "W", n: 16, kind: "rest" }, { d: "T", n: 17, kind: "done" },
  { d: "F", n: 18, kind: "rest" }, { d: "S", n: 19, kind: "today" }, { d: "S", n: 20, kind: "backup" },
];

function CTop({ week = "Week 3 · Dec 14 – 20" }: { week?: string }) {
  return (
    <div style={{ ...between, alignItems: "center" }}>
      <span style={{ ...nums, fontSize: 13, color: T.ink2 }}>{week}</span>
      <span style={{ display: "flex", gap: 20, fontSize: 13, fontWeight: 500, color: T.ink2 }}><span>Body</span><span>Coach</span></span>
    </div>
  );
}

function Pager({ sel }: { sel: number }) {
  const mark = (k: PDay["kind"]) =>
    k === "done" ? <span style={{ fontSize: 11, color: T.ink }}>✓</span>
    : k === "today" ? <span style={{ width: 8, height: 8, boxSizing: "border-box", borderRadius: "50%", border: `1.5px solid ${P.accent}` }} />
    : k === "backup" ? <span style={{ width: 4, height: 4, borderRadius: 2, background: T.ghost }} />
    : <span style={{ width: 8, height: 2, borderRadius: 1, background: T.ghost }} />;
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginTop: 16 }}>
        {PAGER.map((x, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "8px 0", borderRadius: 6, boxShadow: i === sel ? `inset 0 0 0 1px ${T.ink2}` : "none" }}>
            <span style={label11}>{x.d}</span>
            <span style={{ ...nums, fontSize: 15, fontWeight: x.kind === "today" ? 650 : 500, color: x.kind === "today" ? T.ink : T.ink2 }}>{x.n}</span>
            <span style={{ height: 12, display: "flex", alignItems: "center" }}>{mark(x.kind)}</span>
          </div>
        ))}
      </div>
      <div style={{ width: 28, height: 3, borderRadius: 2, background: T.ghost, margin: "10px auto 0" }} />
    </div>
  );
}

function DayPillars({ rows }: { rows: [string, string][] }) {
  return (
    <div style={{ marginTop: 28 }}>
      {rows.map(([k, v]) => (
        <div key={k} style={{ display: "flex", alignItems: "center", height: 36, fontSize: 13 }}>
          <span style={{ width: 92, color: T.ink2 }}>{k}</span>
          <span style={nums}>{v}</span>
        </div>
      ))}
    </div>
  );
}

function CToday() {
  const bar = (
    <div style={{ flexShrink: 0, padding: "12px 24px 34px" }}>
      <div style={{ fontSize: 12, color: T.ink3, textAlign: "center", marginBottom: 10 }}>Backup Sun 18:00, 20 min</div>
      <Wide>Start long run</Wide>
    </div>
  );
  return (
    <MScreen bar={bar}>
      <CTop />
      <Pager sel={5} />
      <h1 style={{ ...title, marginTop: 28 }}>Long run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 16 }}>
        <span style={{ fontSize: 15, color: T.ink2, marginRight: 2 }}>up to</span>
        <span style={hero(64)}>13.2</span>
        <span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20 · 09:00 · park</div>
      <p style={prose}>Easy, about 6:00 /km. You should be able to talk in full sentences the whole way.</p>
      <CoachLine />
      <DayPillars rows={[["Sleep", "7.0 h last night"], ["Protein", "log meals as you go"]]} />
    </MScreen>
  );
}

function CPast() {
  return (
    <MScreen bar={<div style={{ flexShrink: 0, padding: "12px 24px 34px" }}><Wide quiet>Back to today</Wide></div>}>
      <CTop />
      <Pager sel={3} />
      <div style={{ fontSize: 13, color: T.ink2, marginTop: 28 }}>Thursday, Dec 17 · 07:02 · home</div>
      <h1 style={title}>Easy run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 16 }}>
        <span style={hero(64)}>6.2</span>
        <span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>38 min · 6:08 /km · done ✓</div>
      <DayPillars rows={[["Heart rate", "142 avg"], ["Felt", "easy, RPE 4"], ["Protein", "126 g"], ["Sleep", "7.4 h"]]} />
      <div style={{ marginTop: 28 }}>
        <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
        <div style={{ fontSize: 15, lineHeight: "22px", maxWidth: "34ch" }}>{DONE[1].coach}</div>
      </div>
    </MScreen>
  );
}

function CSeason() {
  return (
    <MScreen>
      <CTop week="Marathon · Apr 11 · 16 weeks to go" />
      <div style={{ ...label11, margin: "20px 0 8px" }}>Minutes per week, planned and done</div>
      <SeasonRows />
      <div style={{ width: 28, height: 3, borderRadius: 2, background: T.ghost, margin: "16px auto 0" }} />
    </MScreen>
  );
}

const MobileHome = () => (
  <Flow items={[
    ["Today", <CToday />],
    ["Swiped back to Thursday", <CPast />],
    ["Week strip pulled down", <CSeason />],
  ]} />
);

// ── gallery entry ────────────────────────────────────────────────────────────
export const screens: MockScreen[] = [
  {
    id: "shell-tabs",
    title: "Four tabs, every screen",
    why: "The chosen structure: Today, Plan, Body and Coach. Logging is not a tab, so quick logs open from + on Today and a live session takes the whole screen.",
    frame: "window",
    variants: [
      { name: "Today · Plan · Body · Coach", note: "Each tab leads with one thing: today's session, this week, the body map, and the coach's verdict. Drag the figure on Body.", render: () => <FourTabs /> },
    ],
  },
  {
    id: "shell-tabbar",
    title: "Tab bar",
    why: "Four tabs leave room for a choice the old five-slot bar never had: words alone, or words with a line icon.",
    frame: "card",
    variants: [
      { name: "Icon and word (chosen)", note: "The native pattern and the fastest to hit without reading; Plan and Coach icons are generic.", render: () => <BarStrip kind="icons" /> },
      { name: "Words", note: "The calmest and impossible to misread; less like a native iOS tab bar.", render: () => <BarStrip kind="words" /> },
      { name: "Word and mark", note: "Words with a short chalk line under the current tab; clearer at a glance, one more mark.", render: () => <BarStrip kind="mark" /> },
    ],
  },
  {
    id: "shell-mobile",
    title: "App structure, phone (compared)",
    why: "Peak is designed for the phone first. The structure has to put today's session under your thumb, keep the plan one move away, and give a live session the whole screen.",
    frame: "window",
    variants: [
      { name: "Four tabs", note: "Today, Plan, Body and Coach in a flat tab bar; a live session takes the whole screen. The most familiar, but the coach is a tab you have to visit.", render: () => <MobileTabs /> },
      { name: "Coach dock", note: "Three tabs, with the coach's latest line docked above them on every screen; it pulls up into the full journal. Always present, at the cost of a standing bar.", render: () => <MobileDock /> },
      { name: "One home", note: "No tab bar: Today is a day you swipe through, the week strip pulls down into the season, and Body and Coach open from the top. Calmest, but Body is easier to miss.", render: () => <MobileHome /> },
    ],
  },
  {
    id: "shell-app",
    title: "App structure, desktop window (later)",
    why: "Kept for comparison: the same four places in a desktop window, for when Peak gets a desktop layout.",
    frame: "window",
    variants: [
      { name: "Sidebar", note: "Four places and your goals in a quiet left sidebar; detail opens in a right drawer (click a session). Familiar and grows with more goals, at the cost of 220px.", render: () => <ShellSidebar /> },
      { name: "Coach alongside", note: "The coach is a standing pane on the right and the tabs move into the title bar. The AI is always one glance away, but it competes for attention all day.", render: () => <ShellCoach /> },
      { name: "Season timeline", note: "Time is the navigation: the build to Apr 11 runs across the top and the week sits under it. Plan and Today become one screen; Body and Coach open as drawers.", render: () => <ShellTimeline /> },
    ],
  },
];
