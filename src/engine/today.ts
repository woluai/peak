// Peak — the Today tab in numbers: each day's sessions, how much of the week is done, and how much of a day was eaten.

import { mondayKey } from "./feed";
import { addDays, targetsOf, totals } from "./food";
import { computeWeekStatus, matchItems, type WeekDayStatus } from "./weeklyPlan";
import { localDayKey } from "../utils/date";
import type { PeakData, Session, WeeklyPlanItem } from "../types";

export type Planned = { item: WeeklyPlanItem; session: Session | null; done: boolean };
/** What a day asked for beside what was logged on it, plus anything extra. */
export type Day = WeekDayStatus & { planned: Planned[]; extra: Session[] };

/** This week, Monday first. `done` of `of` planned sessions; without a plan `of` is 0 and `done` is whatever was logged. */
export function trainWeek(data: PeakData, now: Date): { days: Day[]; todayIndex: number; hasPlan: boolean; done: number; of: number } {
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, now);
  const days = week.days.map((d): Day => {
    const logged = data.sessions.filter((x) => x.localDay === d.dateKey).reverse(); // oldest first
    const hits = matchItems(d.items, logged);
    const ticked = !!data.weeklyPlan?.completions.includes(d.dateKey);
    return {
      ...d,
      planned: d.items.map((item, i) => ({ item, session: hits[i], done: !!hits[i] || ticked })),
      extra: logged.filter((x) => !hits.includes(x)),
    };
  });
  const planned = days.flatMap((d) => d.planned);
  return {
    days, todayIndex: week.todayIndex, hasPlan: week.hasPlan, of: planned.length,
    done: week.hasPlan ? planned.filter((x) => x.done).length : days.reduce((n, d) => n + d.extra.length, 0),
  };
}

/** What counts for someone's food: calories, or protein when that's all they track. */
export const leadOf = (data: PeakData): "kcal" | "protein" => (data.foodPlan.track === "protein" ? "protein" : "kcal");

/** The seven days around one, Monday first, each as a share of the target. Without a target any food fills it. */
export function foodWeek(data: PeakData, day: string, now: Date): { day: string; eaten: number; share: number }[] {
  const lead = leadOf(data), monday = mondayKey(day);
  const target = data.foodPlan.track === "none" ? undefined : targetsOf(data, now)?.[lead];
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(monday, i);
    const eaten = totals(data.foodLog.filter((e) => e.day === key))[lead];
    return { day: key, eaten, share: target ? Math.min(1, eaten / target) : eaten > 0 ? 1 : 0 };
  });
}

/** The two numbers behind the Today tab: the week's sessions, and today's food. */
export function todayNumbers(data: PeakData, now: Date) {
  const { done, of, hasPlan } = trainWeek(data, now), today = localDayKey(now);
  const food = foodWeek(data, today, now).find((d) => d.day === today)!;
  return { done, of, hasPlan, eaten: food.eaten, share: food.share };
}
