// Peak — a goal's page, the same for every kind: where you are, what's left, your results with the
// target drawn across them, and when. Every date comes from goalLadder's real projection; otherwise
// one line says why, and the rest is behind the ⓘ. A whole-area goal lists its tests instead.

import { usePeak } from "../store";
import { C } from "../theme";
import { Info, PrimaryButton, heroNum, unitStyle, proseStyle, nums } from "./ui";
import { goalLadder, goalCourse, goalTarget, bodyMeasureOf, shortDate, type GoalCourse, type GoalLadder } from "../engine/goalLadder";
import { paceOf, type Range } from "../engine/composition";
import { STATS, testStanding } from "../engine/game";
import { Page } from "./Page";
import { EllipsisMenu } from "./Menu";
import { LinkRow } from "./list";
import { goalName, rangeText, testGap, testName, testValue, weeksText } from "./game";
import { LineChart } from "../viz/Trend";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { PROJ } from "../constants";
import { Z_INDEX } from "../constants/ui";
import { kgToDisplay, metersToLengthDisplay } from "../units";
import type { UnitSystem } from "../types";

export function GoalDetail() {
  const s = usePeak();
  const goal = s.data.goals.find((g) => g.id === s.goalDetailId);
  if (!goal) return null;

  const sys = s.data.unitSystem, now = new Date();
  const ladder = goalLadder(goal, s.data, now);
  const body = bodyMeasureOf(goal);
  const id = body ?? ladder.leaf?.id ?? null; // null: a whole area
  const course = goalCourse(goal, s.data);
  const target = goalTarget(goal, s.data);
  const current = course?.current ?? (id ? testStanding(id, s.data)?.value : undefined);
  const close = () => s.set({ goalDetailId: null });

  const shown = current ?? target;
  const [fig, unit] = id && shown != null ? testValue(id, shown, sys, current == null ? "target" : "result").split(/\u00a0|(?=%)/) : [];
  const toGo = id && course && course.progress < 1 ? testGap(id, course.current, course.target, sys).replace(/ min$/, "") : null;
  const when = !id ? null
    : ladder.window ? likely(ladder.window, now)
    : { reached: "Reached", no_target: "No target set", few_points: body ? "Needs two weeks of measurements" : "Needs four recent results", no_trend: "Not moving yet", too_far: "Over a year at this pace", not_one_capability: null, ok: null }[ladder.status];
  const why = about(ladder, id, course, sys);
  const tests = STATS.find((x) => x.dimension === goal.dimension)?.tests ?? [];

  const button = body ? <PrimaryButton onClick={() => s.set({ measureOpen: true })}>{body === "weight" ? "Weigh in" : "Measure"}</PrimaryButton>
    : id && BENCHMARK_BY_LEAF[id] ? <PrimaryButton onClick={() => s.openTest(id)}>Test</PrimaryButton> : undefined;

  return (
    <Page z={Z_INDEX.goalDetail} onBack={close} title={goalName(goal, sys)} foot={button}
      aside={<>
        {why.length > 0 && <Info title="The date">{why.map((x) => <p key={x} style={{ ...proseStyle, ...nums, margin: "0 0 12px" }}>{x}</p>)}</Info>}
        <EllipsisMenu label="Goal options" actions={[{ label: "Remove goal", danger: true, onClick: () => { s.removeGoal(goal.id); close(); } }]} />
      </>}>
      {id ? (
        <>
          <div style={{ ...nums, display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 8, marginTop: 12 }}>
            {fig ? <><span style={heroNum(64)}>{fig}</span>{unit && <span style={unitStyle}>{unit}</span>}</> : <span style={{ fontSize: 28, fontWeight: 600, color: C.ink }}>{body ? "Not measured" : "Not tested"}</span>}
            {current == null ? fig && <span style={{ ...unitStyle, marginLeft: "auto" }}>target</span> : toGo && <span style={{ ...unitStyle, marginLeft: "auto" }}>{toGo} to go</span>}
          </div>
          {course && course.points.length > 1 && <Course id={id} sys={sys} course={course} window={ladder.window} />}
          {when && <div style={{ ...nums, marginTop: 20, fontSize: 16, fontWeight: 600, color: C.ink }}>{when}</div>}
        </>
      ) : (
        ladder.leaves.filter((t) => tests.includes(t.leaf.id) || (t.current && BENCHMARK_BY_LEAF[t.leaf.id])).map(({ leaf }) => {
          const at = testStanding(leaf.id, s.data);
          return <LinkRow key={leaf.id} value={at ? testValue(leaf.id, at.value, sys) : "Not tested"} onClick={() => s.openTest(leaf.id)}>{testName(leaf.id)}</LinkRow>;
        })
      )}
    </Page>
  );
}

function likely({ low, high }: { low: Date; high: Date }, now: Date): string {
  const a = shortDate(low, now), b = shortDate(high, now);
  return a === b ? `Likely around ${a}` : `Likely ${a} to ${b}`;
}

/** What's behind the date: where it comes from or why there's none, and for your body what a healthy pace is. */
function about(ladder: GoalLadder, id: string | null, course: GoalCourse | null, sys: UnitSystem): string[] {
  const body = id === "weight" || id === "fat" ? id : null, weeks = `${PROJ.windowDays / 7} weeks`;
  const lines = [{
    ok: `The date comes from how your results moved over the last ${weeks}.`,
    reached: "",
    no_target: "A date needs a target. Set a new goal with one.",
    not_one_capability: "A date needs a goal on one test.",
    few_points: body ? `A date needs ${PROJ.minPoints} measurements over at least two weeks.` : `A date needs results on ${PROJ.minPoints} different days in the last ${weeks}.`,
    no_trend: `Your results haven't clearly moved toward the target in the last ${weeks}.`,
    too_far: "At your recent rate the target is more than a year away.",
  }[ladder.status]];
  if (body && course && ladder.status !== "reached") {
    const weekly = ladder.perWeek ?? 0, down = course.target < course.current;
    // A healthy pace is a share of your weight, so body fat's is only told in weeks.
    const pace = body === "weight" ? (paceOf(course.current, course.target).map((x) => x * course.current) as Range) : null;
    const healthy = pace && `${rangeText(body, pace, sys, 1)} a week`;
    if (ladder.window) lines.push(`You're going ${weekly < 0 ? "down" : "up"} about ${testValue(body, Math.max(0.1, Math.abs(weekly)), sys)} a week.`);
    if (ladder.window && pace) lines.push(`${Math.abs(weekly) <= pace[1] ? "A healthy pace is" : down ? "You'd keep more muscle at" : "You'd add less fat at"} ${healthy}.`);
    if (!ladder.window && ladder.healthy) lines.push(`At a healthy pace${healthy ? `, ${healthy},` : ""} it takes ${weeksText(ladder.healthy)}.`);
  }
  if (LEAF_BY_ID[id ?? ""]?.unit === "kg") lines.push("It counts once a set you log, or a test, comes to this for one rep.");
  return lines.filter(Boolean);
}

/** Your results, dashed on to the date when there is one, with the target drawn across. */
function Course({ id, sys, course, window: w }: { id: string; sys: UnitSystem; course: GoalCourse; window: GoalLadder["window"] }) {
  const kind = id === "weight" ? "kg" : LEAF_BY_ID[id]?.unit;
  const show = (v: number) => (kind === "kg" ? kgToDisplay(v, sys, 1) : kind === "m" && !testValue(id, v, sys).endsWith("\u00a0m") ? metersToLengthDisplay(v, sys, 1) : Math.round(v * 10) / 10);
  const target = show(course.target);
  return (
    <div style={{ marginTop: 24 }}>
      <LineChart h={150} points={course.points.map((p) => ({ at: p.at.toISOString(), value: show(p.value) }))} target={target} clock={kind === "sec" && target >= 20}
        ahead={w && { at: new Date((w.low.getTime() + w.high.getTime()) / 2).toISOString(), value: target }} label={`Your results toward ${testValue(id, course.target, sys, "target")}`} />
    </div>
  );
}
