// Peak — full-page GOAL detail in "gate tracks" form: the current score, one 0–100
// track per capability behind the goal (where it has been, where you are, the
// target gate), and the expected window on a date axis. A goal for your weight or body
// fat has its own line instead. Every date comes from goalLadder's real projection;
// otherwise the page says what's missing.

import type { CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, GhostButton, Section, heroNum, unitStyle, proseStyle, labelStyle, nums } from "./ui";
import { goalLadder, goalCourse, bodyMeasureOf, etaText, shortDate, type BodyMeasure, type GoalLadder, type LeafTrack } from "../engine/goalLadder";
import { paceOf, type Range } from "../engine/composition";
import { goalName, rangeText, testGap, testValue, weeksText } from "./game";
import { axisOf } from "./feed/format";
import { LineChart } from "../viz/Trend";
import { DIM_META } from "../data/capabilityTree";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { PROJ } from "../constants";
import { Z_INDEX } from "../constants/ui";
import type { GoalV3 } from "../types";

export function GoalDetail() {
  const s = usePeak();
  const goal = s.data.goals.find((g) => g.id === s.goalDetailId);
  if (!goal) return null;

  const now = new Date();
  const ladder = goalLadder(goal, s.data, now);
  const body = bodyMeasureOf(goal);
  const close = () => s.set({ goalDetailId: null });

  return (
    <FullScreenOverlay z={Z_INDEX.goalDetail}>
      <div style={{ flexShrink: 0, padding: "54px 24px 8px" }}>
        <button
          className="pk-press"
          onClick={close}
          style={{ display: "flex", alignItems: "center", gap: 6, height: 32, margin: "0 0 0 -4px", padding: "0 4px", border: "none", background: "none", color: C.inkDust, fontSize: 15, cursor: "default" }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M10 4L6 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {s.tab === "you" ? "You" : "Train"}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 40px" }}>
        <div style={{ fontSize: 15, color: C.inkDust }}>{DIM_META[goal.dimension]?.label}</div>
        <h1 style={{ fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, margin: "6px 0 0" }}>{goalName(goal, s.data.unitSystem)}</h1>

        {body ? <BodyGoal goal={goal} id={body} ladder={ladder} now={now} /> : (<>
        <div style={{ ...nums, display: "flex", alignItems: "baseline", gap: 8, marginTop: 20 }}>
          {ladder.current == null ? (
            <span style={{ fontSize: 28, fontWeight: 600, color: C.ink }}>Not tested</span>
          ) : (
            <>
              <span style={heroNum(64)}>{ladder.current}</span>
              <span style={unitStyle}>/ 100</span>
            </>
          )}
          {ladder.target != null && <span style={{ ...unitStyle, marginLeft: "auto" }}>target {ladder.target}</span>}
        </div>

        {ladder.leaves.length > 0 && (
          <Section name="Gate tracks" top={32}>
            {ladder.leaves.map((t) => (
              <Track
                key={t.leaf.id}
                track={t}
                gate={ladder.leaf ? ladder.target : null}
                now={now}
                onTest={BENCHMARK_BY_LEAF[t.leaf.id] ? () => s.openTest(t.leaf.id) : undefined}
              />
            ))}
          </Section>
        )}

        <Section name="When">
          <Timeline ladder={ladder} now={now} />
        </Section>
        </>)}

        <GhostButton style={{ marginTop: 40, color: C.inkDust }} onClick={() => { s.removeGoal(goal.id); close(); }}>
          Remove goal
        </GhostButton>
      </div>
    </FullScreenOverlay>
  );
}

/** Your weight or body fat since the goal was set, and when it gets there. */
function BodyGoal({ goal, id, ladder, now }: { goal: GoalV3; id: BodyMeasure; ladder: GoalLadder; now: Date }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const course = goalCourse(goal, s.data), axis = axisOf(id === "weight" ? "kg" : "%", sys), w = ladder.window;
  const fig = course && axis.fig(axis.of(course.current));
  const point = (at: number, v: number) => ({ at: new Date(at).toISOString(), value: axis.of(v) });
  // A healthy pace is a share of your weight, so body fat's is only told in weeks.
  const pace = course && id === "weight" ? (paceOf(course.current, course.target).map((x) => x * course.current) as Range) : null;
  const weekly = ladder.perWeek ?? 0, down = weekly < 0;
  const healthy = pace && `${rangeText(id, pace, sys, 1)} a week`;
  return (
    <>
      <div style={{ ...nums, display: "flex", alignItems: "baseline", gap: 8, marginTop: 20 }}>
        {fig ? <><span style={heroNum(64)}>{fig.value}</span><span style={unitStyle}>{fig.unit}</span></> : <span style={{ fontSize: 28, fontWeight: 600, color: C.ink }}>Not measured</span>}
        {course && course.progress < 1 && <span style={{ ...unitStyle, marginLeft: "auto" }}>{testGap(id, course.current, course.target, sys)} to go</span>}
      </div>
      {course && course.points.length > 1 && (
        <div style={{ marginTop: 24 }}>
          <LineChart h={150} points={course.points.map((p) => point(p.at.getTime(), p.value))} ahead={w && point((w.low.getTime() + w.high.getTime()) / 2, course.target)} label={`${id === "weight" ? "Weight" : "Body fat"} since the goal was set`} />
        </div>
      )}
      <GhostButton style={{ marginTop: 20 }} onClick={() => s.set({ measureOpen: true })}>{id === "weight" ? "Weigh in" : "Add a measurement"}</GhostButton>
      <Section name="When">
        {w ? (
          <>
            <Timeline ladder={ladder} now={now} />
            <p style={{ ...proseStyle, ...nums }}>
              Going {down ? "down" : "up"} about {testValue(id, Math.max(0.1, Math.abs(weekly)), sys)} a week.
              {pace && ` ${Math.abs(weekly) <= pace[1] ? "A healthy pace is" : down ? "You'd keep more muscle at" : "You'd add less fat at"} ${healthy}.`}
            </p>
          </>
        ) : (
          <>
            <div style={{ ...nums, fontSize: 16, fontWeight: 600, color: C.ink }}>
              {ladder.status === "reached" ? "Reached" : ladder.status === "no_trend" ? "Not moving toward it yet" : ladder.status === "too_far" ? "A long way off at this pace" : ladder.healthy ? `${weeksText(ladder.healthy)} at a healthy pace` : "No date yet"}
            </div>
            <p style={{ ...proseStyle, ...nums, marginTop: 6 }}>
              {ladder.status === "reached" ? `You got to ${testValue(id, course!.target, sys)}.`
                : ladder.status === "few_points" ? `${healthy ? `That's ${healthy}. ` : ""}Four measurements over two weeks give you a date from your own pace.`
                : ladder.healthy ? `A healthy pace gets you there in ${weeksText(ladder.healthy)}${healthy ? `, at ${healthy}` : ""}.` : "Keep measuring and this will catch it when it moves."}
            </p>
          </>
        )}
      </Section>
    </>
  );
}

/** Centre a label on x%, keeping it inside the track at either end. */
const at = (x: number): CSSProperties => ({
  position: "absolute",
  left: `${x}%`,
  transform: `translateX(${x < 8 ? 0 : x > 92 ? -100 : -50}%)`,
  whiteSpace: "nowrap",
});

const LABEL_GAP = 14; // score points (≈ 48px) two date labels need between them

function Track({ track, gate, now, onTest }: { track: LeafTrack; gate: number | null; now: Date; onTest?: () => void }) {
  const { leaf, current, past } = track;

  if (!current) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 40, fontSize: 15 }}>
        <span style={{ flex: 1, minWidth: 0, color: C.ink }}>{leaf.label}</span>
        <span style={{ color: C.inkWorn }}>not tested</span>
        {onTest && <GhostButton onClick={onTest}>Test</GhostButton>}
      </div>
    );
  }

  // Newest first, so the current value always keeps its date.
  const labelled: typeof past = [];
  for (const p of [current, ...[...past].reverse()]) {
    if (labelled.every((l) => Math.abs(l.value - p.value) >= LABEL_GAP)) labelled.push(p);
  }

  return (
    <div style={{ ...nums, marginBottom: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, color: C.ink }}>
        <span style={{ fontWeight: 600 }}>{leaf.label}</span>
        <span style={{ whiteSpace: "nowrap" }}>{current.value}<span style={{ color: C.inkDust }}> / 100</span></span>
      </div>

      <div style={{ ...labelStyle, position: "relative", height: 14, marginTop: 6 }}>
        {gate != null && <span style={at(gate)}>gate {gate}</span>}
      </div>
      <div style={{ position: "relative", height: 16 }}>
        <div style={{ position: "absolute", top: 7, left: 0, right: 0, height: 2, background: C.ghost }} />
        {past.map((p, i) => (
          <span key={p.at.getTime()} style={{ position: "absolute", top: 3, height: 10, width: 2, left: `calc(${p.value}% - 1px)`, background: i === past.length - 1 ? C.ink : C.inkWorn }} />
        ))}
        {gate != null && <span style={{ position: "absolute", top: 0, height: 16, width: 2, left: `calc(${gate}% - 1px)`, background: C.ink }} />}
        <span style={{ position: "absolute", top: 2.5, left: `calc(${current.value}% - 5.5px)`, width: 11, height: 11, borderRadius: "50%", background: C.accent }} />
      </div>
      <div style={{ ...labelStyle, position: "relative", height: 14, marginTop: 4 }}>
        {labelled.map((p) => (
          <span key={p.at.getTime()} style={at(p.value)}>{shortDate(p.at, now)}</span>
        ))}
      </div>
    </div>
  );
}

const DAY_MS = 86_400_000;

function Timeline({ ladder, now }: { ladder: GoalLadder; now: Date }) {
  const { window: w } = ladder;

  if (!w) {
    const name = ladder.leaf?.label ?? "this";
    const why = {
      reached: "You are at or past the target.",
      no_target: "This goal has no target score, so there is no date to estimate. A new goal with one gets a range.",
      not_one_capability: "A range needs a goal aimed at a single capability.",
      few_points: `A range needs scores from at least ${PROJ.minPoints} different days in the last ${PROJ.windowDays / 7} weeks. Log or test ${name} again.`,
      no_trend: `${name} has not clearly moved toward the target in the last ${PROJ.windowDays / 7} weeks. Keep logging and test again.`,
      too_far: "At the recent rate the target is more than five years away. More weeks of scores will firm this up.",
      ok: "",
    }[ladder.status];
    return (
      <>
        <div style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{etaText(ladder, now)}</div>
        <p style={{ ...proseStyle, marginTop: 6 }}>{why}</p>
      </>
    );
  }

  const span = Math.max(w.high.getTime() - now.getTime(), 14 * DAY_MS);
  const start = now.getTime() - span * 0.08;
  const end = w.high.getTime() + span * 0.12;
  const x = (t: number) => ((t - start) / (end - start)) * 100;

  const months: Date[] = [];
  for (let d = new Date(now.getFullYear(), now.getMonth() + 1, 1); d.getTime() < end; d.setMonth(d.getMonth() + 1)) {
    months.push(new Date(d));
  }
  const step = Math.ceil(months.length / 5) || 1;

  return (
    <>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.ink, ...nums }}>{etaText(ladder, now)}</div>
      <div style={{ ...labelStyle, position: "relative", height: 14, marginTop: 14 }}>
        <span style={{ ...at(x(now.getTime())), color: C.ink, fontWeight: 600 }}>today</span>
      </div>
      <div style={{ position: "relative", height: 24 }}>
        <div style={{ position: "absolute", top: 11.5, left: 0, right: 0, height: 1, background: C.ghost }} />
        <div style={{ position: "absolute", top: 7, height: 10, left: `${x(w.low.getTime())}%`, width: `${x(w.high.getTime()) - x(w.low.getTime())}%`, minWidth: 6, boxSizing: "border-box", borderRadius: 3, background: C.ghost, border: `1px solid ${C.inkWorn}` }} />
        <span style={{ position: "absolute", top: 2, height: 20, width: 2, left: `calc(${x(now.getTime())}% - 1px)`, background: C.accent }} />
      </div>
      <div style={{ ...labelStyle, position: "relative", height: 14 }}>
        {months.filter((_, i) => i % step === 0).map((m) => (
          <span key={m.getTime()} style={at(x(m.getTime()))}>{shortDate(m, now).split(" ")[0]}</span>
        ))}
      </div>
    </>
  );
}
