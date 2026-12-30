// Peak — the components the coach can put in a message (the list, and what each is for, is `Show` in coachReplies.ts).
// Each finds its own numbers in the log. One whose goal, day or session is gone draws nothing. To add one: a line in
// `Show`, and its view in PARTS.
import type { ComponentType, ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { GhostButton, cardStyle, heroNum, nums, unitStyle } from "../components/ui";
import { GradeBar, R, testName } from "../components/game";
import { Icon, IconDisc, WORKOUT_ICON } from "../components/Icon";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { DIM_META, LEAF_BY_ID } from "../data/capabilityTree";
import { Estimate, Figs, nameOf, said } from "../components/food/AddFood";
import { Menu, MenuItem } from "../components/Menu";
import { RowText, plain } from "../components/list";
import { MEALS, amountText, mealAt, targetsOf, totals } from "../engine/food";
import { gradeOf, nextGrade, planItemText } from "../engine/game";
import { shortDate } from "../engine/goalLadder";
import { leafDots } from "../engine/limiter";
import { leadOf, trainWeek } from "../engine/today";
import { planGrid } from "../engine/weeklyPlan";
import { localDayKey } from "../utils/date";
import { LineChart } from "../viz/Trend";
import { whenNext, type Show } from "./coachReplies";
import { Eaten } from "./Food";
import { GoalRow, LeadGoal, SessionsCard, useFeed } from "./Train";

type Of<K extends Show["show"]> = Extract<Show, { show: K }>;
const Rule = () => <div aria-hidden style={{ height: 1, margin: "0 20px", background: C.hair }} />;

function DayPart({ day }: Of<"day">) {
  const feed = useFeed(), { data } = usePeak(), of = (at: Date) => trainWeek(data, at).days.find((x) => x.dateKey === day);
  const now = of(new Date()), d = now ?? of(new Date(`${day}T12:00`));
  // Further up the chat, a week that's over: what was done. The plan may have been another one then.
  return d ? <SessionsCard planned={now ? d.planned : d.planned.filter((x) => x.session)} day={d} feed={feed} /> : null;
}

function FoodPart({ day }: Of<"food">) {
  const s = usePeak(), { data } = s, now = new Date();
  return (
    <div style={{ ...cardStyle, padding: 16 }}>
      <Eaten eaten={totals(data.foodLog.filter((e) => e.day === day))} targets={data.foodPlan.track === "none" ? null : targetsOf(data, now)} lead={leadOf(data)} />
      {day === localDayKey(now) && <GhostButton style={{ width: "100%", height: 44, marginTop: 16 }} onClick={() => s.set({ foodDay: null, foodAdd: mealAt(now.getHours()) })}>Add food</GhostButton>}
    </div>
  );
}

function GoalsPart({ ids }: Of<"goals">) {
  const now = new Date(), goals = usePeak().data.goals.filter((g) => ids.includes(g.id));
  if (ids.length === 1) return goals[0] ? <LeadGoal goal={goals[0]} now={now} /> : null;
  return goals.length ? <div style={cardStyle}>{goals.map((g, i) => <GoalRow key={g.id} goal={g} now={now} line={i > 0} />)}</div> : null;
}

function TestsPart({ ids }: Of<"tests">) {
  const known = ids.filter((id) => LEAF_BY_ID[id]);
  return known.length ? <div style={cardStyle}>{known.map((id, i) => <div key={id}>{i > 0 && <Rule />}<Test id={id} alone={known.length === 1} /></div>)}</div> : null;
}

/** Where one test stands. Without a result it's a name, what it's for and its button. */
function Test({ id, alone }: { id: string; alone: boolean }) {
  const s = usePeak(), ls = s.data.leafScores[id], score = ls?.peakScore == null ? null : Math.round(ls.peakScore * 100);
  const take = BENCHMARK_BY_LEAF[id] && <GhostButton style={{ flexShrink: 0, height: 40 }} onClick={() => s.openTest(id)}>{score == null ? "Test" : "Re-test"}</GhostButton>;
  const dots = alone ? leafDots(s.data, id) : [];
  const line = (left: ReactNode) => <div style={{ ...nums, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 40, fontSize: 15, lineHeight: "20px", color: C.inkDust }}><span>{left}</span>{take}</div>;
  if (score == null) return <div style={{ padding: "10px 16px 10px 20px" }}>{line(<><b style={{ display: "block", fontSize: 16, lineHeight: "22px", fontWeight: 600, color: C.ink }}>{testName(id)}</b>{DIM_META[LEAF_BY_ID[id].dimension].label}</>)}</div>;
  return (
    <div style={{ padding: "14px 16px 12px 20px" }}>
      <div style={{ ...nums, display: "flex", alignItems: "baseline", gap: 10, paddingRight: 4 }}>
        <R g={gradeOf(score)} style={{ fontSize: alone ? 26 : 17 }} />
        <span style={{ flex: 1, fontSize: 16, fontWeight: 600 }}>{testName(id)}</span>
        <span style={alone ? heroNum(26) : { fontSize: 19, fontWeight: 600 }}>{score}{alone && <span style={unitStyle}> / 100</span>}</span>
      </div>
      <div style={{ margin: "12px 4px 10px 0" }}>
        {dots.length > 1
          ? <LineChart points={dots.map((d) => ({ at: d.at, value: d.score }))} target={nextGrade(score)?.from} label={`Score ${dots.map((d) => d.score).join(", ")}${nextGrade(score) ? `. ${nextGrade(score)!.g} starts at ${nextGrade(score)!.from}` : ""}`} />
          : <GradeBar score={score} />}
      </div>
      {line(whenNext(ls).replace(/^a/, "A"))}
    </div>
  );
}

/** Planned sessions week by week: filled is done, an open ring is missed, its icon is still to come. */
function WeeksPart({ item }: Of<"weeks">) {
  const { data } = usePeak(), now = new Date(), grid = planGrid(data, now);
  const rows = grid?.rows.filter((r) => !item || r.item.id === item) ?? [];
  if (!grid || !rows.length) return null;
  return (
    <div style={{ ...cardStyle, ...nums, display: "grid", gridTemplateColumns: `minmax(72px, 1fr) repeat(${grid.weeks.length}, minmax(32px, 42px))`, alignItems: "center", padding: "12px 12px 8px 20px", fontSize: 13, lineHeight: "20px", color: C.inkDust }}>
      <span />
      {grid.weeks.map((w, i) => <span key={+w.start} style={{ display: "grid", placeItems: "center", whiteSpace: "nowrap", fontWeight: w.now ? 600 : 430, color: w.now ? C.ink : C.inkDust }}>{w.now ? "Now" : i === 0 ? shortDate(w.start, now) : ""}</span>)}
      {rows.map(({ item: x, cells }) => {
        const { title } = planItemText(x, data.routines);
        return [
          <span key={x.id} style={{ fontSize: 15, color: C.ink }}>{title}</span>,
          ...cells.map((c, i) => (
            <span key={`${x.id}${i}`} role="img" aria-label={`${title}, ${grid.weeks[i].now ? "this week" : `week of ${shortDate(grid.weeks[i].start, now)}`}: ${c === "todo" ? "still to come" : c === "none" ? "before your plan" : c}`} style={{ display: "grid", placeItems: "center", height: 40 }}>
              {c === "none" ? <span style={{ width: 8, height: 1.25, background: C.ghost }} />
                : c === "missed" ? <span style={{ width: 28, height: 28, border: `1.5px solid ${C.ghost}`, borderRadius: 14 }} />
                : c === "todo" ? <IconDisc name={WORKOUT_ICON[x.type]} size={28} />
                : <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: 14, background: C.accent, color: C.onAction }}><Icon name="check" size={16} stroke={2.2} /></span>}
            </span>
          )),
        ];
      })}
    </div>
  );
}

/** Food to look over and add. Once it's added it shows what's in the log, so Undo or taking it all off brings Add back. */
function AddPart({ seen, meal, day = localDayKey(), ids, old }: Of<"add">) {
  const s = usePeak(), name = `${nameOf(meal)}${day === localDayKey() ? "" : `, ${shortDate(new Date(`${day}T12:00`), new Date())}`}`, entries = s.data.foodLog.filter((e) => ids?.includes(e.id)), lead = leadOf(s.data);
  // Kept in the message, so it's still there when you come back to the tab.
  const change = (to: Partial<Of<"add">>) => s.set(({ coachChat }) => ({ coachChat: coachChat.map((m) => ({ ...m, say: m.say.map((x) => (typeof x !== "string" && x.show === "add" && x.seen === seen ? { ...x, ...to } : x)) })) }));
  const head = { fontSize: 17, lineHeight: "24px", fontWeight: 600, color: C.ink } as const;
  if (old && !entries.length) return <p style={{ margin: "4px 16px", fontSize: 15, lineHeight: "20px", color: C.inkDust }}>Corrected below</p>;
  return (
    <div style={{ ...cardStyle, padding: "10px 16px 16px" }}>
      {entries.length ? (
        <>
          <div role="status" style={{ ...head, display: "flex", alignItems: "center", gap: 8, height: 36 }}><Icon name="check" size={18} stroke={2.2} />Added to {nameOf(entries[0].meal).toLowerCase()}</div>
          {entries.map((e) => <button key={e.id} type="button" className="pk-press" onClick={() => s.set({ foodEdit: e.id })} style={{ ...plain, width: "100%", display: "flex", alignItems: "center", minHeight: 56 }}><RowText title={e.name} sub={`${amountText(e)} · ${said(e[lead], lead)}`} /></button>)}
          <Figs of={totals(entries)} style={{ margin: "18px 0 4px" }} />
        </>
      ) : (
        <>
          <Menu label={`Meal: ${nameOf(meal)}`} align="left" width={180} style={{ ...head, width: "auto", height: 36, gap: 4, justifyContent: "flex-start" }} trigger={<>{name}<Icon name="down" size={18} /></>}>
            {MEALS.map(([id, label]) => <MenuItem key={id} checked={id === meal} onClick={() => change({ meal: id })}>{label}</MenuItem>)}
          </Menu>
          <Estimate seen={seen} meal={meal} day={day} onChange={(to) => change({ seen: to })} onAdd={(added) => change({ ids: added })} />
        </>
      )}
    </div>
  );
}

const PARTS: { [K in Show["show"]]: ComponentType<Of<K>> } = { day: DayPart, food: FoodPart, goals: GoalsPart, tests: TestsPart, weeks: WeeksPart, add: AddPart };

export function Part(part: Show) {
  const View = PARTS[part.show] as ComponentType<Show> | undefined;
  return View ? <View {...part} /> : null;
}
