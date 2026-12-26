// Peak — weekly routine plan status (§6.4). PURE / DETERMINISTIC given
// (plan, sessions, asOf). Derives the current-week agenda + adherence from the
// recurring 7-day plan and the honest Session history. Nothing is fabricated:
// a planned day is only "done" when a Session exists that calendar day or the
// user explicitly ticked it; a never-planned day stays a rest day.

import type { PeakData, Session, WeeklyPlan, WeeklyPlanItem } from "../types";
import { pad2 } from "../units";

export type DayKind = "done" | "today" | "upcoming" | "missed" | "rest";

export type WeekDayStatus = {
  weekday: number;          // 0 = Mon … 6 = Sun
  dateKey: string;          // "YYYY-MM-DD" local
  dayShort: string;         // "Mon"
  dayLetter: string;        // "M"
  dateLabel: string;        // "Jun 8"
  items: WeeklyPlanItem[];
  isRest: boolean;
  isToday: boolean;
  isPast: boolean;          // calendar day strictly before today
  loggedSession: boolean;   // a real Session exists that day
  done: boolean;            // completed (logged that day or manually ticked)
  kind: DayKind;
};

export type WeekStatus = {
  days: WeekDayStatus[];
  hasPlan: boolean;
  planCount: number;        // planned (non-rest) days this week
  doneCount: number;        // completed planned days this week
  pct: number;              // doneCount / planCount, 0 when planCount is 0
  weekRangeLabel: string;   // "Jun 8 – 14"
  onPlanRate: number | null; // trailing-28d adherence [0,1], or null when nothing to rate
  todayIndex: number;       // 0..6 (Mon-based)
  todayItems: WeeklyPlanItem[];
};

const DOW_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A blank week (7 rest days) — the shape an unset plan renders against. */
export const EMPTY_WEEK_DAYS: WeeklyPlanItem[][] = [[], [], [], [], [], [], []];

/** Monday-based weekday index: Mon = 0 … Sun = 6. */
export function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

const dayKey = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Local-midnight Date n days from the given date (DST-safe via the y/m/d ctor). */
function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

/** True when there is no plan, or every weekday is empty. */
export function planIsEmpty(plan: WeeklyPlan | null): boolean {
  return !plan || plan.days.every((d) => d.length === 0);
}

/**
 * Build the current-week agenda + adherence. `asOf` is "now"; the week is the
 * Monday→Sunday block containing it. Per-day status is derived from the recurring
 * plan and the real Session history (matched by local-day), with manual ticks
 * from `plan.completions` layered on top.
 */
export function computeWeekStatus(
  plan: WeeklyPlan | null,
  sessions: Session[],
  asOf: Date,
): WeekStatus {
  const today = new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate());
  const todayKey = dayKey(today);
  const todayIdx = mondayIndex(today);
  const monday = addDays(today, -todayIdx);

  const sessionDays = new Set(sessions.map((s) => s.localDay));
  const completions = new Set(plan?.completions ?? []);
  const days7 = plan?.days ?? EMPTY_WEEK_DAYS;

  const days: WeekDayStatus[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const dKey = dayKey(date);
    const items = days7[i] ?? [];
    const isRest = items.length === 0;
    const isToday = dKey === todayKey;
    const isPast = dKey < todayKey;
    const loggedSession = sessionDays.has(dKey);
    // "done" is earned: a real Session that day, or an explicit tick — but a tick
    // on a FUTURE day never counts (you can't complete a workout that hasn't
    // happened), so it can't inflate this week's progress.
    const done = !isRest && (loggedSession || (completions.has(dKey) && dKey <= todayKey));
    let kind: DayKind;
    if (isRest) kind = "rest";
    else if (done) kind = "done";
    else if (isToday) kind = "today";
    else if (isPast) kind = "missed";
    else kind = "upcoming";
    days.push({
      weekday: i,
      dateKey: dKey,
      dayShort: DOW_SHORT[i],
      dayLetter: DOW_SHORT[i][0],
      dateLabel: `${MONTHS[date.getMonth()]} ${date.getDate()}`,
      items,
      isRest,
      isToday,
      isPast,
      loggedSession,
      done,
      kind,
    });
  }

  const planned = days.filter((d) => !d.isRest);
  const planCount = planned.length;
  const doneCount = planned.filter((d) => d.done).length;
  const pct = planCount ? doneCount / planCount : 0;

  // Week range label, e.g. "Jun 8 – 14" (drop the trailing month when it matches).
  const startD = monday;
  const endD = addDays(monday, 6);
  const weekRangeLabel =
    startD.getMonth() === endD.getMonth()
      ? `${days[0].dateLabel} – ${endD.getDate()}`
      : `${days[0].dateLabel} – ${days[6].dateLabel}`;

  // Trailing-28d adherence: of the PAST planned weekdays since the plan was created
  // (and within the window), the fraction completed. Today (not yet over) is excluded
  // so an unfinished day never drags the rate down. null when there is nothing to rate.
  let onPlanRate: number | null = null;
  if (plan && !planIsEmpty(plan)) {
    const createdKey = plan.createdAt ? plan.createdAt.slice(0, 10) : "";
    let planned28 = 0;
    let done28 = 0;
    for (let back = 1; back <= 28; back++) {
      const d = addDays(today, -back);
      const k = dayKey(d);
      if (createdKey && k < createdKey) continue; // before the plan existed
      const idx = mondayIndex(d);
      if ((days7[idx] ?? []).length === 0) continue; // rest weekday — not planned
      planned28 += 1;
      if (sessionDays.has(k) || completions.has(k)) done28 += 1;
    }
    onPlanRate = planned28 > 0 ? done28 / planned28 : null;
  }

  return {
    days,
    hasPlan: !planIsEmpty(plan),
    planCount,
    doneCount,
    pct,
    weekRangeLabel,
    onPlanRate,
    todayIndex: todayIdx,
    todayItems: days[todayIdx].items,
  };
}

/** Which session did each planned item, in order: the same routine or title first, then
 *  (unless `strict`) any other session of that kind. Null = not done. */
export function matchItems(items: WeeklyPlanItem[], sessions: Session[], strict = false): (Session | null)[] {
  const left = [...sessions];
  const take = (ok: (s: Session) => boolean) => {
    const i = left.findIndex(ok);
    return i < 0 ? null : left.splice(i, 1)[0];
  };
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const out = items.map((it) => take((s) => (it.routineId ? s.programId === it.routineId : s.type === it.type && same(s.title, it.title))));
  return strict ? out : out.map((s, i) => s ?? take((x) => x.type === items[i].type));
}

const activeDays = (sessions: Session[], monday: Date) => {
  const keys = new Set(Array.from({ length: 7 }, (_, i) => dayKey(addDays(monday, i))));
  return new Set(sessions.map((s) => s.localDay).filter((k) => keys.has(k)));
};

/** Weeks in a row you kept the plan, counting this one once it's complete. A missed day
 *  made up on another day of the same week still counts. Without a plan, any training does. */
export function weekStreak(data: Pick<PeakData, "weeklyPlan" | "sessions">, now: Date): number {
  const { weeklyPlan: plan, sessions } = data;
  // ponytail: past weeks are judged against today's plan shape; keep plan revisions if edits skew it.
  const kept = (back: number) => {
    const monday = addDays(now, -mondayIndex(now) - 7 * back);
    const active = activeDays(sessions, monday);
    for (const k of plan?.completions ?? []) if (k >= dayKey(monday) && k <= dayKey(addDays(monday, 6))) active.add(k);
    const need = planIsEmpty(plan) ? 1 : plan!.days.filter((d) => d.length).length;
    return active.size >= need;
  };
  let n = 0;
  while (kept(n + 1)) n++;
  return n + (kept(0) ? 1 : 0);
}

export type GridCell = "done" | "missed" | "todo" | "none";
export type PlanGrid = { weeks: { start: Date; now: boolean }[]; rows: { item: WeeklyPlanItem; day: number; cells: GridCell[] }[] };

/** Each planned session across the last few weeks, this week last. */
export function planGrid(data: Pick<PeakData, "weeklyPlan" | "sessions">, now: Date, weeks = 5): PlanGrid | null {
  const plan = data.weeklyPlan;
  if (planIsEmpty(plan)) return null;
  const items = plan!.days.flatMap((d, day) => d.map((item) => ({ item, day })));
  const today = dayKey(now);
  const created = dayKey(new Date(plan!.createdAt));
  const starts = Array.from({ length: weeks }, (_, i) => addDays(now, -mondayIndex(now) - 7 * (weeks - 1 - i)));
  const columns = starts.map((monday) => {
    const keys = items.map(({ day }) => dayKey(addDays(monday, day)));
    const inWeek = data.sessions.filter((s) => s.localDay >= dayKey(monday) && s.localDay <= dayKey(addDays(monday, 6)));
    const hits = matchItems(items.map((x) => x.item), [...inWeek].reverse(), true);
    return keys.map((k, i): GridCell => (hits[i] || plan!.completions.includes(k) ? "done" : k < created ? "none" : k < today ? "missed" : "todo"));
  });
  return { weeks: starts.map((start, i) => ({ start, now: i === weeks - 1 })), rows: items.map((x, i) => ({ ...x, cells: columns.map((c) => c[i]) })) };
}

/** The planned session missed in each of the last two weeks and not done this week either. */
export function missedLately(data: Pick<PeakData, "weeklyPlan" | "sessions">, now: Date): { row: PlanGrid["rows"][number]; grid: PlanGrid } | null {
  const grid = planGrid(data, now);
  const row = grid?.rows.find(({ cells }) => cells[cells.length - 1] !== "done" && cells.slice(-3, -1).every((c) => c === "missed"));
  return grid && row ? { row, grid } : null;
}

/** The week with one session moved to `day`, at position `at` among that day's other sessions. */
export function moveItem(days: WeeklyPlanItem[][], id: string, day: number, at = Infinity): WeeklyPlanItem[][] {
  const item = days.flat().find((x) => x.id === id);
  if (!item) return days;
  return days.map((d, i) => {
    const rest = d.filter((x) => x.id !== id);
    return i === day ? [...rest.slice(0, at), item, ...rest.slice(at)] : rest;
  });
}

/** For each day, the muscle it shares most with the next day (Sunday runs into Monday), when two
 *  sessions on them share much of their work. Null = nothing to point out. 0.4 sits in the gap
 *  between routines that overlap (0.45 and up) and ones that don't (under 0.3). */
export function backToBack(days: { label: string; share: number }[][][]): (string | null)[] {
  return days.map((today, i) => {
    for (const a of today) for (const b of days[(i + 1) % 7]) {
      const shared = a.map((m) => ({ label: m.label, share: Math.min(m.share, b.find((x) => x.label === m.label)?.share ?? 0) }));
      if (shared.reduce((n, m) => n + m.share, 0) >= 0.4) return shared.reduce((x, y) => (y.share > x.share ? y : x)).label;
    }
    return null;
  });
}
