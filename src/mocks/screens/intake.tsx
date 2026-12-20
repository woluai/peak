// Intake mocks: goal, commitment, and the up-front honest gap.
import { useState, type CSSProperties, type ReactNode } from "react";
import type { MockScreen } from "../kit";
import { C, mono, radius, hexA } from "../../theme";
import { Chip, Kicker, PrimaryButton, inputStyle } from "../../components/ui";

// ── Shared bits ───────────────────────────────────────────────────────────────
function Page({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div style={{ minHeight: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, padding: "54px 20px 20px" }}>{children}</div>
      {footer && <div style={{ position: "sticky", bottom: 0, background: C.screen, padding: "12px 20px 26px", borderTop: `1px solid ${C.line}` }}>{footer}</div>}
    </div>
  );
}

function Title({ kicker, children, sub }: { kicker: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <Kicker>{kicker}</Kicker>
      <h1 style={{ margin: "8px 0 0", fontSize: 27, lineHeight: 1.18, letterSpacing: "-0.8px", color: C.ink }}>{children}</h1>
      {sub && <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.45, marginTop: 8 }}>{sub}</div>}
    </div>
  );
}

const Coach = ({ children }: { children: ReactNode }) => (
  <div style={{ fontSize: 15.5, lineHeight: 1.5, color: C.ink, margin: "0 24px 16px 0" }}>{children}</div>
);

const Me = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
    <div style={{ fontSize: 15, color: C.ink, background: C.card, padding: "10px 14px", borderRadius: "18px 18px 4px 18px", maxWidth: "80%" }}>{children}</div>
  </div>
);

const Num = ({ children, color = C.ink }: { children: ReactNode; color?: string }) => (
  <span style={{ fontFamily: mono, fontWeight: 700, color }}>{children}</span>
);

/** Flat label → value row; the only "container" is a hairline. */
function Row({ label, value, color }: { label: string; value: ReactNode; color?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.line}` }}>
      <span style={{ fontSize: 13, color: C.sub }}>{label}</span>
      <span style={{ fontSize: 13.5, color: color ?? C.ink, fontWeight: 600, textAlign: "right" }}>{value}</span>
    </div>
  );
}

function Composer({ placeholder }: { placeholder: string }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <input aria-label={placeholder} placeholder={placeholder} style={{ ...inputStyle, borderRadius: radius.pill }} />
      <button aria-label="Send" style={{ width: 46, height: 46, flexShrink: 0, borderRadius: "50%", border: "none", background: C.accent, color: "#0a0b0d", fontSize: 19, fontWeight: 700 }}>→</button>
    </div>
  );
}

const plainButton: CSSProperties = { background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left", font: "inherit", color: "inherit" };

// ── 1. Goal ───────────────────────────────────────────────────────────────────
function GoalChat() {
  const [extra, setExtra] = useState<string | null>(null);
  return (
    <Page footer={<Composer placeholder="Say it your way" />}>
      <Title kicker="Intake · 1 of 3">Your goal</Title>
      <Coach>What do you want to be able to do, Alex?</Coach>
      <Me>I want to run a marathon in April</Me>
      <Coach>Good. That is an event with a fixed date, so everything counts back from it.</Coach>
      <div style={{ borderLeft: `3px solid ${C.accent}`, paddingLeft: 14, marginBottom: 18 }}>
        <Kicker>Event</Kicker>
        <div style={{ fontSize: 19, fontWeight: 700, color: C.ink, margin: "4px 0 2px" }}>Finish a marathon</div>
        <div style={{ fontSize: 13, color: C.sub }}>Sun Apr 11 2027 · <Num>16</Num> weeks away</div>
      </div>
      <Coach>Anything else you're after? It would come second to the race.</Coach>
      {extra ? (
        <>
          <Me>{extra}</Me>
          <Coach>
            {extra === "No, just the race"
              ? "Just the race it is. Next: how much can you commit?"
              : "Added as your second goal. I'll keep it small while the marathon leads. Next: how much can you commit?"}
          </Coach>
        </>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" }}>
          {["A strict muscle-up", "Bench 225", "Get to 15% body fat", "No, just the race"].map((r) => (
            <Chip key={r} onClick={() => setExtra(r)}>{r}</Chip>
          ))}
        </div>
      )}
    </Page>
  );
}

const TYPES = [
  { id: "Event", example: "Run a marathon", done: "You cross the line", color: C.mint, ask: "Sun Apr 11 2027" },
  { id: "Skill", example: "Do a muscle-up", done: "One strict rep", color: C.orange, ask: "No date needed" },
  { id: "Performance", example: "Bench 225", done: "A logged lift", color: C.accent, ask: "Target: 225 lb" },
  { id: "Body composition", example: "Get to 15% body fat", done: "Measured in range", color: C.blue, ask: "Target: 15%" },
  { id: "Potential", example: "Be as fit as I can be", done: "Never ends. Your Peak Score climbs", color: C.ink, ask: "Weakest area first" },
];

function GoalPicker() {
  const [sel, setSel] = useState("Event");
  return (
    <Page footer={<PrimaryButton>Continue</PrimaryButton>}>
      <Title kicker="Intake · 1 of 3">What are you training for?</Title>
      {TYPES.map((t) => {
        const on = sel === t.id;
        return (
          <button
            key={t.id}
            aria-pressed={on}
            onClick={() => setSel(t.id)}
            style={{ ...plainButton, display: "block", width: "100%", marginBottom: 10, padding: "16px 16px", borderRadius: 18, background: on ? hexA(C.accent, 0.1) : C.card, border: `1px solid ${on ? C.accent : "transparent"}` }}
          >
            <div style={{ fontFamily: mono, fontSize: 10, letterSpacing: "1.5px", textTransform: "uppercase", color: t.color }}>{t.id}</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: C.ink, letterSpacing: "-0.5px", marginTop: 5 }}>{t.example}</div>
            <div style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{t.done}</div>
            {on && <div style={{ fontFamily: mono, fontSize: 13, color: C.accent, marginTop: 10 }}>{t.ask}</div>}
          </button>
        );
      })}
    </Page>
  );
}

// Stand-in for the LLM parser, just enough to make the mock react to typing.
const PARSES: { match: RegExp; type: string; goal: string; done: string; first: string }[] = [
  { match: /marathon/i, type: "Event", goal: "Finish a marathon", done: "You finish the race", first: "Long run 16 km" },
  { match: /muscle.?up/i, type: "Skill", goal: "First strict muscle-up", done: "One strict rep", first: "10 strict pull-ups (now 7)" },
  { match: /bench|squat|deadlift/i, type: "Performance", goal: "Hit a lift target", done: "A logged set at the number", first: "A baseline set this week" },
  { match: /body ?fat|lean|%/i, type: "Body composition", goal: "Reach a body-fat target", done: "Measured in range", first: "A starting measurement" },
  { match: /\bfit/i, type: "Potential", goal: "Be as fit as I can be", done: "Never ends", first: "Test your weakest area" },
];

function GoalField() {
  const [text, setText] = useState("I want to run a marathon on April 11");
  const p = PARSES.find((x) => x.match.test(text));
  return (
    <Page footer={<PrimaryButton disabled={!p}>That's my goal</PrimaryButton>}>
      <Title kicker="Intake · 1 of 3">Say what you want</Title>
      <textarea
        aria-label="Your goal"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        style={{ ...inputStyle, fontFamily: "inherit", fontSize: 21, lineHeight: 1.35, resize: "none", borderColor: p ? hexA(C.accent, 0.5) : C.line2 }}
      />
      {p ? (
        <div style={{ marginTop: 22 }}>
          <Kicker>Peak reads this as</Kicker>
          <div style={{ fontSize: 23, fontWeight: 700, color: C.ink, letterSpacing: "-0.6px", margin: "8px 0 14px" }}>{p.goal}</div>
          <Row label="Type" value={p.type} />
          <Row label="Date" value={/april/i.test(text) ? "Sun Apr 11 2027" : "No date yet"} />
          <Row label="Done when" value={p.done} />
          <Row label="First milestone" value={p.first} color={C.accent} />
        </div>
      ) : (
        <div style={{ marginTop: 22, fontSize: 14, color: C.sub }}>Name an event, a skill, a number, or a body-fat target.</div>
      )}
      <div style={{ marginTop: 30 }}>
        <Kicker>Or start from</Kicker>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {["Do a muscle-up", "Bench 225", "Be as fit as I can be"].map((s) => (
            <Chip key={s} onClick={() => setText(s)}>{s}</Chip>
          ))}
        </div>
      </div>
    </Page>
  );
}

// ── 2. Commitment ─────────────────────────────────────────────────────────────
const RAMP = "Week 1 is 2 × 25 min plus a short Saturday run on purpose. You reach 3 × 45 plus the long run from week 5. The first two months are about making this automatic.";

function CommitChat() {
  const [bed, setBed] = useState<string | null>("23:00");
  return (
    <Page footer={bed ? <PrimaryButton>Build my plan</PrimaryButton> : <Composer placeholder="Another bedtime" />}>
      <Title kicker="Intake · 2 of 3">What can you give it?</Title>
      <Coach>How many days a week can you really train? Count the bad weeks too.</Coach>
      <Me>4 days</Me>
      <Coach>And how long per session?</Coach>
      <Me>45 minutes</Me>
      <Coach>Marathons need one long run a week that outgrows <Num>45 minutes</Num>. Which day, and how long can you give it?</Coach>
      <Me>Saturdays, up to 2 h 30</Me>
      <Coach>Food: nothing, just hit protein, or a full calorie target?</Coach>
      <Me>Just protein</Me>
      <Coach>That's <Num>125 g</Num> a day for you. Last one: you want <Num>7.5 h</Num> of sleep. What bedtime can you protect?</Coach>
      {bed ? (
        <>
          <Me>
            <button style={plainButton} onClick={() => setBed(null)} aria-label="Change bedtime">{bed}</button>
          </Me>
          <Coach>Locked. 4 days: <Num>3 × 45 min</Num> + Saturday long run up to <Num>2 h 30</Num>. Protein, lights out <Num>{bed}</Num>. {RAMP}</Coach>
        </>
      ) : (
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          {["22:30", "23:00", "23:30"].map((t) => <Chip key={t} onClick={() => setBed(t)}>{t}</Chip>)}
        </div>
      )}
    </Page>
  );
}

function Segmented<T extends string | number>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div style={{ display: "flex", gap: 4, background: C.inner, borderRadius: radius.lg, padding: 4 }}>
      {options.map(([v, label]) => (
        <button
          key={v}
          aria-pressed={v === value}
          onClick={() => onChange(v)}
          style={{ flex: 1, padding: "10px 4px", border: "none", borderRadius: radius.md, cursor: "pointer", fontSize: 13.5, fontWeight: 700, background: v === value ? C.accent : "transparent", color: v === value ? "#0a0b0d" : C.sub }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Stepper({ label, value, onStep }: { label: string; value: string; onStep: (d: number) => void }) {
  const btn: CSSProperties = { width: 40, height: 40, borderRadius: "50%", border: `1px solid ${C.line2}`, background: C.card, color: C.ink, fontSize: 20, cursor: "pointer" };
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ fontSize: 15, fontWeight: 600, color: C.ink }}>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button style={btn} onClick={() => onStep(-1)} aria-label={`Less: ${label}`}>−</button>
        <span style={{ fontFamily: mono, fontSize: 22, fontWeight: 700, color: C.accent, minWidth: 64, textAlign: "center" }}>{value}</span>
        <button style={btn} onClick={() => onStep(1)} aria-label={`More: ${label}`}>+</button>
      </div>
    </div>
  );
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const clock = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
const hours = (min: number) => clock(min).replace(":", " h ");

function CommitSheet() {
  const [days, setDays] = useState(4);
  const [mins, setMins] = useState(45);
  const [longDay, setLongDay] = useState("Sat");
  const [long, setLong] = useState(150);
  const [food, setFood] = useState("protein");
  const [sleep, setSleep] = useState(7.5);
  const block: CSSProperties = { padding: "18px 0", borderTop: `1px solid ${C.line}` };
  const label: CSSProperties = { fontSize: 15, fontWeight: 600, color: C.ink, marginBottom: 10 };
  const note: CSSProperties = { fontSize: 12.5, color: C.sub, marginTop: 8 };
  return (
    <Page
      footer={
        <>
          <div style={{ fontSize: 13, color: C.sub, marginBottom: 10 }}>
            Up to <Num color={C.accent}>{hours((days - 1) * mins + long)}</Num> of training a week, long run included
          </div>
          <PrimaryButton>Commit to this</PrimaryButton>
        </>
      }
    >
      <Title kicker="Intake · 2 of 3" sub="Pick what you'll do on an average week, not your best one. You can change it later.">Your commitment</Title>
      <div style={block}><Stepper label="Days a week" value={String(days)} onStep={(d) => setDays(clamp(days + d, 1, 7))} /></div>
      <div style={block}>
        <div style={label}>Minutes a session</div>
        <Segmented options={[[30, "30"], [45, "45"], [60, "60"], [90, "90"]]} value={mins} onChange={setMins} />
      </div>
      <div style={block}>
        <Stepper label="Long run" value={clock(long)} onStep={(d) => setLong(clamp(long + d * 15, 60, 180))} />
        <div style={{ ...note, marginBottom: 10 }}>One of your days, separate from session length. This is its maximum.</div>
        <Segmented options={DAYS.map((d): [string, string] => [d, d])} value={longDay} onChange={setLongDay} />
      </div>
      <div style={block}>
        <div style={label}>Nutrition</div>
        <Segmented options={[["none", "None"], ["protein", "Hit protein"], ["full", "Full calories"]]} value={food} onChange={setFood} />
        <div style={note}>
          {food === "none" ? "Training and sleep only." : food === "protein" ? "125 g protein a day (1.6 g/kg)." : "125 g protein plus a daily calorie target."}
        </div>
      </div>
      <div style={block}>
        <Stepper label="Sleep" value={`${sleep} h`} onStep={(d) => setSleep(clamp(sleep + d * 0.5, 6, 9.5))} />
        <div style={note}>Bedtime 23:00</div>
      </div>
    </Page>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOT = ["07:00", "07:00", "07:00", "07:00", "07:00", "09:00", "18:00"];

function WeekBuilder() {
  const [on, setOn] = useState([0, 1, 3, 5]);
  const [mins, setMins] = useState(45);
  const [long, setLong] = useState(150);
  const hasLong = on.includes(5); // Saturday is the long-run day
  const short = on.length - (hasLong ? 1 : 0);
  const toggle = (i: number) => setOn(on.includes(i) ? on.filter((x) => x !== i) : [...on, i]);
  return (
    <Page footer={<PrimaryButton disabled={on.length === 0}>Commit to this week</PrimaryButton>}>
      <Title kicker="Intake · 2 of 3" sub="Tap the days you can actually train.">Build your week</Title>
      <div style={{ display: "flex", gap: 6 }}>
        {DAYS.map((d, i) => {
          const sel = on.includes(i);
          const isLong = i === 5;
          return (
            <button key={d} aria-pressed={sel} aria-label={`${d} ${SLOT[i]}${isLong ? " long run" : ""}`} onClick={() => toggle(i)} style={{ ...plainButton, flex: 1, textAlign: "center" }}>
              <div style={{ height: 180, borderRadius: radius.lg, background: C.inner, display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
                <div style={{ width: "100%", height: sel ? `${30 + (isLong ? long : mins) * 0.75}px` : 0, background: isLong ? C.mint : C.accent, color: "#0a0b0d", transition: "height .2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, justifyContent: "flex-start", paddingTop: sel ? 8 : 0, fontFamily: mono, fontSize: 12, fontWeight: 700 }}>
                  {sel && (isLong ? <><span>{clock(long)}</span><span style={{ fontSize: 9 }}>LONG</span></> : mins)}
                </div>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: sel ? C.ink : C.muted, marginTop: 8 }}>{d}</div>
              <div style={{ fontFamily: mono, fontSize: 9.5, color: C.muted, marginTop: 2, visibility: sel ? "visible" : "hidden" }}>{SLOT[i]}</div>
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", margin: "26px 0 6px", fontSize: 13, color: C.sub }}>
        <span>Minutes a session</span>
        <span><Num color={C.accent}>{short} × {mins}</Num>{hasLong && <> + <Num color={C.mint}>{clock(long)}</Num></>} = <Num>{hours(short * mins + (hasLong ? long : 0))}</Num></span>
      </div>
      <input aria-label="Minutes a session" type="range" min={20} max={90} step={5} value={mins} onChange={(e) => setMins(Number(e.target.value))} style={{ width: "100%", accentColor: C.accent, marginBottom: 14 }} />
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13, color: C.sub }}>
        <span>Saturday long run, up to</span>
        <Num color={C.mint}>{hasLong ? hours(long) : "off"}</Num>
      </div>
      <input aria-label="Saturday long run time" type="range" min={60} max={180} step={15} value={long} disabled={!hasLong} onChange={(e) => setLong(Number(e.target.value))} style={{ width: "100%", accentColor: C.mint, marginBottom: 22 }} />
      <Row label="If you miss one" value="Sun 18:00, 20 min" />
      <Row label="Nutrition" value="Protein, 125 g a day" />
      <Row label="Sleep" value="7.5 h, bed at 23:00" />
      <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.5, marginTop: 14 }}>{RAMP}</div>
    </Page>
  );
}

// ── 3. Honest gap (Alex first offers 2 × 30 min) ──────────────────────────────
const OPTIONS = [
  { id: "more", tag: "Train more", title: "4 days × 45 min", out: "Marathon stays on April 11. Saturday's long run is separate from the 45 min and grows to 2 h 30, your long-run time, by March." },
  { id: "later", tag: "Move the date", title: "Fall marathon, Oct 2027", out: "Needs 3 days × 45 min and long Saturdays. 2 × 30 is too little for any date." },
  { id: "smaller", tag: "Smaller first goal", title: "A faster 10 km on April 11", out: "Fits your 2 × 30. The marathon waits until you can give it more." },
];

function GapChat() {
  const [pick, setPick] = useState<string | null>(null);
  return (
    <Page footer={<PrimaryButton disabled={!pick}>{pick ? `Plan for: ${OPTIONS.find((o) => o.id === pick)?.title}` : "Choose one to continue"}</PrimaryButton>}>
      <Title kicker="Intake · before we start">Straight answer</Title>
      <Me>2 days a week, 30 minutes</Me>
      <Coach>
        That won't get you to a marathon on April 11. <Num>30 min</Num> is about <Num>5 km</Num> at your pace. Before race day your long run needs to reach about <Num>25 km</Num>, and <Num>2 × 30</Num> can't build that.
      </Coach>
      <Coach>Nothing wrong with having two half hours. It just buys a different result. Which do you want?</Coach>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          aria-pressed={pick === o.id}
          onClick={() => setPick(o.id)}
          style={{ ...plainButton, display: "block", width: "100%", marginBottom: 10, padding: 15, borderRadius: radius.xl, background: pick === o.id ? hexA(C.accent, 0.1) : C.card, border: `1px solid ${pick === o.id ? C.accent : "transparent"}` }}
        >
          <Kicker>{o.tag}</Kicker>
          <div style={{ fontSize: 17, fontWeight: 700, color: C.ink, margin: "5px 0 3px" }}>{o.title}</div>
          <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.45 }}>{o.out}</div>
        </button>
      ))}
    </Page>
  );
}

const COMPARE: [string, string, string][] = [
  ["Days a week", "2", "4"],
  ["Minutes a session", "30", "45"],
  ["Long-run time", "none", "up to 2:30"],
  ["Weekly running", "1 h", "3 h+"],
  ["Longest run", "5 km", "25 km"],
  ["On April 11", "No", "Finish"],
];

function GapCompare() {
  const cols: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 88px 88px", alignItems: "center", gap: 8 };
  return (
    <Page>
      <Title kicker="Intake · before we start" sub="Here is the difference, so you can decide before we plan anything.">
        2 × 30 won't finish a marathon by April 11.
      </Title>
      <div style={{ ...cols, paddingBottom: 8 }}>
        <span />
        <span style={{ fontFamily: mono, fontSize: 10, color: C.orange, textTransform: "uppercase", letterSpacing: 1, textAlign: "right" }}>You offered</span>
        <span style={{ fontFamily: mono, fontSize: 10, color: C.accent, textTransform: "uppercase", letterSpacing: 1, textAlign: "right" }}>It takes</span>
      </div>
      {COMPARE.map(([label, mine, need]) => (
        <div key={label} style={{ ...cols, padding: "13px 0", borderTop: `1px solid ${C.line}` }}>
          <span style={{ fontSize: 13, color: C.sub }}>{label}</span>
          <span style={{ textAlign: "right", fontSize: 14 }}><Num color={C.orange}>{mine}</Num></span>
          <span style={{ textAlign: "right", fontSize: 14 }}><Num color={C.accent}>{need}</Num></span>
        </div>
      ))}
      <div style={{ marginTop: 26 }}>
        <PrimaryButton>I'll do 4 days, Saturdays to 2:30</PrimaryButton>
      </div>
      <div style={{ marginTop: 14 }}>
        {OPTIONS.slice(1).map((o) => (
          <button key={o.id} style={{ ...plainButton, display: "flex", width: "100%", alignItems: "center", gap: 12, padding: "14px 0", borderTop: `1px solid ${C.line}` }}>
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: C.ink }}>{o.title}</span>
              <span style={{ display: "block", fontSize: 12.5, color: C.sub, marginTop: 3, lineHeight: 1.4 }}>{o.out}</span>
            </span>
            <span style={{ color: C.accent, fontSize: 18 }}>→</span>
          </button>
        ))}
      </div>
    </Page>
  );
}

const DATES = [
  { id: 0, label: "Apr 11", stretch: 1 },
  { id: 1, label: "Jun 2027", stretch: 1.2 },
  { id: 2, label: "Oct 2027", stretch: 1.45 },
];

/** ponytail: illustrative linear fit (2×30 → ~6 km), capped by long-run time at 6:00 /km; the real range comes from the planner. */
function longRun(days: number, mins: number, long: number, stretch: number) {
  const km = Math.max(4, (6 + (days * mins - 60) * 0.2) * stretch);
  const cap = long / 6;
  return { lo: Math.round(Math.min(km * 0.93, cap)), hi: Math.round(Math.min(km, cap)) };
}

function GapSlider() {
  const [days, setDays] = useState(2);
  const [mins, setMins] = useState(30);
  const [long, setLong] = useState(150);
  const [date, setDate] = useState(0);
  const { lo, hi } = longRun(days, mins, long, DATES[date].stretch);
  const [verdict, color] =
    lo >= 25 ? ["On track to finish", C.accent] : hi >= 23 ? ["Possible, with no margin", C.orange] : ["Not enough to finish a marathon", C.red];
  const slider = (label: string, value: string, v: number, set: (n: number) => void, min: number, max: number, step: number) => (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.sub, marginBottom: 6 }}>
        <span>{label}</span>
        <Num>{value}</Num>
      </div>
      <input aria-label={label} type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} style={{ width: "100%", accentColor: C.accent }} />
    </div>
  );
  return (
    <Page footer={<PrimaryButton>{lo < 25 ? "Keep my time, aim for a faster 10 km" : "Use this plan"}</PrimaryButton>}>
      <Title kicker="Intake · before we start">What your time buys</Title>
      <div style={{ fontSize: 13, color: C.sub }}>Longest run you can build to</div>
      <div style={{ fontFamily: mono, fontSize: 52, fontWeight: 700, color, letterSpacing: "-2px", margin: "4px 0" }}>
        {lo === hi ? hi : `${lo}–${hi}`}<span style={{ fontSize: 18, marginLeft: 6 }}>km</span>
      </div>
      <div style={{ fontSize: 17, fontWeight: 700, color: C.ink }}>{verdict}</div>
      {/* Range bar with the finish threshold marked. */}
      <div style={{ position: "relative", height: 10, borderRadius: 5, background: C.inner, margin: "18px 0 6px" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, left: `${(lo / 32) * 100}%`, width: `${Math.max(3, ((hi - lo) / 32) * 100)}%`, background: color, borderRadius: 5 }} />
        <div style={{ position: "absolute", top: -5, bottom: -5, left: `${(25 / 32) * 100}%`, width: 2, background: C.ink }} />
      </div>
      <div style={{ fontSize: 11.5, color: C.muted, textAlign: "right", marginBottom: 28 }}>Marker: the ~25 km a finish needs</div>
      {slider("Days a week", String(days), days, setDays, 2, 5, 1)}
      {slider("Minutes a session", String(mins), mins, setMins, 30, 60, 15)}
      {/* Max 2:45 so the mock never shows a longer run than a first marathon plan would. */}
      {slider("Long run", clock(long), long, setLong, 60, 165, 15)}
      <div style={{ fontSize: 13, color: C.sub, marginBottom: 8 }}>Race date</div>
      <Segmented options={DATES.map((d): [number, string] => [d.id, d.label])} value={date} onChange={setDate} />
      <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.5, marginTop: 16 }}>
        Saturday's long run is separate from your session length. {hours(long)} caps your longest run near {Math.round(long / 6)} km.
        {lo >= 25 && date === 0 && " That is enough to finish on Apr 11, not to race it."}
      </div>
    </Page>
  );
}

export const screens: MockScreen[] = [
  {
    id: "intake-goal",
    title: "Goal",
    frame: "phone",
    why: "Turn what the user says they want into a typed goal (event, skill, performance, body composition or potential) that a plan can be built on.",
    variants: [
      { name: "Coach chat", note: "Conversational with suggestion replies; feels like a coach and catches second goals, but is the slowest to finish.", render: () => <GoalChat /> },
      { name: "Goal-type cards", note: "Five big examples show what Peak can plan; fast and clear, but forces the user to sort their own goal into a box.", render: () => <GoalPicker /> },
      { name: "One field, live parse", note: "Type it your way and watch the typed goal appear; the quickest path, but leans on the parser being right.", render: () => <GoalField /> },
    ],
  },
  {
    id: "intake-commitment",
    title: "Commitment",
    frame: "phone",
    why: "Capture commitment (days, minutes, long-run time, nutrition, sleep) as a first-class record the coach can plan against and renegotiate.",
    variants: [
      { name: "Chat answers", note: "One question at a time with room for honesty nudges; easy to answer, harder to review or edit.", render: () => <CommitChat /> },
      { name: "One sheet", note: "Every commitment on one editable screen with a live weekly total; efficient and reusable for later edits, but form-like.", render: () => <CommitSheet /> },
      { name: "Week builder", note: "Tap real training days and watch the minutes stack up; commits to when as well as how much, at the cost of more decisions.", render: () => <WeekBuilder /> },
    ],
  },
  {
    id: "intake-honest-gap",
    title: "Honest gap",
    frame: "phone",
    why: "Before any plan starts, say plainly that 2 × 30 min cannot reach an April marathon and offer a way forward, without shaming.",
    variants: [
      { name: "Coach says it", note: "A plain message with three choice cards; the most human, though the numbers live inside sentences.", render: () => <GapChat /> },
      { name: "Offered vs needed", note: "Side-by-side numbers make the gap undeniable; clearest evidence, but reads colder and favours training more.", render: () => <GapCompare /> },
      { name: "Trade-off sliders", note: "Move days, minutes, long-run time or date and watch the predicted range respond; the user finds the trade themselves, but can game the model.", render: () => <GapSlider /> },
    ],
  },
];
