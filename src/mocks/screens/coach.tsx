// Coach mocks. Voice rules come from docs/VISION.md "The coach keeps it real":
// behavior + numbers + outcome + a way forward, never a verdict on the person.
import { useState, type CSSProperties, type ReactNode } from "react";
import { C, mono, radius, hexA } from "../../theme";
import { Card, Chip, GhostButton, PrimaryButton } from "../../components/ui";
import type { MockScreen } from "../kit";

// ── Shared bits ───────────────────────────────────────────────────────────────
const T: Record<"body" | "sub" | "label", CSSProperties> = {
  body: { fontSize: 14.5, lineHeight: 1.5, color: C.ink2 },
  sub: { fontSize: 12.5, lineHeight: 1.45, color: C.sub },
  label: { fontFamily: mono, fontSize: 10.5, letterSpacing: 1.2, textTransform: "uppercase", color: C.muted },
};
const row: CSSProperties = { display: "flex", alignItems: "center", gap: 10 };
const stack = (gap: number): CSSProperties => ({ display: "flex", flexDirection: "column", gap });
const N = ({ children, c = C.ink }: { children: ReactNode; c?: string }) => (
  <span style={{ fontFamily: mono, fontWeight: 700, color: c }}>{children}</span>
);

/** Buttons that resolve into the coach's answer, with a way back. */
function Choices({ options, inline }: { options: { label: string; reply: ReactNode }[]; inline?: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  if (picked != null)
    return (
      <div style={stack(8)}>
        <div style={{ ...T.body, fontSize: 13.5 }}><N c={C.accent}>✓</N> {options[picked].reply}</div>
        <button onClick={() => setPicked(null)} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, cursor: "pointer", color: C.blue, fontSize: 12.5, fontWeight: 600 }}>Change</button>
      </div>
    );
  return (
    <div style={inline ? { display: "flex", flexWrap: "wrap", gap: 8 } : stack(8)}>
      {options.map((o, i) =>
        i === 0 ? (
          <PrimaryButton key={o.label} onClick={() => setPicked(i)} style={{ fontSize: 13.5, padding: "11px 14px", width: inline ? "auto" : "100%" }}>{o.label}</PrimaryButton>
        ) : (
          <GhostButton key={o.label} onClick={() => setPicked(i)} style={{ padding: "11px 14px" }}>{o.label}</GhostButton>
        ),
      )}
    </div>
  );
}

function TabBar() {
  return (
    <div style={{ display: "flex", borderTop: `1px solid ${C.line}`, padding: "12px 0 24px", background: C.screen, flexShrink: 0 }}>
      {["Today", "Plan", "Coach", "You"].map((t) => (
        <div key={t} style={{ flex: 1, textAlign: "center", fontSize: 12, fontWeight: t === "Coach" ? 700 : 500, color: t === "Coach" ? C.accent : C.muted }}>{t}</div>
      ))}
    </div>
  );
}

function Composer({ placeholder = "Message your coach" }: { placeholder?: string }) {
  const [text, setText] = useState("");
  return (
    <div style={{ ...row, margin: "8px 16px 12px", background: C.card, borderRadius: radius.pill, padding: "6px 6px 6px 16px", flexShrink: 0 }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} style={{ flex: 1, minWidth: 0, background: "none", border: "none", outline: "none", color: C.ink, fontSize: 14 }} />
      <button aria-label="Send" onClick={() => setText("")} style={{ width: 34, height: 34, borderRadius: 17, border: "none", cursor: "pointer", background: text ? C.accent : C.inner, color: text ? "#0a0b0d" : C.muted, fontWeight: 700 }}>↑</button>
    </div>
  );
}

/** Full-height tab screen: header, scroll area, composer, tabs. anchorBottom keeps a chat at its latest message. */
function TabScreen({ title, meta, anchorBottom, placeholder, children }: { title: string; meta: string; anchorBottom?: boolean; placeholder?: string; children: ReactNode }) {
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "54px 20px 12px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontSize: 26, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>{title}</div>
        <div style={T.label}>{meta}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "flex", flexDirection: anchorBottom ? "column-reverse" : "column" }}>
        <div style={{ ...stack(14), padding: "8px 16px 12px", flexShrink: 0 }}>{children}</div>
      </div>
      <Composer placeholder={placeholder} />
      <TabBar />
    </div>
  );
}

const Coach = ({ children }: { children: ReactNode }) => <div style={{ ...T.body, maxWidth: 318 }}>{children}</div>;
const Me = ({ children }: { children: ReactNode }) => (
  <div style={{ ...T.body, alignSelf: "flex-end", maxWidth: 280, background: hexA(C.accent, 0.14), color: C.ink, padding: "9px 14px", borderRadius: "18px 18px 4px 18px" }}>{children}</div>
);
const Day = ({ children }: { children: ReactNode }) => <div style={{ ...T.label, textAlign: "center" }}>{children}</div>;

// ── 1. Coach tab ──────────────────────────────────────────────────────────────
function Thread() {
  return (
    <TabScreen title="Coach" meta="Week 3 · streak 11" anchorBottom>
      <Day>Thu Dec 17</Day>
      <Coach>Thursday done. That's <N>2 of 3</N> this week and an <N>11</N> day streak. How did it feel?</Coach>
      <Me>Legs heavy, but finished all 40 min.</Me>
      <Coach>Finishing is the job this month. Sleep averaged <N>6.9 h</N> against 7.5, which would explain heavy legs. Try for lights out at 23:00 tonight.</Coach>
      <Day>Today · Sat Dec 19</Day>
      <Coach>Long run at 09:00 in the park. I set it to <N>13 km</N>, about <N>1 h 18</N>, not 14.</Coach>
      <Card style={{ padding: 14 }}>
        <div style={{ ...row, justifyContent: "space-between" }}>
          <span style={T.label}>Plan change</span>
          <span style={T.label}>Sat long run</span>
        </div>
        <div style={{ ...row, margin: "10px 0 6px", fontSize: 22 }}>
          <span style={{ fontFamily: mono, color: C.muted, textDecoration: "line-through" }}>14</span>
          <span style={{ color: C.muted }}>→</span>
          <N c={C.accent}>13 km</N>
          <span style={{ ...T.sub, fontFamily: mono }}>about 1 h 18</span>
        </div>
        <div style={T.sub}>Your longest run in 30 days is 12 km. More than 13.2 km in one go is where injuries come from.</div>
      </Card>
      <Coach>One thing still open: protein is at <N>112 g</N> a day, target 125. What would close it?</Coach>
      <Choices inline options={[
        { label: "Add a protein breakfast", reply: "Added. 30 g at breakfast, starting tomorrow." },
        { label: "Evening yoghurt", reply: "Added. 20 g after dinner, starting tonight." },
        { label: "Leave it", reply: "Leaving it. 112 g is close; I'll look again on Monday." },
      ]} />
    </TabScreen>
  );
}

type Note = { when: string; title: string; body: ReactNode; actions?: { label: string; reply: string }[]; unread?: boolean };
const NOTES: Note[] = [
  { when: "Today", unread: true, title: "Long run: 13 km, about 1 h 18", body: <>Not 14: your longest run in 30 days is <N>12 km</N>, so today is capped at <N>13.2 km</N> (about 1 h 20). Your Saturday has <N>2 h 30</N>; this uses <N>1 h 18</N> of it. 09:00, park. If you miss it: Sun 18:00, 20 min.</>, actions: [{ label: "Got it", reply: "See you at 09:00." }, { label: "Move to tomorrow", reply: "Moved to Sun 18:00. 20 easy minutes keeps the streak." }] },
  { when: "Today", unread: true, title: "Protein is 13 g short", body: <>Averaging <N>112 g</N> against 125. A 30 g breakfast would close it without touching dinner.</>, actions: [{ label: "Add to my plan", reply: "Added from tomorrow." }, { label: "Not now", reply: "OK. I'll check again Monday." }] },
  { when: "Thu", title: "2 of 3 sessions done", body: <>Tuesday and Thursday both happened at 07:00. One to go: Saturday's long run.</> },
  { when: "Dec 13", title: "Sleep is your soft spot", body: <>Week average <N>6.9 h</N>, target 7.5. No plan change yet. If it drops below 6.5 I'll ease the hard session.</> },
  { when: "Dec 12", title: "16 km milestone moved a week", body: <>16 km is about <N>1 h 35</N>, now expected <N>Jan 24–Feb 7</N>. The next long runs can only grow 10% at a time.</> },
];

function Inbox() {
  const [open, setOpen] = useState(0);
  return (
    <TabScreen title="Coach" meta="2 new" placeholder={`Reply about "${NOTES[open]?.title ?? "anything"}"`}>
      {NOTES.map((n, i) => (
        <div key={n.title} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 14 }}>
          <div onClick={() => setOpen(open === i ? -1 : i)} style={{ ...row, cursor: "pointer" }}>
            <span style={{ width: 7, height: 7, borderRadius: 4, background: n.unread ? C.accent : "transparent", flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 15, fontWeight: n.unread ? 700 : 500, color: C.ink }}>{n.title}</span>
            <span style={T.label}>{n.when}</span>
          </div>
          {open === i && (
            <div style={{ ...stack(12), padding: "10px 0 0 17px" }}>
              <div style={T.body}>{n.body}</div>
              {n.actions && <Choices key={n.title} inline options={n.actions} />}
            </div>
          )}
        </div>
      ))}
    </TabScreen>
  );
}

function Briefing() {
  const pillars = [
    { name: "Training", value: "2 / 3", note: "13 km, 1 h 18 · 09:00", pct: 0.67, c: C.accent },
    { name: "Protein", value: "112 g", note: "13 g under 125", pct: 112 / 125, c: C.orange },
    { name: "Sleep", value: "6.9 h", note: "0.6 h under 7.5", pct: 6.9 / 7.5, c: C.orange },
  ];
  return (
    <TabScreen title="Coach" meta="Week of Dec 14" placeholder="Ask about your week">
      <Card>
        <div style={{ fontSize: 17, fontWeight: 700, color: C.ink, lineHeight: 1.35 }}>Training is on plan. Food and sleep are a little short.</div>
        <div style={{ ...stack(14), marginTop: 16 }}>
          {pillars.map((p) => (
            <div key={p.name}>
              <div style={{ ...row, alignItems: "baseline", marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: C.ink3, width: 64 }}>{p.name}</span>
                <span style={{ fontSize: 16, width: 60 }}><N>{p.value}</N></span>
                <span style={{ ...T.sub, flex: 1, textAlign: "right" }}>{p.note}</span>
              </div>
              <div style={{ height: 4, borderRadius: 2, background: C.inner }}>
                <div style={{ width: `${p.pct * 100}%`, height: 4, borderRadius: 2, background: p.c }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Coach>If you fix one thing this week, make it bedtime. 23:00 tonight and tomorrow puts the average back over 7 h.</Coach>
      <Me>Sunday night is hard. Late shift.</Me>
      <Coach>Then keep Sunday as it is and protect Mon to Wed instead. Same hours, easier nights.</Coach>
      <Choices inline options={[
        { label: "Do that", reply: "Bedtime reminder set for Mon, Tue and Wed at 22:30." },
        { label: "Not this week", reply: "Fine. I'll keep watching the average." },
      ]} />
    </TabScreen>
  );
}

// ── 2. Off track ──────────────────────────────────────────────────────────────
const WAYS = [
  { label: "Back to 4 days", sub: "Keep Apr 11, to finish. Not guaranteed.", reply: <>Back to <N>4</N> days from Monday: Tue and Thu 45 min, the Saturday long run up to <N>2 h 30</N>, plus one you pick. I'll tell you by Jan 31 whether Apr 11 is holding.</> },
  { label: "Move to the fall half", sub: "21 km (2 h 05), not 42. Fits your time.", reply: <>Goal moved to the fall half marathon. Plan rebuilt around <N>2</N> days. Your 12 km long run already counts.</> },
  { label: "Stay at 2 days", sub: "Long run 18–22 km (1 h 50–2 h 10).", reply: <>Planning for <N>2</N> days. By April expect a long run of <N>18–22 km</N>, about 1 h 50 to 2 h 10. That is not a marathon, and I won't call it one.</> },
];

function PlainMessage() {
  return (
    <Card>
      <div style={T.label}>Coach · last 3 weeks</div>
      <div style={{ ...T.body, fontSize: 16.5, color: C.ink, margin: "10px 0 10px" }}>
        You've trained <N>2 of 4</N> planned days for three weeks and averaged <N>70 g</N> protein against <N>125 g</N>.
      </div>
      <div style={{ ...T.body, fontSize: 16.5, color: C.ink, marginBottom: 16 }}>At this rate you won't be ready to run the marathon on <N c={C.orange}>Apr 11</N>. Which way do you want to go?</div>
      <Choices options={WAYS} />
    </Card>
  );
}

function TheMath() {
  const [pick, setPick] = useState<number | null>(null);
  const rows = [
    ["Days a week", "4", "2"],
    ["Protein a day", "125 g", "70 g"],
  ];
  const cell: CSSProperties = { width: 82, textAlign: "right", fontFamily: mono, fontSize: 18, fontWeight: 700 };
  return (
    <Card>
      <div style={{ ...row, ...T.label }}>
        <span style={{ flex: 1 }}>3 weeks</span>
        <span style={{ width: 82, textAlign: "right" }}>Plan</span>
        <span style={{ width: 82, textAlign: "right" }}>You</span>
      </div>
      {rows.map(([k, need, did]) => (
        <div key={k} style={{ ...row, padding: "12px 0", borderBottom: `1px solid ${C.line}` }}>
          <span style={{ flex: 1, fontSize: 14, color: C.ink3 }}>{k}</span>
          <span style={{ ...cell, color: C.sub }}>{need}</span>
          <span style={{ ...cell, color: C.orange }}>{did}</span>
        </div>
      ))}
      <div style={{ margin: "16px 0" }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: C.ink, letterSpacing: -0.5, lineHeight: 1.25 }}>Apr 11 marathon: out of reach at this rate.</div>
        <div style={{ ...T.sub, marginTop: 6 }}>16 weeks left. Still changeable, but not by doing the same.</div>
      </div>
      {WAYS.map((w, i) => (
        <div key={w.label} onClick={() => setPick(i)} style={{ ...row, padding: "12px 0", borderTop: `1px solid ${C.line}`, cursor: "pointer" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: pick === i ? C.accent : C.ink }}>{w.label}</div>
            <div style={T.sub}>{w.sub}</div>
          </div>
          <span style={{ color: pick === i ? C.accent : C.muted, fontSize: 16 }}>{pick === i ? "✓" : "→"}</span>
        </div>
      ))}
      {pick != null && <div style={{ ...T.body, fontSize: 13.5, paddingTop: 8 }}>{WAYS[pick].reply}</div>}
    </Card>
  );
}

// Projected longest run, km, Dec 19 → Apr 11. Illustrative ranges, not engine output.
const PATHS = [
  { chip: "As now", lo: [12, 14, 16, 17, 18], hi: [12, 16, 19, 21, 22], need: 25, color: C.orange, head: "18–22 km, 1 h 50–2 h 10: still short", text: "Finishing needs a long run near 25 km, about 2 h 30. At 2 days a week you don't get there by Apr 11." },
  { chip: "4 days", lo: [12, 15, 19, 21, 23], hi: [12, 17, 21, 24, 25], need: 25, color: C.accent, head: "23–25 km, 2 h 18–2 h 30: finishable", text: "2 h 30 caps your longest run near 25 km: enough to finish on Apr 11, not to race it. Needs all four days; I'll re-check Jan 31." },
  { chip: "Fall half", lo: [12, 14, 16, 17, 18], hi: [12, 16, 19, 21, 22], need: 18, color: C.accent, head: "Half distance (2 h 05) covered by spring", text: "Same 2 days, a goal they can carry. Months of margin before the fall." },
];

function RangeChart() {
  const [i, setI] = useState(0);
  const p = PATHS[i];
  const x = (n: number) => 28 + n * 68;
  const y = (km: number) => 138 - km * 3.8;
  const pts = (a: number[]) => a.map((v, n) => `${x(n)},${y(v)}`);
  return (
    <Card>
      <div style={{ ...T.body, fontSize: 15, color: C.ink }}>
        3 weeks at <N>2 of 4</N> days and <N>70 g</N> of <N>125 g</N> protein. At this rate, no marathon on <N>Apr 11</N>.
      </div>
      <div style={{ ...T.label, marginTop: 16 }}>Projected longest run, km</div>
      <svg viewBox="0 0 326 160" style={{ width: "100%", display: "block", marginTop: 6 }} role="img" aria-label={`${p.head}. ${p.text}`}>
        {[0, 10, 20].map((km) => (
          <g key={km}>
            <line x1={28} x2={300} y1={y(km)} y2={y(km)} stroke={C.line} />
            <text x={20} y={y(km) + 3} textAnchor="end" fontSize={9} fill={C.muted} fontFamily={mono}>{km}</text>
          </g>
        ))}
        <line x1={28} x2={300} y1={y(p.need)} y2={y(p.need)} stroke={C.sub} strokeDasharray="4 4" />
        <text x={32} y={y(p.need) - 5} fontSize={9.5} fill={C.sub} fontFamily={mono}>{p.need === 25 ? "finish-ready ~25 km (2 h 30)" : "half-ready ~18 km (1 h 50)"}</text>
        <polygon points={[...pts(p.hi), ...pts(p.lo).reverse()].join(" ")} fill={hexA(p.color, 0.28)} stroke={p.color} strokeWidth={1.5} strokeLinejoin="round" />
        <circle cx={x(0)} cy={y(12)} r={4.5} fill={C.ink} stroke={C.card} strokeWidth={2} />
        <text x={x(4)} y={y(p.hi[4]) - 5} textAnchor="middle" fontSize={10} fontWeight={700} fill={C.ink} fontFamily={mono}>{p.lo[4]}–{p.hi[4]}</text>
        <text x={x(0)} y={155} fontSize={9} fill={C.muted} fontFamily={mono}>Dec 19</text>
        <text x={x(4)} y={155} textAnchor="middle" fontSize={9} fill={C.muted} fontFamily={mono}>Apr 11</text>
      </svg>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        {PATHS.map((q, n) => (
          <Chip key={q.chip} active={n === i} color={q.color} onClick={() => setI(n)}>{q.chip}</Chip>
        ))}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{p.head}</div>
      <div style={{ ...T.sub, margin: "4px 0 14px", minHeight: 54 }}>{p.text}</div>
      <PrimaryButton>{["Keep 2 days, keep watching", "Go back to 4 days", "Move to the fall half"][i]}</PrimaryButton>
    </Card>
  );
}

// ── 3. Drift states ───────────────────────────────────────────────────────────
type Drift = {
  tag: string; color: string; title: string; line: ReactNode; say: ReactNode;
  evidence: ReactNode; actions: { label: string; reply: string }[];
};

const dayBox = (label: string, mark: string, c: string) => (
  <div key={label} style={{ flex: 1, textAlign: "center", background: C.inner, borderRadius: radius.md, padding: "7px 0" }}>
    <div style={{ ...T.label, letterSpacing: 0 }}>{label}</div>
    <div style={{ fontFamily: mono, fontWeight: 700, color: c, marginTop: 3 }}>{mark}</div>
  </div>
);

const DRIFTS: Drift[] = [
  {
    tag: "2 misses this week", color: C.orange, title: "Tue and Thu didn't happen",
    line: "Shorter week, or move them?",
    say: "Tue and Thu didn't happen this week. Two in a row is worth a plan change, not a pep talk. Want a shorter week, or shall I move them?",
    evidence: <div style={{ display: "flex", gap: 6 }}>{dayBox("Tue", "–", C.orange)}{dayBox("Thu", "–", C.orange)}{dayBox("Sat", "09:00", C.ink)}{dayBox("Sun", "backup", C.sub)}</div>,
    actions: [{ label: "Shorter week", reply: "This week: Sat 40 min, Sun 20 min. That's a full week now." }, { label: "Move them", reply: "Moved to Sat 09:00 and Sun 18:00." }],
  },
  {
    tag: "Quiet for 4 days", color: C.blue, title: "10 minutes today?",
    line: "Nothing logged since Tuesday.",
    say: "Nothing logged since Tuesday. No catching up needed. 10 easy minutes today?",
    evidence: <div style={{ display: "flex", gap: 6 }}>{["Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => dayBox(d, i ? "·" : "✓", i ? C.muted : C.mint))}</div>,
    actions: [{ label: "Start 10 min", reply: "Timer ready. Walk or jog, your call." }, { label: "I'm sick or away", reply: "Streak paused for up to 14 days. Tell me when you're back." }],
  },
  {
    tag: "Sleep debt", color: C.blue, title: "Tomorrow's intervals are now easy",
    line: "6.4 h a night this week, target 7.5.",
    say: "You averaged 6.4 h this week against 7.5. I've made tomorrow's intervals an easy run: same 40 minutes, less to recover from.",
    evidence: (
      <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 56, position: "relative" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 45, borderTop: `1px dashed ${C.sub}` }} />
        {[7.1, 6.2, 5.8, 6.9, 6.0, 6.6, 6.2].map((h, i) => (
          <div key={i} title={`${h} h`} style={{ flex: 1, height: h * 6, background: hexA(C.blue, 0.6), borderRadius: "4px 4px 0 0" }} />
        ))}
      </div>
    ),
    actions: [{ label: "Sounds right", reply: "Easy run it is. Intervals come back when the average does." }, { label: "Keep intervals", reply: "Restored. Cut them short if your legs feel flat." }],
  },
  {
    tag: "Fresh start", color: C.accent, title: "Monday is a clean week",
    line: "Restart Dec 21 with 3 × 25 min.",
    say: "Last weeks got away. Monday Dec 21 is a clean start: 3 sessions of 25 minutes. Your longest streak, 11 days, stays on the board.",
    evidence: <div style={{ display: "flex", gap: 6 }}>{dayBox("Tue 22", "25′", C.accent)}{dayBox("Thu 24", "25′", C.accent)}{dayBox("Sat 26", "25′", C.accent)}</div>,
    actions: [{ label: "Start Monday", reply: "Set. First one: Tue 07:00 at home." }, { label: "Start Jan 1 instead", reply: "Set for Fri Jan 1. Anything you do before then is a bonus." }],
  },
  {
    tag: "Ahead of plan", color: C.mint, title: "16 km, two weeks early",
    line: "Raise the next target to 21 km (2 h 05)?",
    say: "You ran 16 km in 1 h 35 on Jan 9, two weeks before the earliest date I gave you. I think 21 km (about 2 h 05) by Feb 7–21 is realistic. Raise the bar?",
    evidence: (
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontSize: 28 }}><N c={C.mint}>16 km</N></span>
        <span style={T.sub}>1 h 35 · Jan 9 · expected Jan 24–Feb 7</span>
      </div>
    ),
    actions: [{ label: "Raise it", reply: "Next milestone: 21 km, about 2 h 05, expected Feb 7–21." }, { label: "Hold the plan", reply: "Holding. An early milestone is margin for a bad week." }],
  },
];

const EvidenceCards = () => (
  <div style={stack(12)}>
    {DRIFTS.map((d) => (
      <Card key={d.tag}>
        <div style={{ ...T.label, color: d.color }}>{d.tag}</div>
        <div style={{ fontSize: 17, fontWeight: 700, color: C.ink, margin: "6px 0 12px" }}>{d.title}</div>
        {d.evidence}
        <div style={{ ...T.sub, margin: "10px 0 14px" }}>{d.line}</div>
        <Choices inline options={d.actions} />
      </Card>
    ))}
  </div>
);

function Banners() {
  const [open, setOpen] = useState(0);
  return (
    <div style={stack(8)}>
      {DRIFTS.map((d, i) => (
        <div key={d.tag} style={{ background: C.card, borderRadius: radius.xl, borderLeft: `3px solid ${d.color}`, padding: "13px 14px" }}>
          <div onClick={() => setOpen(open === i ? -1 : i)} style={{ ...row, cursor: "pointer" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: C.ink }}>{d.title}</div>
              <div style={T.sub}>{d.line}</div>
            </div>
            <span style={{ color: C.muted }}>{open === i ? "−" : "+"}</span>
          </div>
          {open === i && <div style={{ marginTop: 12 }}><Choices inline options={d.actions} /></div>}
        </div>
      ))}
    </div>
  );
}

const Messages = () => (
  <div style={stack(22)}>
    {DRIFTS.map((d) => (
      <div key={d.tag} style={stack(10)}>
        <Day>{d.tag}</Day>
        <Coach>{d.say}</Coach>
        <Choices inline options={d.actions} />
      </div>
    ))}
  </div>
);

// ── 4. Plan changes ───────────────────────────────────────────────────────────
type Change = {
  id: string; date: string; what: string; before: string; after: string; reason: string;
  signals: string[]; by: "Coach" | "You"; locked?: string;
};
const CHANGES: Change[] = [
  { id: "run", date: "Today", what: "Saturday long run", before: "14 km · 1 h 24", after: "13 km · 1 h 18", reason: "A single run more than 10% past your recent longest raises injury risk.", signals: ["Longest in 30 days: 12 km", "Cap: 13.2 km (1 h 20)"], by: "Coach" },
  { id: "ms", date: "Dec 12", what: "16 km · 1 h 35 milestone", before: "Jan 17–31", after: "Jan 24–Feb 7", reason: "Long runs can only grow 10% at a time, so the date moved rather than the jumps getting bigger.", signals: ["Longest run: 12 km", "Week 3 of month one"], by: "Coach" },
  { id: "sleep", date: "Dec 9", what: "Thursday session", before: "Intervals", after: "Easy run", reason: "Sleep was short for a whole week, not just one night.", signals: ["Week average 6.4 h", "Target 7.5 h"], by: "Coach", locked: "Done Dec 10. History stays as it happened." },
  { id: "slot", date: "Dec 6", what: "Tuesday slot", before: "18:00", after: "07:00", reason: "You asked to train before work.", signals: ["Evening session missed Dec 1"], by: "You" },
  { id: "allow", date: "Dec 1", what: "Long-run time set", before: "45 min", after: "Sat up to 2 h 30", reason: "Marathon long runs outgrow 45 minutes.", signals: ["Intake", "Peak run: 25 km (2 h 30)"], by: "You" },
];

/** Undo only affects what hasn't happened yet. */
function Undo({ c }: { c: Change }) {
  const [undone, setUndone] = useState(false);
  if (c.locked) return <div style={T.sub}>{c.locked}</div>;
  return (
    <div style={{ ...row, flexWrap: "wrap" }}>
      <GhostButton color={C.blue} onClick={() => setUndone(!undone)} style={{ padding: "7px 14px" }}>{undone ? "Redo" : "Undo"}</GhostButton>
      {undone && <span style={T.sub}>Back to <N>{c.before}</N>. The coach will re-check the range.</span>}
    </div>
  );
}

function PhonePage({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div style={{ padding: "54px 20px 40px" }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>{title}</div>
      <div style={{ ...T.sub, margin: "4px 0 22px" }}>{sub}</div>
      {children}
    </div>
  );
}

const Timeline = () => (
  <PhonePage title="Why the plan moved" sub="Every change, who made it, and what it was based on.">
    {CHANGES.map((c, i) => (
      <div key={c.id} style={{ display: "flex", gap: 14 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 9 }}>
          <span style={{ width: 9, height: 9, borderRadius: 5, marginTop: 4, background: c.by === "Coach" ? C.accent : C.blue }} />
          {i < CHANGES.length - 1 && <span style={{ flex: 1, width: 1, background: C.line2 }} />}
        </div>
        <div style={{ ...stack(8), flex: 1, paddingBottom: 26 }}>
          <div style={T.label}>{c.date} · {c.by}</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>{c.what}: {c.before} → <span style={{ color: C.accent }}>{c.after}</span></div>
          <div style={T.body}>{c.reason}</div>
          <div style={{ ...T.sub, fontFamily: mono, fontSize: 11 }}>{c.signals.join(" · ")}</div>
          <Undo c={c} />
        </div>
      </div>
    ))}
  </PhonePage>
);

const DiffCards = () => (
  <PhonePage title="Plan changes" sub="3 by your coach, 2 by you since Dec 1.">
    <div style={stack(12)}>
      {CHANGES.map((c) => (
        <Card key={c.id}>
          <div style={{ ...row, justifyContent: "space-between" }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{c.what}</span>
            <span style={T.label}>{c.date} · {c.by}</span>
          </div>
          <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
            {[["Before", c.before, C.muted], ["After", c.after, C.accent]].map(([k, v, col]) => (
              <div key={k} style={{ flex: 1, background: C.inner, borderRadius: radius.lg, padding: "9px 12px" }}>
                <div style={T.label}>{k}</div>
                <div style={{ fontFamily: mono, fontSize: 15, fontWeight: 700, color: col, marginTop: 4 }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ ...T.sub, color: C.ink3 }}>{c.reason}</div>
          <div style={{ ...T.sub, fontFamily: mono, fontSize: 11, margin: "6px 0 12px" }}>{c.signals.join(" · ")}</div>
          <Undo c={c} />
        </Card>
      ))}
    </div>
  </PhonePage>
);

const WEEKS: { label: string; days: { day: string; what: string; meta: string; change?: string }[] }[] = [
  { label: "This week", days: [
    { day: "Tue 15", what: "Easy run · 07:00", meta: "✓", change: "slot" },
    { day: "Thu 17", what: "Strength · 07:00", meta: "✓" },
    { day: "Sat 19", what: "Long run 13 km · 1 h 18 · 09:00", meta: "today", change: "run" },
  ] },
  { label: "Last week", days: [
    { day: "Tue 8", what: "Easy run · 07:00", meta: "✓" },
    { day: "Thu 10", what: "Easy run · 07:00", meta: "✓", change: "sleep" },
    { day: "Sat 12", what: "Long run 12 km · 1 h 12 · 09:00", meta: "✓" },
  ] },
  { label: "Milestone", days: [{ day: "Next", what: "Long run 16 km · 1 h 35", meta: "range", change: "ms" }] },
  { label: "Commitment", days: [{ day: "Dec 1", what: "Long run up to 2 h 30", meta: "set", change: "allow" }] },
];

function InlineMarkers() {
  const [open, setOpen] = useState<string | null>("run");
  return (
    <PhonePage title="Your plan" sub="Marked rows were changed. Tap one to see why.">
      {WEEKS.map((w) => (
        <div key={w.label} style={{ marginBottom: 22 }}>
          <div style={{ ...T.label, marginBottom: 4 }}>{w.label}</div>
          {w.days.map((d) => {
            const c = CHANGES.find((x) => x.id === d.change);
            const on = !!c && open === c.id;
            return (
              <div key={d.day} style={{ borderBottom: `1px solid ${C.line}` }}>
                <div onClick={c && (() => setOpen(on ? null : c.id))} style={{ ...row, padding: "14px 0", cursor: c ? "pointer" : "default" }}>
                  <span style={{ width: 54, fontFamily: mono, fontSize: 12, color: C.sub }}>{d.day}</span>
                  <span style={{ flex: 1, fontSize: 14.5, color: C.ink }}>{d.what}</span>
                  {c && <span style={{ fontFamily: mono, fontSize: 10.5, color: C.accent, background: hexA(C.accent, 0.12), borderRadius: radius.sm, padding: "2px 6px" }}>changed</span>}
                  <span style={{ fontFamily: mono, fontSize: 11, color: d.meta === "✓" ? C.mint : C.muted, width: 36, textAlign: "right" }}>{d.meta}</span>
                </div>
                {on && (
                  <div style={{ ...stack(8), padding: "0 0 14px 64px" }}>
                    <div style={{ fontSize: 15, color: C.sub }}><span style={{ fontFamily: mono, textDecoration: "line-through" }}>{c.before}</span> → <N c={C.accent}>{c.after}</N></div>
                    <div style={T.body}>{c.reason}</div>
                    <div style={{ ...T.sub, fontFamily: mono, fontSize: 11 }}>{c.signals.join(" · ")} · by {c.by.toLowerCase()}, {c.date}</div>
                    <Undo c={c} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </PhonePage>
  );
}

// ── Registry ──────────────────────────────────────────────────────────────────
export const screens: MockScreen[] = [
  {
    id: "coach-tab",
    title: "Coach tab",
    why: "One place to hear what the coach noticed, answer it, and see the plan change because of it.",
    variants: [
      { name: "Thread", note: "A plain chat with plan changes and choices embedded; most personal, but older items scroll out of sight.", render: () => <Thread /> },
      { name: "Coach notes", note: "An inbox of titled notes with a reply box bound to the open one; easy to scan, less like talking to someone.", render: () => <Inbox /> },
      { name: "Briefing + chat", note: "The week's three pillars pinned above the conversation; state at a glance, less room for chat.", render: () => <Briefing /> },
    ],
  },
  {
    id: "coach-off-track",
    title: "Off track: the hard truth",
    why: "Say plainly, with numbers and without shame, that the marathon is out of reach at this rate, and offer a way forward.",
    frame: "card",
    variants: [
      { name: "Plain message", note: "The coach just says it, with three choices underneath; most human, shows the least proof.", render: () => <PlainMessage /> },
      { name: "The math", note: "Plan against actual, then the outcome, then choices with their cost; hardest to argue with, colder.", render: () => <TheMath /> },
      { name: "Range chart", note: "Switching path moves the projected long-run range before you commit; shows consequences, but leans on the projection being credible.", render: () => <RangeChart /> },
    ],
  },
  {
    id: "coach-drift-states",
    title: "Drift and adapt moments",
    why: "Catch drift early (misses, silence, sleep, lapse) and progress (ahead of plan), each with one low-friction next step and never a zero.",
    frame: "card",
    variants: [
      { name: "Evidence cards", note: "Each moment shows the data that triggered it; trustworthy but heavy if two fire at once.", render: () => <EvidenceCards /> },
      { name: "Slim banners", note: "One line each, expand to act; calm enough to sit on Today, easy to ignore.", render: () => <Banners /> },
      { name: "Just say it", note: "No cards or status color, only the coach's words and replies; warmest, and relies wholly on the writing.", render: () => <Messages /> },
    ],
  },
  {
    id: "coach-plan-changes",
    title: "Why the plan moved",
    why: "Every change the coach makes carries its reason, signals and before/after, and anything still ahead can be undone.",
    variants: [
      { name: "Changelog", note: "A dated timeline that reads as a story; best for history, detached from the sessions themselves.", render: () => <Timeline /> },
      { name: "Before / after", note: "Diff cards that make the change itself the focus; clearest to compare, takes the most scrolling.", render: () => <DiffCards /> },
      { name: "Marks on the plan", note: "Changed rows are flagged where you train and open in place; no separate log to visit, weaker overview.", render: () => <InlineMarkers /> },
    ],
  },
];
