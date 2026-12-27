// Peak — Today, on Train: the chosen day's sessions with the next one large, the main goal and how it's going,
// the muscles this week got sets for, and the workouts before it.
import { useMemo, type ReactNode } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { GhostButton, PrimaryButton, Section, cardStyle, h2Style, heroNum, nums } from "../components/ui";
import { goalName, points, testGap, testValue, weeksText } from "../components/game";
import { Icon, IconButton, IconDisc, WORKOUT_ICON, type IconName } from "../components/Icon";
import { ArtTile, Figure, artOfSession, hasFigure } from "../components/Art";
import { LinkRow, RowText, plain } from "../components/list";
import { BodyLoad } from "../components/feed/visuals";
import { MusclesThisWeek } from "../components/Muscles";
import { usePlanned } from "../components/PlannedPage";
import { count, figKm, figMin, fmtShort, heroOf, joinFig } from "../components/feed/format";
import type { Day, Planned } from "../engine/today";
import { buildFeed, keyToDate, sessionMinutes, type SessionItem } from "../engine/feed";
import { addDays } from "../engine/food";
import { aboutWhen, bodyMeasureOf, goalCourse, goalLadder, type GoalCourse, type GoalLadder } from "../engine/goalLadder";
import { localDayKey } from "../utils/date";
import type { GoalV3, Session, UnitSystem } from "../types";

const PAST = 4; // workouts listed; the rest are on You

export function Train({ day, hasPlan }: { day: Day; hasPlan: boolean }) {
  const s = usePeak(), { data } = s;
  const now = new Date(), today = localDayKey(now);
  const [lead, ...others] = data.goals.filter((g) => g.state !== "achieved");
  const feed = useFeed();

  const busy = !!(s.activeSession || s.activeRun);
  const isLive = (x: Planned) => (x.item.routineId ? s.activeSession?.routineId === x.item.routineId : !!x.item.title && (s.activeSession ?? s.activeRun)?.title === x.item.title);
  const waiting = day.planned.filter((x) => !x.done);
  // The one that's running, else the lifting: it's what most people open this for.
  const next = waiting.find(isLive) ?? waiting.find((x) => x.item.type === "Gym") ?? waiting[0];
  const rest = day.planned.filter((x) => x !== next);
  const past = data.sessions.filter((x) => x.localDay !== day.dateKey && x.localDay <= today).slice(0, PAST);

  const start = () => s.set({ startOpen: true });
  const logPast = () => s.set({ logOpen: true, logPreset: day.isPast ? { type: "Gym", title: "", day: day.dateKey } : null });
  const run: Quiet[] = s.recorder ? [["run", "Run", "Record a run", () => s.openRun()]] : [];
  const older: Quiet = ["plus", "Past workout", "Log a past workout", logPast];

  return (
    <>
      <div aria-live="polite" style={{ display: "grid", gap: 10 }}>
        {next && <UpNext key={next.item.id} planned={next} day={day} onOther={day.isToday && !busy ? start : undefined} />}
        <SessionsCard planned={rest} day={day} feed={feed} />
        {hasPlan && !day.planned.length && !day.extra.length && <div style={{ ...cardStyle, padding: "18px 20px", fontWeight: 600 }}>Rest day</div>}
      </div>

      {hasPlan
        ? day.isToday && !busy && !next && <QuietPair top={10} items={[...run, ["gym", "Workout", "Start a workout", start], ...(run.length ? [] : [older])]} />
        : (
          <>
            {!busy && <PrimaryButton style={{ marginTop: day.extra.length ? 10 : 0 }} onClick={start}>Start workout</PrimaryButton>}
            <QuietPair top={8} items={[...(busy ? [] : run), older]} />
            <GhostButton style={{ width: "100%", height: 48, marginTop: 8 }} onClick={() => s.openPlanEditor()}>Plan your week</GhostButton>
          </>
        )}

      {lead && <div style={{ marginTop: 10 }}><LeadGoal goal={lead} now={now} /></div>}
      <MusclesThisWeek />

      {past.length > 0 && (
        <Section name="Past workouts" top={26} inset aside={<IconButton name="plus" label="Log a past workout" onClick={logPast} />}>
          <div style={cardStyle}>{past.map((x, i) => <PastRow key={x.id} session={x} item={feed.get(x.id)} today={today} line={i > 0} />)}</div>
        </Section>
      )}

      <Section name={lead ? "More goals" : "Goals"} top={26} inset aside={<IconButton name="plus" label="New goal" onClick={() => s.set({ goalOpen: "strength" })} />}>
        {others.length > 0 && <div style={cardStyle}>{others.map((g, i) => <GoalRow key={g.id} goal={g} now={now} line={i > 0} />)}</div>}
      </Section>
      {hasPlan && <div style={{ marginTop: 8, padding: "0 10px" }}><LinkRow onClick={() => s.openPlanEditor()}>Edit your week</LinkRow></div>}
    </>
  );
}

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

// ── Sessions ────────────────────────────────────────────────────────────────
type Feed = Map<string, SessionItem>;
export function useFeed(): Feed {
  const { data } = usePeak();
  return useMemo(() => new Map(buildFeed(data, new Date()).flatMap((x) => (x.kind === "session" ? [[x.id, x] as const] : []))), [data]);
}

/** Sessions of a day as rows: planned ones with their Start, finished ones ticked. The coach's chat shows it too. */
export const SessionsCard = ({ planned, day, feed }: { planned: Planned[]; day: Day; feed: Feed }) => (planned.length + day.extra.length > 0 ? (
  <div style={cardStyle}>
    {planned.map((x, i) => (x.session
      ? <DoneRow key={x.item.id} session={x.session} item={feed.get(x.session.id)} title={x.item.title} line={i > 0} />
      : <PlannedRow key={x.item.id} planned={x} day={day} line={i > 0} />))}
    {day.extra.map((x, i) => <DoneRow key={x.id} session={x} item={feed.get(x.id)} title={x.title} line={planned.length + i > 0} />)}
  </div>
) : null);

/** The session to do next: what it is, and one button. Pressing the rest of it shows what's in it. */
function UpNext({ planned, day, onOther }: { planned: Planned; day: Day; onOther?: () => void }) {
  const s = usePeak();
  const { title, facts, art, muscles, word, go } = usePlanned(planned, day);
  return (
    <section style={{ ...cardStyle, padding: "0 16px" }}>
      <button type="button" className="pk-press" aria-label={`${title}${facts ? `, ${facts}` : ""}. See what's in it`} onClick={() => s.set({ planOpen: { id: planned.item.id, day: day.dateKey } })}
        style={{ ...plain, position: "relative", display: "block", width: "100%", height: 164, padding: "20px 0 0 4px" }}>
        <span aria-hidden style={{ position: "absolute", right: 0, top: 10, width: 188, height: 148, display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
          {hasFigure(art) ? <Figure of={art} style={{ width: 188, height: 148, objectPosition: "right center" }} /> : muscles.length ? <BodyLoad muscles={muscles} w={72} /> : <IconDisc name={WORKOUT_ICON[art.type]} size={104} />}
        </span>
        <span style={{ position: "relative", display: "block", maxWidth: 164 }}>
          <span style={{ ...h2Style, display: "block" }}>{title}</span>
          <span style={{ ...nums, display: "block", marginTop: 2, fontSize: 15, lineHeight: "20px", color: C.inkDust }}>{facts.split(" · ").map((x) => <span key={x} style={{ display: "block" }}>{x}</span>)}</span>
        </span>
      </button>
      {go && (day.isToday ? <PrimaryButton onClick={go}>{word}</PrimaryButton> : <GhostButton style={{ width: "100%", height: 48 }} onClick={go}>{word}</GhostButton>)}
      {onOther
        ? <button type="button" className="pk-press" onClick={onOther} style={{ ...plain, display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: 52, padding: "0 4px", fontSize: 15, fontWeight: 560 }}>Pick another<span style={{ color: C.inkWorn }}><Icon name="right" size={20} /></span></button>
        : go && <div style={{ height: 16 }} />}
    </section>
  );
}

/** One workout in a card's list: its drawing, two lines, and what's at the end of it. */
const WorkoutRow = ({ art, title, sub, end, line, label, onClick }: { art: ReactNode; title: string; sub: ReactNode; end?: ReactNode; line: boolean; label?: string; onClick: () => void }) => (
  <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, paddingRight: 16 }}>
    {line && <span aria-hidden style={{ position: "absolute", top: 0, left: 82, right: 0, height: 1, background: C.hair }} />}
    <button type="button" className="pk-press" aria-label={label} onClick={onClick} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 14, padding: "10px 0 10px 12px" }}>
      {art}<RowText title={title} sub={sub} />
    </button>
    {end}
  </div>
);

function PlannedRow({ planned, day, line }: { planned: Planned; day: Day; line: boolean }) {
  const s = usePeak();
  const { title, facts, art, word, go } = usePlanned(planned, day);
  return <WorkoutRow art={<ArtTile of={art} />} title={title} sub={planned.done ? "Marked done" : facts} line={line} onClick={() => s.set({ planOpen: { id: planned.item.id, day: day.dateKey } })}
    end={planned.done ? <DoneDisc /> : go && <GhostButton style={{ height: 40, padding: "0 16px" }} onClick={go}>{word}</GhostButton>} />;
}

const DoneDisc = () => <span role="img" aria-label="Done" style={{ flexShrink: 0 }}><IconDisc name="check" size={30} done /></span>;

const factsOf = (session: Session, item: SessionItem | undefined, sys: UnitSystem): string => {
  const minutes = sessionMinutes(session), { totalSets = 0, totalDistanceKm = 0 } = item?.summary ?? {};
  return [minutes > 0 && joinFig(figMin(minutes)), totalSets > 0 && count(totalSets, "set"), totalDistanceKm > 0 && joinFig(figKm(totalDistanceKm, sys))].filter(Boolean).join(" · ") || "Logged";
};

/** A finished session: pressing it opens what it moved. */
function DoneRow({ session, item, title, line }: { session: Session; item?: SessionItem; title: string; line: boolean }) {
  const s = usePeak(), facts = factsOf(session, item, s.data.unitSystem);
  return <WorkoutRow art={<ArtTile of={artOfSession(session)} />} title={title} sub={facts} line={line} label={`${title}, done, ${facts}. See what moved`} end={<DoneDisc />} onClick={() => s.set({ finishedId: session.id })} />;
}

/** An earlier one, with its best set or its distance. The arrow means that beat something. */
function PastRow({ session, item, today, line }: { session: Session; item?: SessionItem; today: string; line: boolean }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const minutes = sessionMinutes(session), hero = item && heroOf(item, sys);
  const day = session.localDay, when = day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : day > addDays(today, -7) ? dayName(day) : fmtShort(keyToDate(day));
  return <WorkoutRow art={<ArtTile of={artOfSession(session)} />} title={session.title} sub={[when, minutes > 0 && joinFig(figMin(minutes))].filter(Boolean).join(" · ")} line={line} onClick={() => s.set({ sessionDetailId: session.id })}
    end={hero && (
      <span style={{ ...nums, display: "flex", alignItems: "center", gap: 4, flexShrink: 0, fontSize: 14 }}>
        {item.best && <span role="img" aria-label="A best" style={{ color: C.accent }}><Icon name="up" size={16} stroke={1.9} /></span>}{joinFig(hero.fig)}
      </span>
    )} />;
}

// ── The week ────────────────────────────────────────────────────────────────
export const dayName = (key: string) => keyToDate(key).toLocaleDateString("en-US", { weekday: "long" });

/** Each day's sessions as discs: coral done, teal planned, a dash for rest. */
export const TrainWeek = ({ days, on, onPick }: { days: Day[]; on: Day; onPick: (i: number) => void }) => (
  <>{days.map((d, i) => {
    const all = [...d.planned.map((x) => ({ id: x.item.id, type: x.item.type, title: x.item.title, done: x.done })), ...d.extra.map((x) => ({ id: x.id, type: x.type, title: x.title, done: true }))];
    const few = all.length > 2 ? all.slice(0, 1) : all, size = all.length > 1 ? 22 : 36;
    return (
      <DayColumn key={d.dateKey} letter={d.dayLetter} today={d.isToday} on={d === on} onClick={() => onPick(i)}
        label={`${dayName(d.dateKey)}${d.isToday ? ", today" : ""}: ${all.map((x) => `${x.title}${x.done ? ", done" : ""}`).join("; ") || "rest"}`}>
        {few.map((x) => <IconDisc key={x.id} name={WORKOUT_ICON[x.type]} size={size} done={x.done} on={d === on} />)}
        {all.length > 2 && <span style={{ ...nums, fontSize: 13, fontWeight: 600 }}>+{all.length - 1}</span>}
        {!all.length && <span style={{ width: 8, height: 1.25, background: C.ghost }} />}
      </DayColumn>
    );
  })}</>
);

/** One day of the strip at the top, on either tile. */
export const DayColumn = ({ letter, today, on, disabled, label, onClick, children }: { letter: string; today: boolean; on: boolean; disabled?: boolean; label: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label}
    style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, minWidth: 0, padding: "6px 0", border: "none", borderRadius: radius.lg, background: on ? C.field : "none", color: today || on ? C.ink : C.inkDust, cursor: disabled ? "default" : "pointer" }}>
    <span style={{ fontSize: 13, lineHeight: "18px", fontWeight: today ? 700 : 430 }}>{letter}</span>
    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 2, height: 36 }}>{children}</span>
  </button>
);

/** "late Mar", "mid-Dec". */
const shortWhen = (w: NonNullable<GoalLadder["window"]>) => aboutWhen(w).replace(/([A-Z][a-z]{2})[a-z]*$/, "$1");

/** "2:18 to go", "8 kg to go". */
const toGo = (...x: Parameters<typeof testGap>) => `${testGap(...x).replace(/^(\d+:\d+) min$/, "$1")} to go`;

// ── The goal ────────────────────────────────────────────────────────────────
export function LeadGoal({ goal, now }: { goal: GoalV3; now: Date }) {
  const s = usePeak(), sys = s.data.unitSystem;
  const ladder = goalLadder(goal, s.data, now);
  const course = useMemo(() => goalCourse(goal, s.data), [goal, s.data]);
  const body = bodyMeasureOf(goal);
  const under = course ? (course.progress < 1 ? toGo(course.leafId, course.current, course.target, sys) : "Reached") : body ? "Add a weigh-in" : ladder.target != null ? `Going for ${ladder.target} / 100` : null;
  return (
    <button type="button" className="pk-press" onClick={() => s.set({ goalDetailId: goal.id })} aria-label={`${goalName(goal, sys)}, open the goal`} style={{ ...plain, ...cardStyle, display: "block", width: "100%" }}>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 14px 0 22px", fontSize: 16, lineHeight: "24px", fontWeight: 600 }}>{goalName(goal, sys)}<span style={{ color: C.inkWorn }}><Icon name="right" size={20} /></span></span>
      {course && course.points.length > 1
        ? <Course course={course} ladder={ladder} now={now} sys={sys} />
        : (
          <span style={{ display: "block", padding: "8px 22px 16px" }}>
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
    <svg viewBox={`0 16 ${W} 188`} width="100%" role="img" aria-label={said} style={{ display: "block", ...nums }}>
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

export function GoalRow({ goal, now, line: ruled }: { goal: GoalV3; now: Date; line: boolean }) {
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
    <button className="pk-press" onClick={() => s.set({ goalDetailId: goal.id })} style={{ display: "block", width: "100%", padding: "12px 20px 14px", border: "none", borderTop: ruled ? `1px solid ${C.hair}` : "none", background: "none", color: C.ink, textAlign: "left", cursor: "pointer" }}>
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
