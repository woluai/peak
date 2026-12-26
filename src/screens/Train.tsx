// Peak — TRAIN tab: the main goal and how it's going, this week by day, and each of the
// chosen day's sessions with its own Start. A day can hold several.
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { usePeak, type ActiveSession } from "../store";
import { SCREEN_STYLE, STICKY_TOP, contentPad } from "./layoutPresets";
import { C, radius } from "../theme";
import { GhostButton, PrimaryButton, Section, h2Style, heroNum, nums, panelStyle, proseStyle } from "../components/ui";
import { Check, goalName, objectiveText, points, testGap, testValue, weeksText } from "../components/game";
import { CoachButton, Icon, IconButton, IconDisc, WORKOUT_ICON, type IconName } from "../components/Icon";
import { EllipsisMenu } from "../components/Menu";
import { Picture } from "../components/feed/FeedList";
import { BodyLoad } from "../components/feed/visuals";
import { MusclesThisWeek } from "../components/Muscles";
import { count, figKm, figMin, figPace, joinFig } from "../components/feed/format";
import { computeWeekStatus, matchItems, type WeekDayStatus } from "../engine";
import { activityNoun, routineMuscles } from "../engine/sessionDetail";
import { doneSets } from "../engine/workoutDraft";
import { buildFeed, sessionMinutes, type SessionItem } from "../engine/feed";
import { aboutWhen, bodyMeasureOf, goalCourse, goalLadder, type GoalCourse, type GoalLadder } from "../engine/goalLadder";
import { findRoutine, isMet, objectivesFor, planFacts, planItemText } from "../engine/game";
import { EXERCISE_BY_ID } from "../data/exercises";
import type { GoalV3, Session, UnitSystem, WeeklyPlanItem } from "../types";

const dayName = (key: string) => new Date(`${key}T00:00`).toLocaleDateString("en-US", { weekday: "long" });

export function Train() {
  const s = usePeak();
  const { data } = s;
  const now = new Date();
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, now);
  const [picked, setPicked] = useState<number | null>(null); // null = today, so it moves on at midnight
  const [lead, ...others] = data.goals.filter((g) => g.state !== "achieved");

  const days = week.days.map((d) => sessionsOf(d, data.sessions, !!data.weeklyPlan?.completions.includes(d.dateKey)));
  const planned = days.flatMap((d) => d.items);
  const day = week.days[picked ?? week.todayIndex];
  const shown = days[picked ?? week.todayIndex];
  const tickable = !day.isRest && !day.loggedSession && (day.isPast || day.isToday);
  const start = () => s.set({ startOpen: true });
  const logPast = () => s.set({ logOpen: true, logPreset: day.isPast ? { type: "Gym", title: "", day: day.dateKey } : null });
  const run: Quiet[] = s.recorder && !s.activeSession && !s.activeRun ? [["run", "Run", "Record a run", () => s.openRun()]] : [];
  const past: Quiet = ["plus", "Past workout", "Log a past workout", logPast];
  const done = planned.filter((x) => x.done).length;

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <TopBar title={lead ? goalName(lead, data.unitSystem) : "Train"} onTitle={lead && (() => s.set({ goalDetailId: lead.id }))} />
        {lead && <LeadGoal goal={lead} now={now} />}

        {week.hasPlan ? (
          <>
            <Section name="This week" top={30} aside={<>
              <span role="img" aria-label={`${done} of ${planned.length} done`}>{done} of {planned.length}</span>
              <IconButton name="edit" size={20} label="Edit your week" onClick={() => s.openPlanEditor()} />
              <EllipsisMenu label="Week options" actions={[
                ...(tickable ? [{ label: day.done ? "Undo done" : "Did this elsewhere", onClick: () => s.toggleDayDone(day.dateKey) }] : []),
                { label: "Log a past workout", onClick: logPast },
              ]} />
            </>}>
              <div style={weekRow}>
                {week.days.map((d, i) => <DayButton key={d.dateKey} d={d} got={days[i]} on={d === day} onClick={() => setPicked(i)} />)}
              </div>
            </Section>

            <div aria-live="polite">
              {shown.items.map((x) => <PlannedSession key={x.item.id} {...x} day={day} first={x === shown.items.find((y) => !y.done)} />)}
              {shown.extra.map((x) => <DoneSession key={x.id} session={x} title={x.title} />)}
              {!shown.items.length && !shown.extra.length && <p style={{ ...proseStyle, marginTop: 20 }}>Rest day</p>}
            </div>

            <QuietPair top={24} items={[...run, ["gym", "Workout", "Start a workout", start], ...(run.length ? [] : [past])]} />
          </>
        ) : (
          <>
            <PrimaryButton style={{ marginTop: lead ? 24 : 12 }} onClick={start}>Start workout</PrimaryButton>
            <QuietPair top={8} items={[...run, past]} />
            <div style={{ ...weekRow, marginTop: 36, marginBottom: 12 }}>
              {week.days.map((d, i) => <DayButton key={d.dateKey} d={d} got={days[i]} />)}
            </div>
            <GhostButton style={{ width: "100%", height: 48 }} onClick={() => s.openPlanEditor()}>Plan your week</GhostButton>
          </>
        )}

        <MusclesThisWeek />

        <Section name="Goals" top={32} aside={<IconButton name="plus" label="New goal" onClick={() => s.set({ goalOpen: "strength" })} />}>
          {others.map((g) => <GoalRow key={g.id} goal={g} now={now} />)}
        </Section>
      </div>
    </div>
  );
}

const weekRow: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", margin: "-4px -10px 0" };

type Quiet = [icon: IconName, word: string, label: string, onClick: () => void];
/** The ways to start or log something that today's sessions don't cover. */
const QuietPair = ({ items, top }: { items: Quiet[]; top: number }) => (
  <div style={{ display: "flex", gap: 8, marginTop: top }}>
    {items.map(([icon, word, label, onClick]) => (
      <button key={word} type="button" className="pk-press" aria-label={label} onClick={onClick} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, height: 48, border: "none", borderRadius: radius.md, background: C.fill, color: C.ink, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
        <Icon name={icon} size={20} />{word}
      </button>
    ))}
  </div>
);

/** The bar that stays at the top while the page scrolls. */
export function TopBar({ title, onTitle, children }: { title: string; onTitle?: () => void; children?: ReactNode }) {
  return (
    <div style={{ position: "sticky", top: STICKY_TOP, zIndex: 2, display: "flex", alignItems: "center", gap: 12, margin: "0 -24px", padding: "2px 24px 4px", background: C.ground }}>
      <h1 style={{ ...h2Style, flex: 1, minWidth: 0 }}>
        {onTitle ? <button onClick={onTitle} style={{ font: "inherit", letterSpacing: "inherit", color: "inherit", padding: 0, border: "none", background: "none", textAlign: "left", cursor: "pointer" }}>{title}</button> : title}
      </h1>
      {children}
      <CoachButton />
    </div>
  );
}

/** "late Mar", "mid-Dec". */
const shortWhen = (w: NonNullable<GoalLadder["window"]>) => aboutWhen(w).replace(/([A-Z][a-z]{2})[a-z]*$/, "$1");

/** "2:18 to go", "8 kg to go". */
const toGo = (...x: Parameters<typeof testGap>) => `${testGap(...x).replace(/^(\d+:\d+) min$/, "$1")} to go`;

// ── The goal ────────────────────────────────────────────────────────────────
function LeadGoal({ goal, now }: { goal: GoalV3; now: Date }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const ladder = goalLadder(goal, s.data, now);
  const course = useMemo(() => goalCourse(goal, s.data), [goal, s.data]);
  const body = bodyMeasureOf(goal);
  const under = course ? (course.progress < 1 ? toGo(course.leafId, course.current, course.target, sys) : "Reached") : body ? "Add a weigh-in" : ladder.target != null ? `Going for ${ladder.target} / 100` : null;
  return (
    <button onClick={() => s.set({ goalDetailId: goal.id })} aria-label={`${goalName(goal, sys)}, open the goal`} style={{ display: "block", width: "calc(100% + 48px)", margin: "10px -24px 0", padding: 0, border: "none", background: "none", color: C.ink, textAlign: "left", cursor: "pointer" }}>
      {course && course.points.length > 1
        ? <Course course={course} ladder={ladder} now={now} sys={sys} />
        : (
          <span style={{ ...panelStyle, display: "block", margin: 0 }}>
            <span style={{ ...heroNum(34), display: "block", lineHeight: "42px" }}>{course ? testValue(course.leafId, course.current, sys) : ladder.current != null ? `${ladder.current} / 100` : body ? "Not measured" : "Not tested"}</span>
            {under && <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>{under}</span>}
          </span>
        )}
    </button>
  );
}

const W = 390, TOP = 44, BASE = 170, LEFT = 28, RIGHT = 347;

/** Your results so far, then the course from here to the target. Everything is in the test's own unit. */
function Course({ course: { leafId, points, current, target }, ladder, now, sys }: { course: GoalCourse; ladder: GoalLadder; now: Date; sys: UnitSystem }) {
  const end = ladder.window ? (ladder.window.low.getTime() + ladder.window.high.getTime()) / 2 : null;
  const t0 = points[0].at.getTime();
  const last = points[points.length - 1];
  // Without a date there is no course to draw, so today sits two thirds across.
  const t1 = end ?? t0 + (now.getTime() - t0) * 1.5;
  const x = (t: number) => LEFT + ((t - t0) / Math.max(1, t1 - t0)) * (RIGHT - LEFT);
  const span = target - points[0].value;
  // The way to a target leads up, a faster 5 km too. Only a weight that's meant to come down is drawn coming down.
  const falls = span < 0 && (leafId === "weight" || leafId === "fat");
  const [from, to] = falls ? [TOP, 150] : [150, TOP];
  const y = (v: number) => from + Math.max(-0.1, Math.min(1, span ? (v - points[0].value) / span : 1)) * (to - from);
  const line = points.map((p) => `${x(p.at.getTime()).toFixed(1)} ${y(p.value).toFixed(1)}`).join("L");
  const xNow = x(now.getTime()), xLast = x(last.at.getTime());
  const goal = testValue(leafId, target, sys, "target");
  const band = ladder.window && Math.max(30, x(ladder.window.high.getTime()) - x(ladder.window.low.getTime()));
  const months: { label: string; x: number }[] = [];
  for (const d = new Date(points[0].at.getFullYear(), points[0].at.getMonth() + 1, 1); d.getTime() < t1; d.setMonth(d.getMonth() + 1)) {
    const at = x(d.getTime());
    if (at > 66 && Math.abs(at - xNow) > 46 && at < 284) months.push({ label: d.toLocaleDateString("en-US", { month: "short" }), x: at });
  }
  // Where the axis ends: the date, or in a word why there isn't one.
  const when = ladder.window ? shortWhen(ladder.window).replace(/^\w/, (c) => c.toUpperCase())
    : ladder.status === "no_trend" ? "Not moving"
    : ladder.status === "too_far" ? "Far off"
    : ladder.status !== "reached" && ladder.healthy ? weeksText(ladder.healthy)
    : null;
  const said = `${testValue(leafId, current, sys)} now, going for ${goal}${ladder.window ? `, likely ${aboutWhen(ladder.window)}` : when ? `, ${when.toLowerCase()}${ladder.healthy && ladder.status !== "no_trend" && ladder.status !== "too_far" ? " at a healthy pace" : ""}` : ""}`;
  return (
    <svg viewBox={`0 0 ${W} 204`} width="100%" role="img" aria-label={said} style={{ display: "block", ...nums }}>
      <rect width={W} height={204} fill={C.panel} />
      {band && <rect x={RIGHT - band / 2} y={falls ? 92 : TOP} width={band} height={BASE - (falls ? 92 : TOP)} fill={C.overlay} />}
      <path d={`M${line}L${xLast} ${BASE}L${x(t0)} ${BASE}Z`} fill={C.overlay} />
      <path d={`M0 ${BASE}H${W}`} stroke={C.hair} />
      <path d={`M${xNow} ${BASE - 7}V${BASE}`} stroke={C.ink} strokeWidth={1.5} />
      {end != null
        ? <path d={`M${xLast} ${y(last.value)}L${RIGHT} ${to}`} stroke={C.inkDust} strokeWidth={2} strokeDasharray=".1 6" strokeLinecap="round" />
        : <path d={`M${xLast} ${to}H${RIGHT}`} stroke={C.ghost} strokeWidth={1.5} strokeDasharray="4 5" />}
      <path d={`M${line}`} fill="none" stroke={C.accent} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      {points.slice(0, -1).filter((_, i, a) => a.length < 7 || i === 0).map((p) => <circle key={p.at.getTime()} cx={x(p.at.getTime())} cy={y(p.value)} r={4} fill={C.accent} />)}
      <circle cx={xLast} cy={y(last.value)} r={6} fill="#fff" />
      <circle cx={RIGHT} cy={to} r={6} fill={C.panel} stroke="#fff" strokeWidth={2.5} />
      <g textAnchor={falls ? "end" : "start"}>
        <text x={falls ? 366 : 24} y={52} fill={C.ink} fontSize={34} fontWeight={600} letterSpacing="-.022em">{testValue(leafId, current, sys)}</text>
        <text x={falls ? 366 : 24} y={76} fill={C.inkDust} fontSize={14}>{ladder.status === "reached" ? "Target reached" : toGo(leafId, current, target, sys)}</text>
      </g>
      <text x={RIGHT - 16} y={falls ? to + 13 : to - 3} fill={C.ink} fontSize={14} fontWeight={600} textAnchor="end">{goal}</text>
      <g fontSize={13} fill={C.inkDust}>
        <text x={24} y={190}>{points[0].at.toLocaleDateString("en-US", { month: "short" })}</text>
        {months.map((m) => <text key={m.x} x={m.x} y={190} textAnchor="middle">{m.label}</text>)}
        {(!when || xNow < 270) && <text x={xNow} y={190} textAnchor="middle" fill={C.ink} fontWeight={600}>Today</text>}
        {when && <text x={366} y={190} textAnchor="end">{when}</text>}
      </g>
    </svg>
  );
}

function GoalRow({ goal, now }: { goal: GoalV3; now: Date }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const ladder = goalLadder(goal, s.data, now);
  const course = goalCourse(goal, s.data);
  const value = course ? testValue(course.leafId, course.current, sys) : ladder.current != null ? `${ladder.current}` : "";
  const share = course?.progress ?? (ladder.current != null && ladder.target ? Math.min(1, ladder.current / ladder.target) : 0);
  const when = ladder.window && shortWhen(ladder.window);
  const line = (course ? course.progress >= 1 : ladder.status === "reached") ? "Reached"
    : !course && ladder.current == null ? (bodyMeasureOf(goal) ? "Not measured" : "Not tested")
    : [course ? toGo(course.leafId, course.current, course.target, sys) : ladder.target != null && `${points(ladder.target - ladder.current!)} to go`, when].filter(Boolean).join(" · ");
  return (
    <button className="pk-press" onClick={() => s.set({ goalDetailId: goal.id })} style={{ display: "block", width: "100%", padding: "6px 0 12px", border: "none", background: "none", color: C.ink, textAlign: "left", cursor: "pointer" }}>
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span style={{ fontSize: 16, fontWeight: 560 }}>{goalName(goal, sys)}</span>
        <span style={{ ...nums, fontSize: 19, fontWeight: 600 }}>{value}</span>
      </span>
      <span style={{ display: "block", height: 6, margin: "8px 0 7px", borderRadius: 3, background: C.hair }}>
        <span style={{ display: "block", width: `${share * 100}%`, height: 6, borderRadius: 3, background: C.accent }} />
      </span>
      <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>{line}</span>
    </button>
  );
}

// ── The week ────────────────────────────────────────────────────────────────
type Got = { items: { item: WeeklyPlanItem; session: Session | null; done: boolean }[]; extra: Session[] };
/** What a day asked for beside what was logged on it, plus anything extra. */
function sessionsOf(d: WeekDayStatus, all: Session[], ticked: boolean): Got {
  const logged = all.filter((x) => x.localDay === d.dateKey).reverse(); // oldest first
  const hits = matchItems(d.items, logged);
  return {
    items: d.items.map((item, i) => ({ item, session: hits[i], done: !!hits[i] || ticked })),
    extra: logged.filter((x) => !hits.includes(x)),
  };
}

/** A day's column. Without a week to look into it is only a picture. */
function DayButton({ d, got, on, onClick }: { d: WeekDayStatus; got: Got; on?: boolean; onClick?: () => void }) {
  const said = [...got.items.map((x) => `${x.item.title}${x.done ? ", done" : ""}`), ...got.extra.map((x) => `${x.title}, done`)].join("; ") || "rest";
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      role={onClick ? undefined : "img"}
      aria-pressed={on}
      aria-label={`${dayName(d.dateKey)} ${Number(d.dateKey.slice(8))}: ${said}`}
      style={{ ...nums, display: "flex", flexDirection: "column", alignItems: "center", minHeight: onClick ? 112 : undefined, padding: "8px 0", borderRadius: radius.lg, border: "none", background: on ? C.field : "none", color: d.isToday || on ? C.ink : C.inkDust, cursor: onClick ? "pointer" : undefined }}
    >
      <span style={{ fontSize: 13, lineHeight: "18px", fontWeight: 430 }}>{d.dayLetter}</span>
      <span style={{ marginBottom: 8, fontSize: 15, lineHeight: "20px", fontWeight: d.isToday ? 700 : 560 }}>{Number(d.dateKey.slice(8))}</span>
      <span style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {got.items.map((x) => <IconDisc key={x.item.id} name={WORKOUT_ICON[x.item.type]} done={x.done} on={on} />)}
        {got.extra.map((x) => <IconDisc key={x.id} name={WORKOUT_ICON[x.type]} done />)}
        {said === "rest" && <span style={{ width: 8, height: 1.25, marginTop: 17, background: C.ghost }} />}
      </span>
    </Tag>
  );
}

// ── One session ─────────────────────────────────────────────────────────────
const SessionHead = ({ title, sub, children }: { title: string; sub: ReactNode; children?: ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 22 }}>
    <div style={{ minWidth: 0 }}>
      <h2 style={{ margin: 0, fontSize: 20, lineHeight: "26px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink }}>{title}</h2>
      <div style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{sub}</div>
    </div>
    {children}
  </div>
);

function PlannedSession({ item, session, done, day, first }: Got["items"][number] & { day: WeekDayStatus; first: boolean }) {
  const s = usePeak();
  const { data } = s;
  const { title, detail } = planItemText(item, data.routines);
  if (session) return <DoneSession session={session} title={title} />;

  const running = !!s.activeRun && s.activeRun.title === title;
  const records = item.type === "Cardio" && !!s.recorder && /^(run|walk)$/.test(activityNoun(title));
  const live = s.activeSession && (item.routineId ? s.activeSession.routineId === item.routineId : s.activeSession.title === title) ? s.activeSession : null;
  const usual = usualMinutes(data.sessions, item, title);
  const sub = [planFacts(detail), !/min|\bh\b/.test(detail ?? "") && usual && joinFig(figMin(usual))].filter(Boolean).join(" · ");
  const word = live || running ? "Resume" : item.type === "Gym" || records ? "Start" : "Log it";
  // A day you missed can still be started; the ones to come wait their turn.
  const go = () => s.startItem(item, day.isPast ? day.dateKey : undefined);
  const button = done || !(day.isToday || day.isPast) || (s.activeSession && !live) || (s.activeRun && !running) ? null : (
    first && day.isToday
      ? <PrimaryButton inline onClick={go}>{word}</PrimaryButton>
      : <GhostButton style={{ height: 40, padding: "0 18px" }} onClick={go}>{word}</GhostButton>
  );
  return (
    <section>
      <SessionHead title={title} sub={done ? "Marked done" : sub}>{done ? <DoneDisc /> : button}</SessionHead>
      {item.type === "Gym" ? <LiftPicture item={item} live={live} /> : <RunPicture title={title} detail={detail} day={day} />}
    </section>
  );
}

const usualMinutes = (sessions: Session[], item: WeeklyPlanItem, title: string): number | null => {
  const same = sessions.filter((x) => (item.routineId ? x.programId === item.routineId : x.title === title)).slice(0, 5).map(sessionMinutes).filter((m) => m > 0);
  return same.length ? Math.round(same.reduce((a, b) => a + b, 0) / same.length) : null;
};

const picture: CSSProperties = { ...panelStyle, marginTop: 14 };

/** What to beat in a routine, ticking itself off as sets are logged, beside the muscles it loads. */
function LiftPicture({ item, live }: { item: WeeklyPlanItem; live: ActiveSession | null }) {
  const { data } = usePeak();
  const sys = data.unitSystem;
  const routine = findRoutine(item.routineId, data.routines);
  if (!routine) return null;
  const goals = objectivesFor(routine, data.sessions, sys);
  const more = routine.exercises.length - goals.length;
  return (
    <div style={{ ...picture, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
      <ul aria-label="To beat" style={{ ...nums, flex: 1, minWidth: 0, margin: 0, padding: 0, listStyle: "none" }}>
        {goals.map((o) => (
          <li key={o.exerciseId} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44 }}>
            {live && <Check on={isMet(o, doneSets(live.exercises, o.exerciseId, sys))} size={20} />}
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 14, lineHeight: "19px", fontWeight: 560, color: C.ink }}>{EXERCISE_BY_ID[o.exerciseId]?.name ?? o.exerciseId}</span>
              <span style={{ display: "block", fontSize: 13, lineHeight: "17px", color: C.inkDust }}>{objectiveText(o, sys)}</span>
            </span>
          </li>
        ))}
        {more > 0 && <li aria-label={`${more} more`} style={{ marginTop: 4, fontSize: 13, lineHeight: "18px", color: C.inkDust }}>+{more}</li>}
      </ul>
      <BodyLoad muscles={routineMuscles(routine)} w={58} />
    </div>
  );
}

/** Repeats drawn as repeats. Any other run shows your last few of the same kind, with the
 *  planned distance as an outline when the plan names one. */
function RunPicture({ title, detail, day }: { title: string; detail?: string; day: WeekDayStatus }) {
  const { data } = usePeak();
  const reps = /(\d+)\s*[×x]\s*(\d+\s*(?:km|mi|min|m|s)\b)/i.exec(detail ?? "");
  if (reps && Number(reps[1]) <= 20) {
    const n = Number(reps[1]);
    return (
      <div role="img" aria-label={`${n} times ${reps[2]}, easy in between`} style={picture}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 84 }}>
          {Array.from({ length: n }, (_, i) => [
            i > 0 && <span key={`e${i}`} style={{ flex: 1, height: 18, borderRadius: 3, background: C.easy }} />,
            <span key={i} style={{ flex: 2, height: "100%", borderRadius: 4, background: C.accent }} />,
          ])}
        </div>
      </div>
    );
  }
  const sys = data.unitSystem;
  const runs = data.sessions
    .filter((x) => x.title.toLowerCase() === title.toLowerCase() && x.cardio?.[0]?.distance && x.localDay < day.dateKey)
    .slice(0, 5).reverse()
    .map((x) => ({ id: x.id, at: x.createdAt, km: x.cardio![0].distance!.value, min: x.cardio![0].duration.value }));
  if (!runs.length) return null;
  const goal = Number(/([\d.]+)\s*km/i.exec(detail ?? "")?.[1]) || null;
  const max = Math.max(...runs.map((r) => r.km), goal ?? 0);
  const col = (key: string, top: string, low: string, h: number, next?: boolean) => (
    <div key={key} style={{ ...nums, flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontSize: 13, lineHeight: "18px", color: next ? C.ink : C.inkDust, fontWeight: next ? 600 : 430 }}>
      {top}
      <div style={{ width: "100%", height: Math.max(6, h * 84), borderRadius: 4, boxSizing: "border-box", background: next ? "none" : C.easy, border: next ? `2px dashed ${C.accent}` : "none" }} />
      {low}
    </div>
  );
  return (
    <div style={{ ...picture, display: "flex", alignItems: "flex-end", gap: 8 }}>
      {runs.map((r) => col(r.id, figKm(r.km, sys).value, joinFig(figPace((r.min * 60) / r.km, sys)).split("\u00a0")[0], r.km / max))}
      {goal && col("goal", figKm(goal, sys).value, day.isToday ? "Today" : day.dayShort, goal / max, true)}
    </div>
  );
}

const DoneDisc = () => <span role="img" aria-label="Done"><IconDisc name="check" done /></span>;

/** A finished session: what it took and what you did. Pressing it opens the result. */
function DoneSession({ session, title }: { session: Session; title: string }) {
  const s = usePeak();
  const { data } = s;
  const item = useMemo(() => buildFeed(data, new Date()).find((x): x is SessionItem => x.kind === "session" && x.id === session.id)!, [data, session.id]);
  const minutes = sessionMinutes(session);
  const facts = [minutes > 0 && joinFig(figMin(minutes)), item.summary.totalSets > 0 && count(item.summary.totalSets, "set"), item.summary.totalDistanceKm > 0 && joinFig(figKm(item.summary.totalDistanceKm, data.unitSystem))].filter(Boolean).join(" · ") || "Logged";
  return (
    <section onClick={() => s.set({ finishedId: session.id })} style={{ cursor: "pointer" }}>
      <SessionHead title={title} sub={facts}>
        <button type="button" className="pk-press" aria-label={`${title}, done, ${facts}. See what moved`} style={{ display: "flex", padding: 0, border: "none", borderRadius: 17, background: "none", cursor: "pointer" }}><IconDisc name="check" done /></button>
      </SessionHead>
      <div style={{ marginTop: 14 }}><Picture item={item} sys={data.unitSystem} /></div>
    </section>
  );
}
