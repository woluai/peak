// Peak — COACH tab (was the Improve screen; §1.2 "how do I get better" + §2.6.1 + §5.6).
//   Top opportunities (weakest tested leaves = most efficient path up),
//   coverage opportunities (high-value untested leaves), projections (proj/1),
//   the limiter panel (engine/limiter.ts) with its evidence, and methodology transparency (§5.6 — the trust differentiator). Goals moved to Plan.
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C, heat, radius } from "../theme";
import {
  ScreenTitle, Section, Row, Dot, GhostButton, SourceTag, TierBadge,
  pctLabel, score100, tierForScore, nums, heroNum, unitStyle, proseStyle, labelStyle,
} from "../components/ui";
import { LEAF_BY_ID, DIM_META, isLeafEnabled } from "../data/capabilityTree";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { PEAK_CAP, TIER_BANDS, TIER_LABEL } from "../constants";
import { computeHeadline } from "../engine/rollup";
import { computeWeekStatus } from "../engine/weeklyPlan";
import {
  findLimiter, planHistory, testedLeaves, leafDots,
  type Limiter, type PlanDay, type PlanWeek, type ScoreDot,
} from "../engine/limiter";
import { localDayKey } from "../utils/date";
import type { LeafScore, Projection, MethodologyNote } from "../types";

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

export function Coach() {
  const s = usePeak();
  const { data } = s;

  // Weakest tested leaves → most efficient path up (§2.3).
  const tested = useMemo(() => testedLeaves(data), [data]);
  const weakest = tested.slice(0, 4);

  // High-value untested DIRECT leaves: has a benchmark protocol, not yet tested, not deferred.
  const untested = useMemo(() => {
    return Object.keys(BENCHMARK_BY_LEAF)
      .filter((leafId) => {
        const leaf = LEAF_BY_ID[leafId];
        if (!leaf || leaf.deferred || !isLeafEnabled(leafId)) return false;
        const ls = data.leafScores[leafId];
        return !ls || ls.percentileRaw == null;
      });
  }, [data.leafScores]);
  const coverage = untested.slice(0, 6);

  const labelOf = (leafId: string) => LEAF_BY_ID[leafId]?.label ?? leafId;
  const dimOf = (leafId: string) => {
    const leaf = LEAF_BY_ID[leafId];
    return leaf ? DIM_META[leaf.dimension].label : "";
  };

  const now = new Date();
  const limiter = findLimiter(data, now);
  const limiterProj = limiter.kind === "weakest" ? s.projectLeaf(limiter.leafId) : null;
  const verdict = verdictOf(limiter, limiterProj);
  const plan = limiter.kind === "none" ? null : planHistory(data, now);

  // "And the result": the strongest leaf with a real change to show (not the panel's subject).
  const result = [...tested].reverse()
    .filter((l) => limiter.kind !== "weakest" || l.leafId !== limiter.leafId)
    .map((l) => ({ leafId: l.leafId, dots: leafDots(data, l.leafId) }))
    .find((r) => r.dots.length > 1);

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <ScreenTitle kicker="How to get better">Coach</ScreenTitle>

        {/* ── Lead: the verdict, from the same limiter as the panel ── */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 20 }}>
          <span style={{ position: "relative", top: -3, display: "inline-flex" }}>
            <Dot color={verdict.tone} />
          </span>
          <span style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600, color: C.ink, textWrap: "balance" }}>{verdict.text}</span>
        </div>
        {limiter.kind === "none" ? (
          <p style={{ ...proseStyle, maxWidth: "36ch" }}>
            Test two or three capabilities and the coach can point at your fastest way up.
          </p>
        ) : (
          <LimiterPanel limiter={limiter} proj={limiterProj} testedDimensions={computeHeadline(data.leafScores, data.eligibility).headline.testedDimensions} />
        )}

        {plan && plan.weeks.some((w, i) => i < plan.weeks.length - 1 || w.planned > 0) && (
          <Sessions weeks={plan.weeks} now={now} />
        )}

        {limiter.kind !== "none" && result && (
          <Section name="And the result" aside={labelOf(result.leafId)}>
            <div style={{ display: "flex", gap: 32 }}>
              {result.dots.slice(-3).map((d) => (
                <div key={d.at}>
                  <span style={heroNum(28)}>{d.score}</span>
                  <span style={{ ...unitStyle, fontSize: 12 }}>&nbsp;/ 100</span>
                  <div style={{ ...labelStyle, ...nums, marginTop: 4 }}>{shortDate(d.at)}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section name="Top opportunities" aside="fastest path up">
          {weakest.length === 0 ? (
            <p style={{ ...proseStyle, margin: 0 }}>Your weakest tested capabilities will be listed here.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              {weakest.map((ls) => (
                <Opportunity
                  key={ls.leafId}
                  ls={ls}
                  label={labelOf(ls.leafId)}
                  dim={dimOf(ls.leafId)}
                  // The panel already tells this one's trajectory.
                  proj={limiter.kind === "weakest" && ls.leafId === limiter.leafId ? undefined : projLabel(s.projectLeaf(ls.leafId))}
                  onRetest={BENCHMARK_BY_LEAF[ls.leafId] ? () => s.openTest(ls.leafId) : undefined}
                />
              ))}
            </div>
          )}
        </Section>

        {coverage.length > 0 && (
          <Section
            name="Untested"
            aside={untested.length > coverage.length ? `${coverage.length} of ${untested.length}` : untested.length}
          >
            {coverage.map((leafId) => (
              // The whole row opens the test; the button's click bubbles up to it.
              <Row key={leafId} onClick={() => s.openTest(leafId)} style={{ minHeight: 40 }}>
                <span style={{ flex: 1, minWidth: 0 }}>{labelOf(leafId)}</span>
                <span style={labelStyle}>{dimOf(leafId)}</span>
                <GhostButton>Test</GhostButton>
              </Row>
            ))}
          </Section>
        )}

        {/* ── Methodology transparency (§5.6) ── */}
        <Section name="How your scores are made">
          {s.derived.methodology.length === 0 ? (
            <p style={{ ...proseStyle, margin: 0 }}>
              Test or log something and the data behind each percentile is listed here.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              {s.derived.methodology.map((note) => <Methodology key={note.distributionId} note={note} />)}
            </div>
          )}
          <p style={{ ...labelStyle, lineHeight: "16px", margin: "28px 0 0" }}>
            Composition percentiles draw on NHANES DEXA reference data; that dataset reflects an older population vintage,
            so we treat its band edges conservatively and show the caveat wherever it applies.
          </p>
        </Section>
      </div>
    </div>
  );
}

// ── Limiter ──────────────────────────────────────────────────────────────────
const shortDate = (at: string) =>
  new Date(at.length === 10 ? `${at}T00:00` : at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Quads are", "Bench press 1RM is". */
const be = (label: string) => (/[^s]s$/i.test(label) ? "are" : "is");

function verdictOf(l: Limiter, proj: Projection | null): { text: string; tone: string } {
  switch (l.kind) {
    case "none": return { text: "Nothing to coach yet", tone: C.inkWorn };
    case "adherence": return { text: "Missed sessions are slowing you down", tone: C.caution };
    case "coverage": return { text: "Test a little more to get a verdict", tone: C.inkWorn };
    case "weakest": return { text: `${l.label} ${be(l.label)} your fastest way up`, tone: proj?.state === "ok" && proj.etaWeeks.high > 0 ? C.positive : C.inkWorn };
  }
}

function LimiterPanel({ limiter: l, proj, testedDimensions }: {
  limiter: Exclude<Limiter, { kind: "none" }>;
  proj: Projection | null;
  testedDimensions: number;
}) {
  let title: string, tone: string, word: string, value: ReactNode, unit: string, caption: string, chart: ReactNode, todo: string;

  if (l.kind === "adherence") {
    const full = l.weeks.length - 1;
    title = "Consistency is what's limiting you";
    [tone, word] = [C.caution, "low"];
    value = <><span style={heroNum(64)}>{Math.round(l.rate * 100)}</span><span style={unitStyle}>%</span></>;
    unit = `of planned sessions, ${full === 1 ? "last full week" : `last ${full} full weeks`}`;
    caption = "Last 28 days. Filled is done, outline is missed.";
    chart = <DayColumns days={l.days} />;
    todo = l.rate < 0.5
      ? "Plan fewer days that you can keep, then train every one of them."
      : "Train the planned days this week; that moves more than any single lift.";
  } else if (l.kind === "coverage") {
    const left = Math.max(1, l.needed - l.tested);
    title = "Coverage is what's limiting you";
    [tone, word] = [C.inkWorn, "too few"];
    value = <><span style={heroNum(64)}>{l.tested}</span><span style={unitStyle}>&nbsp;of {l.needed}</span></>;
    unit = "capabilities tested";
    caption = "";
    chart = (
      <div style={{ display: "flex", gap: 6 }} aria-hidden>
        {Array.from({ length: l.needed }, (_, i) => <span key={i} style={square(i < l.tested ? "done" : "missed", 32)} />)}
      </div>
    );
    // The Peak Score also needs two different areas (engine MIN_HEADLINE_DIMENSIONS).
    const area = testedDimensions === 1 ? ", in a different area" : "";
    todo = `Test ${left === 1 ? "one more capability" : `${left} more capabilities`}${area} to see your overall grade.`;
  } else {
    const p = proj!;
    title = `${l.label} ${be(l.label)} what's limiting you`;
    // proj/1 targets the PEAK_CAP percentile (not score 100); once past it "ok" says nothing about direction.
    const past = p.state === "ok" && p.etaWeeks.high === 0;
    [tone, word] = p.state === "ok" && !past ? [C.positive, "improving"] : [C.inkWorn, past ? "lowest of yours" : p.state === "no_trend" ? "flat" : "no trend yet"];
    value = <><span style={heroNum(64)}>{l.score}</span><span style={unitStyle}>&nbsp;/ 100</span></>;
    unit = "of your ceiling";
    caption = p.state === "ok" && !past
      ? `${Math.round(PEAK_CAP * 100)}th percentile at this rate: ${projLabel(p).text.toLowerCase()}`
      : "Each dot is a change in this score.";
    chart = <ScoreChart dots={l.history} />;
    todo = `Re-test ${l.label.charAt(0).toLowerCase()}${l.label.slice(1)} after three or four weeks of training it.`;
  }

  return (
    // The tab's one raised surface (DESIGN.md → Limiter panel). Bleeds 8px past the gutter.
    <div style={{ background: C.raised, borderRadius: radius.lg, padding: 16, margin: "24px -8px 0" }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 15, lineHeight: "20px", fontWeight: 600, color: C.ink, textWrap: "balance" }}>{title}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.inkDust, whiteSpace: "nowrap" }}>
          <Dot color={tone} />{word}
        </span>
      </div>
      <div style={{ marginTop: 16 }}>{value}</div>
      <div style={{ fontSize: 13, color: C.inkDust, marginTop: 6 }}>{unit}</div>
      <div style={{ marginTop: 20 }}>{chart}</div>
      {caption && <div style={{ ...labelStyle, ...nums, marginTop: 8 }}>{caption}</div>}
      <p style={{ fontSize: 15, lineHeight: "22px", color: C.ink, margin: "16px 0 0", maxWidth: "34ch" }}>{todo}</p>
    </div>
  );
}

/** Done is solid Chalk, missed or still to come is a ghost outline, today gets cobalt. */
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

/** Score history: Chalk dots and line, the latest in cobalt, the next tier as a ghost target. */
function ScoreChart({ dots }: { dots: ScoreDot[] }) {
  const W = 318, H = 96, PAD = 6;
  const scores = dots.map((d) => d.score);
  const last = scores[scores.length - 1] ?? 0;
  const next = TIER_BANDS.find((b) => Math.round(b.lo * 100) > last);
  const target = next ? Math.round(next.lo * 100) : 100;
  const lo = Math.max(0, Math.min(...scores, target) - 8);
  const hi = Math.min(100, Math.max(...scores, target) + 4);
  const t0 = Date.parse(dots[0]?.at ?? "");
  const span = Date.parse(dots[dots.length - 1]?.at ?? "") - t0;
  const x = (at: string) => (span > 0 ? PAD + ((Date.parse(at) - t0) / span) * (W - 2 * PAD) : W - PAD);
  const y = (v: number) => PAD + 14 + (1 - (v - lo) / (hi - lo || 1)) * (H - 2 * PAD - 14);
  const label = next ? `${TIER_LABEL[next.tier]} starts at ${target}` : "Your ceiling, 100";
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Score history ${scores.join(", ")}. ${label}.`} style={{ display: "block", overflow: "visible" }}>
        <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke={C.ghost} strokeDasharray="3 3" />
        <text x={0} y={y(target) - 5} fill={C.inkWorn} fontSize={11}>{label}</text>
        <polyline points={dots.map((d) => `${x(d.at)},${y(d.score)}`).join(" ")} fill="none" stroke={C.ink} strokeWidth={1.5} />
        {dots.map((d, i) => (
          <circle key={d.at} cx={x(d.at)} cy={y(d.score)} r={i === dots.length - 1 ? 4 : 3} fill={i === dots.length - 1 ? C.accent : C.ink} />
        ))}
      </svg>
      <div style={{ ...labelStyle, ...nums, display: "flex", justifyContent: "space-between", marginTop: 6 }}>
        <span>{dots.length > 1 && shortDate(dots[0].at)}</span>
        <span>{dots.length > 0 && shortDate(dots[dots.length - 1].at)}</span>
      </div>
    </div>
  );
}

/** Done of planned: one row of squares per week, this week in day order. */
function Sessions({ weeks, now }: { weeks: PlanWeek[]; now: Date }) {
  const s = usePeak();
  const thisWeek = weeks[weeks.length - 1];
  const created = localDayKey(new Date(s.data.weeklyPlan!.createdAt));
  const current = computeWeekStatus(s.data.weeklyPlan, s.data.sessions, now).days
    .filter((d) => !d.isRest && d.dateKey >= created);
  const rows = [
    ...weeks.slice(0, -1).map((w) => ({
      key: w.weekStart,
      label: shortDate(w.weekStart),
      count: `${w.done}/${w.planned}`,
      squares: Array.from({ length: w.planned }, (_, i) => (i < w.done ? "done" : "missed") as "done" | "missed"),
    })),
    ...(current.length ? [{
      key: thisWeek.weekStart,
      label: "This week",
      count: `${current.filter((d) => d.done).length}/${current.length}`,
      squares: current.map((d) => (d.done ? "done" : d.isToday ? "today" : "missed") as "done" | "missed" | "today"),
    }] : []),
  ];
  return (
    <Section name="Sessions" aside="done of planned">
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {rows.map((r) => (
          <div key={r.key} style={{ ...nums, display: "flex", alignItems: "center", gap: 12, fontSize: 13 }}>
            <span style={{ width: 72, flexShrink: 0, color: C.inkDust }}>{r.label}</span>
            <span style={{ flex: 1, display: "flex", gap: 4 }} aria-hidden>
              {r.squares.map((state, i) => <span key={i} style={square(state, 14)} />)}
            </span>
            <span style={{ color: C.ink }}>{r.count}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Opportunity({ ls, label, dim, proj, onRetest }: {
  ls: LeafScore;
  label: string;
  dim: string;
  proj?: { text: string; color: string };
  onRetest?: () => void;
}) {
  const score = Math.round((ls.peakScore ?? 0) * 100);
  // Lower confidence → wider stretch of track around the dot (same width as PercentileBar).
  const band = Math.round((1 - (ls.confidence ?? 0.6)) * 18);
  const lo = Math.max(0, score - band);
  const hi = Math.min(100, score + band);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: C.ink }}>{label}</span>
        <TierBadge tier={tierForScore(ls.peakScore)} small />
      </div>
      <div style={{ ...nums, fontSize: 12, color: C.inkDust, marginTop: 2 }}>{dim} · {pctLabel(ls.percentileRaw)} percentile vs all</div>
      <div style={{ display: "flex", alignItems: "center", height: 26, marginTop: 4 }}>
        <div style={{ flex: 1, position: "relative", height: 10, margin: "0 4px" }}>
          <div style={{ position: "absolute", top: 4.5, left: 0, right: 0, height: 1, background: C.ghost }} />
          <div style={{ position: "absolute", top: 3, left: `${lo}%`, width: `${hi - lo}%`, height: 4, borderRadius: 2, background: C.hair }} />
          <div style={{ position: "absolute", top: 1, left: `calc(${score}% - 4px)`, width: 8, height: 8, borderRadius: "50%", background: heat(score) }} />
        </div>
        <span style={{ ...nums, width: 36, textAlign: "right", fontSize: 13, color: C.ink }}>{score100(ls.peakScore)}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 32 }}>
        <span style={{ ...nums, display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.inkDust }}>
          {proj && <><Dot color={proj.color} />{proj.text}</>}
        </span>
        {onRetest && <GhostButton onClick={onRetest}>Re-test</GhostButton>}
      </div>
    </div>
  );
}

function Methodology({ note }: { note: MethodologyNote }) {
  const line = { fontSize: 13, lineHeight: "20px", margin: "6px 0 0" } as const;
  return (
    <div>
      {/* Source labels are whole sentences, so the tag flows after the text instead of squeezing it. */}
      <div style={{ fontSize: 15, lineHeight: "20px", fontWeight: 600, color: C.ink }}>
        {noRefs(note.dataSourceLabel)} <SourceTag provenance={note.provenance} />
      </div>
      {note.coldStartNote && <p style={{ ...line, color: C.caution }}>{noRefs(note.coldStartNote)}</p>}
      {note.assumptions.map((a, i) => (
        <p key={i} style={{ ...line, color: C.inkDust }}>{noRefs(a)}</p>
      ))}
    </div>
  );
}
