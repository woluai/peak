// Peak — the COACH: a chat opened from the top right of every tab. It opens with the one
// thing it noticed, then answers the questions it can back with your own numbers. Every
// line comes from the rules in engine/ (limiter, week grid, projections); there is no AI
// behind it yet, so there is no free-text box to pretend otherwise.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePeak } from "../store";
import { C, heat, radius } from "../theme";
import {
  Row, Dot, GhostButton, PrimaryButton, SourceTag, FullScreenOverlay,
  pctLabel, score100, nums, heroNum, panelStyle, unitStyle, labelStyle,
} from "../components/ui";
import { R } from "../components/game";
import { Icon, WORKOUT_ICON } from "../components/Icon";
import { Z_INDEX } from "../constants/ui";
import { LEAF_BY_ID, DIM_META, isLeafEnabled } from "../data/capabilityTree";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { PEAK_CAP } from "../constants";
import { computeHeadline } from "../engine/rollup";
import { missedLately, planGrid, type PlanGrid } from "../engine/weeklyPlan";
import { gradeOf, nextGrade, planItemText } from "../engine/game";
import { findLimiter, testedLeaves, type Limiter, type PlanDay, type ScoreDot } from "../engine/limiter";
import { localDayKey } from "../utils/date";
import type { LeafScore, Projection, MethodologyNote, WeeklyPlanItem } from "../types";

export function projLabel(p: Projection): { text: string; color: string } {
  switch (p.state) {
    case "ok": {
      // Already past the projection target: a "0–0 wks" range says nothing.
      if (p.etaWeeks.high <= 0) return { text: `Already past the ${Math.round(PEAK_CAP * 100)}th percentile`, color: C.positive };
      if (p.etaWeeks.low > 104) return { text: "More than two years away", color: C.inkDust };
      const [low, high] = [Math.max(1, Math.round(p.etaWeeks.low)), Math.max(1, Math.round(p.etaWeeks.high))];
      return { text: `about ${low === high ? low : `${low}–${high}`} week${high === 1 ? "" : "s"}${p.saturating ? ", slowing" : ""}`, color: C.positive };
    }
    case "no_trend":
      return { text: "No trend yet, keep logging", color: C.inkDust };
    case "insufficient_data":
      return { text: "Need more data to project", color: C.inkWorn };
  }
}

// The seed data cites spec sections ("§5.4"); drop those from anything shown.
const noRefs = (t: string) =>
  t.replace(/\s*\(§[\d.]*\d\)|,\s*§[\d.]*\d|§[\d.]*\d\s*/g, "");

type Topic = "limit" | "plan" | "gain" | "untested" | "scores";
const ASK: Record<Topic, string> = {
  limit: "What's holding me back?",
  plan: "Am I keeping to the plan?",
  gain: "Where can I gain the most?",
  untested: "What should I test next?",
  scores: "How are my scores made?",
};

export function Coach() {
  const s = usePeak();
  return s.coachOpen ? <Chat /> : null;
}

const say: CSSProperties = { margin: 0, fontSize: 17, lineHeight: "25px", color: C.ink, textWrap: "pretty" };
const lead: CSSProperties = { margin: "0 0 18px", fontSize: 20, lineHeight: "26px", fontWeight: 600, letterSpacing: "-0.015em", color: C.ink, textWrap: "balance" };
const Me = ({ children }: { children: ReactNode }) => (
  <p style={{ width: "fit-content", maxWidth: 280, margin: "28px 0 20px auto", padding: "10px 16px", borderRadius: 18, background: C.overlay, color: C.ink, fontSize: 16, lineHeight: "24px" }}>{children}</p>
);

function Chat() {
  const s = usePeak();
  const { data } = s;
  const now = new Date();
  // What it noticed is settled when the chat opens, so answering doesn't rewrite the conversation above.
  const [missed] = useState(() => missedLately(data, now));
  const [asked, setAsked] = useState<Topic[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => { if (asked.length) end.current?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }); }, [asked.length]);

  const limiter = findLimiter(data, now);
  const can: Record<Topic, boolean> = {
    limit: !!missed && limiter.kind !== "none",
    plan: !missed && !!planGrid(data, now),
    gain: testedLeaves(data).length > 1,
    untested: untestedLeaves(data).length > 0,
    scores: s.derived.methodology.length > 0,
  };
  const left = (Object.keys(ASK) as Topic[]).filter((t) => can[t] && !asked.includes(t));

  return (
    <FullScreenOverlay z={Z_INDEX.coach}>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", padding: "52px 24px 4px 13px" }}>
        <button className="pk-press" onClick={() => s.set({ coachOpen: false })} aria-label="Back" style={{ width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, border: "none", background: "none", color: C.ink, cursor: "pointer" }}><Icon name="back" /></button>
        <h1 style={{ margin: 0, fontSize: 17, lineHeight: "44px", fontWeight: 600, color: C.ink }}>Coach</h1>
      </div>
      <div role="log" aria-label="Coach" tabIndex={0} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 24px 28px", outlineOffset: -2 }}>
        {missed ? <Missed found={missed} now={now} /> : <LimiterAnswer limiter={limiter} opening />}
        {asked.map((t, i) => (
          <div key={t} ref={i === asked.length - 1 ? end : undefined}>
            <Me>{ASK[t]}</Me>
            {t === "limit" ? <LimiterAnswer limiter={limiter} /> : t === "plan" ? <PlanAnswer now={now} /> : t === "gain" ? <GainAnswer /> : t === "untested" ? <UntestedAnswer /> : <ScoresAnswer />}
          </div>
        ))}
      </div>
      {left.length > 0 && (
        <div role="group" aria-label="Ask your coach" style={{ flexShrink: 0, display: "flex", gap: 8, overflowX: "auto", padding: "12px 24px max(28px, env(safe-area-inset-bottom))" }}>
          {left.map((t) => <GhostButton key={t} style={{ flexShrink: 0, height: 44, borderRadius: radius.lg }} onClick={() => setAsked([...asked, t])}>{ASK[t]}</GhostButton>)}
        </div>
      )}
    </FullScreenOverlay>
  );
}

// ── A session you keep missing ───────────────────────────────────────────────
const LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function Missed({ found: { row, grid }, now }: { found: { row: PlanGrid["rows"][number]; grid: PlanGrid }; now: Date }) {
  const s = usePeak();
  const { title } = planItemText(row.item, s.data.routines);
  const name = title.toLowerCase();
  const today = (now.getDay() + 6) % 7;
  const [step, setStep] = useState<"open" | "move" | { to: number; was: WeeklyPlanItem[][] }>("open");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (step !== "open") end.current?.scrollIntoView({ block: "end" }); }, [step]);
  const days = s.data.weeklyPlan?.days ?? [];
  // The rest of this week first, then days with the least on them.
  const free = days.map((d, i) => ({ i, load: d.length, soon: i >= today })).filter((d) => d.i !== row.day)
    .sort((a, b) => a.load - b.load || Number(b.soon) - Number(a.soon) || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i);
  const move = (to: number) => {
    setStep({ to, was: days });
    s.saveWeeklyPlan(days.map((d, i) => (i === row.day ? d.filter((x) => x.id !== row.item.id) : i === to ? [...d, row.item] : d)));
  };
  return (
    <>
      <h2 style={lead}>You've missed your last two {/s$/.test(name) ? name : `${name}s`}.</h2>
      <WeekGrid grid={grid} focus={row.item.id} />
      <p style={{ ...say, marginTop: 18 }}>Everything else in your week can still go well, but this one hasn't happened since {shortDate(localDayKey(lastDone(grid, row) ?? grid.weeks[0].start))}. Is {LONG[row.day]} the wrong day for it?</p>
      {step === "open" && (
        <div style={{ marginTop: 18 }}>
          {row.day === today && !s.activeSession && <PrimaryButton onClick={() => { s.set({ coachOpen: false }); s.startItem(row.item); }}>{row.item.type === "Gym" ? "Start it now" : "Log it now"}</PrimaryButton>}
          <GhostButton style={{ width: "100%", height: 48, marginTop: 10 }} onClick={() => setStep("move")}>Try another day</GhostButton>
        </div>
      )}
      {step !== "open" && <Me>Try another day</Me>}
      {step === "move" && (
        <>
          <p style={say}>These have the most room. It moves for every week from now on.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
            {free.map((d) => <GhostButton key={d.i} style={{ height: 44 }} onClick={() => move(d.i)}>{LONG[d.i]}{d.load ? "" : ", a rest day"}</GhostButton>)}
          </div>
        </>
      )}
      {typeof step === "object" && (
        <>
          <p style={say}>Done. {title} is on {LONG[step.to]} from now on.</p>
          <GhostButton style={{ marginTop: 14 }} onClick={() => { s.saveWeeklyPlan(step.was); setStep("open"); }}>Undo</GhostButton>
        </>
      )}
      <div ref={end} />
    </>
  );
}

const lastDone = (grid: PlanGrid, row: PlanGrid["rows"][number]): Date | null => {
  for (let i = row.cells.length - 1; i >= 0; i--) {
    if (row.cells[i] !== "done") continue;
    const d = new Date(grid.weeks[i].start);
    d.setDate(d.getDate() + row.day);
    return d;
  }
  return null;
};

/** Every planned session, week by week: filled is done, an open ring is missed, its icon is still to come. */
function WeekGrid({ grid, focus }: { grid: PlanGrid; focus?: string }) {
  const { routines } = usePeak().data;
  const col = `minmax(84px, 1fr) repeat(${grid.weeks.length}, 48px)`;
  return (
    <div style={{ ...panelStyle, ...nums, position: "relative", padding: "14px 18px 14px 24px" }}>
      <span aria-hidden style={{ position: "absolute", top: 8, bottom: 8, right: 18, width: 48, borderRadius: radius.lg, background: C.overlay }} />
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: col, alignItems: "center", fontSize: 13, color: C.inkDust }}>
        <span />
        {grid.weeks.map((w) => <span key={+w.start} style={{ textAlign: "center", lineHeight: "20px", color: w.now ? C.ink : C.inkDust, fontWeight: w.now ? 600 : 430 }}>{w.now ? "Now" : shortDate(localDayKey(w.start))}</span>)}
        {grid.rows.map(({ item, cells }) => {
          const on = !focus || focus === item.id;
          return [
            <span key={item.id} style={{ fontSize: 15, lineHeight: "20px", color: on ? C.ink : C.inkDust, fontWeight: focus === item.id ? 600 : 430 }}>{planItemText(item, routines).title}</span>,
            ...cells.map((c, i) => (
              <span key={`${item.id}${i}`} role="img" aria-label={c === "todo" ? "still to come" : c === "none" ? "before your plan" : c} style={{ display: "grid", placeItems: "center", height: 42 }}>
                {c === "none" ? <span style={{ width: 8, height: 1.25, background: C.ghost }} /> : (
                  <span style={{ display: "grid", placeItems: "center", width: 30, height: 30, boxSizing: "border-box", borderRadius: 15, background: c === "done" ? (on ? C.accent : C.easy) : c === "todo" ? C.overlay2 : "none", border: c === "missed" ? `1.5px solid ${C.ghost}` : "none", color: c === "todo" ? C.accent : on ? C.onAction : C.ink }}>
                    {c === "done" ? <Icon name="check" size={17} stroke={2.2} /> : c === "todo" ? <Icon name={WORKOUT_ICON[item.type]} size={17} /> : null}
                  </span>
                )}
              </span>
            )),
          ];
        })}
      </div>
    </div>
  );
}

// ── Answers ──────────────────────────────────────────────────────────────────
function PlanAnswer({ now }: { now: Date }) {
  const grid = planGrid(usePeak().data, now)!;
  const past = grid.rows.flatMap((r) => r.cells).filter((c) => c === "done" || c === "missed");
  const done = past.filter((c) => c === "done").length;
  return (
    <>
      <p style={{ ...say, marginBottom: 18 }}>{!past.length ? "It's too early to say. This fills in as your week goes on." : done === past.length ? `Yes. You've done all ${done} sessions so far.` : `${done / past.length >= 0.75 ? "Mostly." : "Not lately."} You've done ${done} of the last ${past.length} planned sessions.`}</p>
      <WeekGrid grid={grid} />
    </>
  );
}

function GainAnswer() {
  const s = usePeak();
  const weakest = testedLeaves(s.data).slice(0, 3);
  return (
    <>
      <p style={{ ...say, marginBottom: 20 }}>Your lowest scores have the most room, so these move your overall rank fastest.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {weakest.map((ls) => <Opportunity key={ls.leafId} ls={ls} proj={projLabel(s.projectLeaf(ls.leafId))} onRetest={BENCHMARK_BY_LEAF[ls.leafId] ? () => s.openTest(ls.leafId) : undefined} />)}
      </div>
    </>
  );
}

/** High-value tests with a protocol that haven't been taken. */
const untestedLeaves = (data: ReturnType<typeof usePeak>["data"]) =>
  Object.keys(BENCHMARK_BY_LEAF).filter((id) => {
    const leaf = LEAF_BY_ID[id];
    return leaf && !leaf.deferred && leaf.dimension !== "body_composition" && isLeafEnabled(id) && data.leafScores[id]?.percentileRaw == null;
  });

function UntestedAnswer() {
  const s = usePeak();
  const all = untestedLeaves(s.data);
  return (
    <>
      <p style={{ ...say, marginBottom: 10 }}>{all.length > 5 ? `You have ${all.length} tests left to try. I'd start with these.` : "These are the ones you haven't tried."} One result is enough for a rank.</p>
      {all.slice(0, 5).map((id) => (
        <Row key={id} style={{ minHeight: 50 }}>
          <span style={{ flex: 1, minWidth: 0 }}>{LEAF_BY_ID[id].label}<span style={{ display: "block", fontSize: 14, lineHeight: "18px", color: C.inkDust }}>{DIM_META[LEAF_BY_ID[id].dimension].label}</span></span>
          <GhostButton onClick={() => s.openTest(id)}>Test</GhostButton>
        </Row>
      ))}
    </>
  );
}

function ScoresAnswer() {
  const { methodology } = usePeak().derived;
  return (
    <>
      <p style={{ ...say, marginBottom: 20 }}>Each result is placed among people of your sex, age and height, then measured against how far a trained body like yours can go. These are the sources.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>{methodology.map((n) => <Methodology key={n.distributionId} note={n} />)}</div>
    </>
  );
}

function LimiterAnswer({ limiter, opening }: { limiter: Limiter; opening?: boolean }) {
  const s = usePeak();
  if (limiter.kind === "none") {
    return (
      <>
        <h2 style={lead}>I don't know you yet.</h2>
        <p style={say}>Log a workout or take two or three tests, and I can point at your fastest way up.</p>
      </>
    );
  }
  const proj = limiter.kind === "weakest" ? s.projectLeaf(limiter.leafId) : null;
  return (
    <>
      {opening ? <h2 style={lead}>{verdictOf(limiter)}.</h2> : <p style={{ ...say, marginBottom: 18 }}>{verdictOf(limiter)}.</p>}
      <LimiterPanel limiter={limiter} proj={proj} testedDimensions={computeHeadline(s.data.leafScores, s.data.eligibility).headline.testedDimensions} />
    </>
  );
}

// ── Limiter ──────────────────────────────────────────────────────────────────
const shortDate = (at: string) =>
  new Date(at.length === 10 ? `${at}T00:00` : at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Quads are", "Bench press 1RM is". */
const be = (label: string) => (/[^s]s$/i.test(label) ? "are" : "is");

function verdictOf(l: Exclude<Limiter, { kind: "none" }>): string {
  switch (l.kind) {
    case "adherence": return "Missed sessions are slowing you down";
    case "coverage": return "Test a little more and I can say what to work on";
    case "weakest": return `${l.label} ${be(l.label)} your fastest way up`;
  }
}

function LimiterPanel({ limiter: l, proj, testedDimensions }: {
  limiter: Exclude<Limiter, { kind: "none" }>;
  proj: Projection | null;
  testedDimensions: number;
}) {
  let tone: string, word: string, value: ReactNode, unit: string, caption: string, chart: ReactNode, todo: string;

  if (l.kind === "adherence") {
    const full = l.weeks.length - 1;
    [tone, word] = [C.caution, "low"];
    value = <><span style={heroNum(44)}>{Math.round(l.rate * 100)}</span><span style={unitStyle}>%</span></>;
    unit = `of planned sessions, ${full === 1 ? "last full week" : `last ${full} full weeks`}`;
    caption = "Last 28 days. Filled is done, outline is missed.";
    chart = <DayColumns days={l.days} />;
    todo = l.rate < 0.5
      ? "Plan fewer days that you can keep, then train every one of them."
      : "Train the planned days this week; that moves more than any single lift.";
  } else if (l.kind === "coverage") {
    const left = Math.max(1, l.needed - l.tested);
    [tone, word] = [C.inkWorn, "too few"];
    value = <><span style={heroNum(44)}>{l.tested}</span><span style={unitStyle}>&nbsp;of {l.needed}</span></>;
    unit = "capabilities tested";
    caption = "";
    chart = (
      <div style={{ display: "flex", gap: 6 }} aria-hidden>
        {Array.from({ length: l.needed }, (_, i) => <span key={i} style={square(i < l.tested ? "done" : "missed", 32)} />)}
      </div>
    );
    // The Peak Score also needs two different areas (engine MIN_HEADLINE_DIMENSIONS).
    const area = testedDimensions === 1 ? ", in a different area" : "";
    todo = `Test ${left === 1 ? "one more capability" : `${left} more capabilities`}${area} to see your overall rank.`;
  } else {
    const p = proj!;
    // proj/1 targets the PEAK_CAP percentile (not score 100); once past it "ok" says nothing about direction.
    const past = p.state === "ok" && p.etaWeeks.high === 0;
    [tone, word] = p.state === "ok" && !past ? [C.positive, "improving"] : [C.inkWorn, past ? "lowest of yours" : p.state === "no_trend" ? "flat" : "no trend yet"];
    value = <><span style={heroNum(44)}>{l.score}</span><span style={unitStyle}>&nbsp;/ 100</span></>;
    unit = "of your ceiling";
    caption = p.state === "ok" && !past
      ? `${Math.round(PEAK_CAP * 100)}th percentile at this rate: ${projLabel(p).text.toLowerCase()}`
      : "Each dot is a change in this score.";
    chart = <ScoreChart dots={l.history} />;
    todo = `Re-test ${l.label.charAt(0).toLowerCase()}${l.label.slice(1)} after three or four weeks of training it.`;
  }

  return (
    <>
      <div style={panelStyle}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
          <span>{value}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 15, color: C.inkDust, whiteSpace: "nowrap" }}><Dot color={tone} />{word}</span>
        </div>
        <div style={{ fontSize: 15, color: C.inkDust, marginTop: 4 }}>{unit}</div>
        <div style={{ marginTop: 20 }}>{chart}</div>
        {caption && <div style={{ ...labelStyle, ...nums, marginTop: 10 }}>{caption}</div>}
      </div>
      <p style={{ ...say, marginTop: 18 }}>{todo}</p>
    </>
  );
}

/** Done is solid, missed or still to come is a ghost outline, today gets a coral ring. */
function square(state: "done" | "missed" | "today", size: number): CSSProperties {
  return {
    width: size, height: size, borderRadius: radius.sm, boxSizing: "border-box", flexShrink: 0,
    background: state === "done" ? C.ink : "transparent",
    border: state === "done" ? "none" : `1px solid ${state === "today" ? C.accent : C.ghost}`,
  };
}

/** 28 daily columns, a wider gap before each Monday. Rest days stay empty. */
function DayColumns({ days }: { days: PlanDay[] }) {
  const today = localDayKey();
  const done = days.filter((d) => d.done).length;
  const planned = days.filter((d) => d.planned).length;
  return (
    <div role="img" aria-label={`${done} of ${planned} planned days done in the last 28 days`}>
      <div style={{ display: "flex", gap: 3, height: 88 }}>
        {days.map((d, i) => {
          const isToday = d.date === today;
          return (
            <span
              key={d.date}
              style={{
                flex: 1, minWidth: 0, borderRadius: 2, boxSizing: "border-box",
                marginLeft: i > 0 && new Date(`${d.date}T00:00`).getDay() === 1 ? 4 : 0,
                background: d.done ? C.ink : "transparent",
                border: isToday ? `1px solid ${C.accent}` : d.planned && !d.done ? `1px solid ${C.ghost}` : "none",
              }}
            />
          );
        })}
      </div>
      <div style={{ ...labelStyle, ...nums, display: "flex", justifyContent: "space-between", marginTop: 6 }}>
        <span>{days.length > 0 && shortDate(days[0].date)}</span>
        <span style={{ color: C.accent }}>Today</span>
      </div>
    </div>
  );
}

/** Score history: dots and a line, the latest in coral, the next tier as a ghost target. */
function ScoreChart({ dots }: { dots: ScoreDot[] }) {
  const W = 318, H = 96, PAD = 6;
  const scores = dots.map((d) => d.score);
  const last = scores[scores.length - 1] ?? 0;
  const next = nextGrade(last);
  const target = next?.from ?? 100;
  const lo = Math.max(0, Math.min(...scores, target) - 8);
  const hi = Math.min(100, Math.max(...scores, target) + 4);
  const t0 = Date.parse(dots[0]?.at ?? "");
  const span = Date.parse(dots[dots.length - 1]?.at ?? "") - t0;
  const x = (at: string) => (span > 0 ? PAD + ((Date.parse(at) - t0) / span) * (W - 2 * PAD) : W - PAD);
  const y = (v: number) => PAD + 14 + (1 - (v - lo) / (hi - lo || 1)) * (H - 2 * PAD - 14);
  const label = next ? `${next.g} starts at ${target}` : "Your ceiling, 100";
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Score history ${scores.join(", ")}. ${label}.`} style={{ display: "block", overflow: "visible" }}>
        <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke={C.ghost} strokeDasharray="3 3" />
        <text x={0} y={y(target) - 5} fill={C.inkDust} fontSize={13}>{label}</text>
        <polyline points={dots.map((d) => `${x(d.at)},${y(d.score)}`).join(" ")} fill="none" stroke={C.accent} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {dots.map((d, i) => (
          <circle key={d.at} cx={x(d.at)} cy={y(d.score)} r={i === dots.length - 1 ? 5.5 : 3.5} fill={i === dots.length - 1 ? "#fff" : C.accent} />
        ))}
      </svg>
      <div style={{ ...labelStyle, ...nums, display: "flex", justifyContent: "space-between", marginTop: 6 }}>
        <span>{dots.length > 1 && shortDate(dots[0].at)}</span>
        <span>{dots.length > 0 && shortDate(dots[dots.length - 1].at)}</span>
      </div>
    </div>
  );
}

function Opportunity({ ls, proj, onRetest }: { ls: LeafScore; proj: { text: string }; onRetest?: () => void }) {
  const score = Math.round((ls.peakScore ?? 0) * 100);
  const leaf = LEAF_BY_ID[ls.leafId];
  return (
    <div>
      <div style={{ ...nums, display: "flex", alignItems: "baseline", gap: 10 }}>
        <R g={gradeOf(score)} style={{ fontSize: 17 }} />
        <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: C.ink }}>{leaf?.label ?? ls.leafId}</span>
        <span style={{ fontSize: 19, fontWeight: 600, color: C.ink }}>{score100(ls.peakScore)}</span>
      </div>
      <div style={{ height: 6, margin: "10px 0 8px", borderRadius: 3, background: C.hair }}><div style={{ width: `${score}%`, height: 6, borderRadius: 3, background: heat(score) }} /></div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 36, ...nums, fontSize: 14, lineHeight: "19px", color: C.inkDust }}>
        <span>{pctLabel(ls.percentileRaw)} percentile for {leaf ? DIM_META[leaf.dimension].label.toLowerCase() : "this"}. {proj.text.replace(/^a/, "A")}.</span>
        {onRetest && <GhostButton style={{ flexShrink: 0 }} onClick={onRetest}>Re-test</GhostButton>}
      </div>
    </div>
  );
}

function Methodology({ note }: { note: MethodologyNote }) {
  const line = { fontSize: 15, lineHeight: "22px", margin: "6px 0 0" } as const;
  return (
    <div>
      {/* Source labels are whole sentences, so the tag flows after the text instead of squeezing it. */}
      <div style={{ fontSize: 16, lineHeight: "22px", fontWeight: 600, color: C.ink }}>
        {noRefs(note.dataSourceLabel)} <SourceTag provenance={note.provenance} />
      </div>
      {note.coldStartNote && <p style={{ ...line, color: C.caution }}>{noRefs(note.coldStartNote)}</p>}
      {note.assumptions.map((a, i) => (
        <p key={i} style={{ ...line, color: C.inkDust }}>{noRefs(a)}</p>
      ))}
    </div>
  );
}
