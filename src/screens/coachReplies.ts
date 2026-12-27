// Peak — what the coach says by itself: words and components, from the rules in engine/ and your own numbers. It opens the
// chat, moves sessions, and answers when Wolu (coachModel.ts) is off or can't be reached. A question it doesn't recognise
// gets told so, never a made-up answer.
import { goalName, testName, toNext, weeksText } from "../components/game";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { LEAF_BY_ID, isLeafEnabled } from "../data/capabilityTree";
import { targetsOf, totals } from "../engine/food";
import { nextGrade, planItemText, toNextRank } from "../engine/game";
import { goalLadder, shortDate } from "../engine/goalLadder";
import { findLimiter, testedLeaves } from "../engine/limiter";
import { computeHeadline } from "../engine/rollup";
import { leadOf, trainWeek } from "../engine/today";
import { missedLately, planGrid, planIsEmpty, type PlanGrid } from "../engine/weeklyPlan";
import { localDayKey } from "../utils/date";
import type { Attached } from "../components/Composer";
import type { Seen } from "../data/photo";
import type { LeafScore, MealId, PeakData, WeeklyPlanItem } from "../types";

/** A component in a message, drawn by coachParts.tsx. It says which thing to show and never carries a number: those are
 *  read from the log when it's drawn, so whatever writes the message can't get one wrong. Food to add is the one exception:
 *  it isn't in the log yet, so it's an estimate until you add it. */
export type Show =
  | { show: "day"; day: string }        // that day's sessions, each with its Start or its tick; this week only
  | { show: "food"; day: string }       // a day's eating against its targets
  | { show: "goals"; ids: string[] }    // one is drawn as its line to the target, several get a bar each
  | { show: "tests"; ids: string[] }    // where each stands, and a way to take it; one alone gets its history
  | { show: "weeks"; item?: string }    // the plan over five weeks, or one session of it
  | { show: "add"; seen: Seen[]; meal: MealId; day?: string; ids?: string[]; old?: true }; // food from a photo or your words, to look over and add; `ids` are the entries once you have, `old` one that was corrected since, `day` the one it was eaten on
/** A quick reply. Without anything to `do` it is simply said. */
export type Choice = { label: string; do?: { start: WeeklyPlanItem } | { move: string; to: number } | { sources: true } | { week: true } };
/** What's said, in order: a string is a bubble of text. `files` are what you sent with it. */
export type Message = {
  me?: boolean; say: (string | Show)[]; files?: Attached[]; choices?: Choice[];
  at?: number;      // when you sent it, epoch ms
  busy?: number;    // still being written, and by which question
  stuck?: boolean;  // it had no answer of its own, so Wolu is offered
};

export const LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const MOVE = "Try another day";

/** "9 points to B, 4 to 9 weeks". */
export function whenNext(ls: LeafScore): string {
  const score = Math.round((ls.peakScore ?? 0) * 100), p = toNextRank(ls);
  if (!nextGrade(score) || p.state !== "ok") return toNext(score);
  const [low, high] = [Math.max(1, Math.round(p.etaWeeks.low)), Math.max(1, Math.round(p.etaWeeks.high))];
  return `${toNext(score)}, ${low > 104 ? "over two years" : weeksText([low, high])}`;
}

/** High-value tests with a protocol that haven't been taken. */
export const untested = (data: PeakData) =>
  Object.keys(BENCHMARK_BY_LEAF).filter((id) => LEAF_BY_ID[id] && !LEAF_BY_ID[id].deferred && isLeafEnabled(id) && data.leafScores[id]?.percentileRaw == null);

// ── Answers: null when there's nothing to go on ──────────────────────────────
type Answer = (data: PeakData, now: Date) => Message | null;

const today: Answer = (data, now) => {
  const week = trainWeek(data, now), { planned, extra } = week.days[week.todayIndex];
  if (!week.hasPlan) return null;
  return { say: [`${week.done} of ${week.of} sessions done this week.${planned.length + extra.length ? "" : " Nothing is planned today."}`, { show: "day", day: localDayKey(now) }] };
};

const food: Answer = (data, now) => {
  if (data.foodPlan.track === "none") return null;
  const day = localDayKey(now), lead = leadOf(data), eaten = totals(data.foodLog.filter((e) => e.day === day))[lead], target = targetsOf(data, now)?.[lead];
  const left = target ? Math.round(target - eaten) : 0;
  return { say: [left > 0 ? `${left.toLocaleString("en-US")} ${lead === "kcal" ? "calories" : "g of protein"} to go today.` : "Here's today so far.", { show: "food", day }] };
};

const goal: Answer = (data, now) => {
  const goals = data.goals.filter((g) => g.state !== "achieved");
  if (!goals.length) return null;
  const [lead, ...others] = goals.map((g) => g.id);
  const due = goals.flatMap((g) => { const { window } = goalLadder(g, data, now); return window ? [{ g, at: +window.low + +window.high }] : []; }).sort((a, b) => a.at - b.at);
  return { say: [
    due.length > 1 ? `${goalName(due[0].g, data.unitSystem)} should come first.` : "Here's where you are.",
    { show: "goals", ids: [lead] }, ...(others.length ? [{ show: "goals" as const, ids: others.slice(0, 3) }] : []),
  ] };
};

const limit: Answer = (data, now) => {
  const l = findLimiter(data, now);
  switch (l.kind) {
    case "none": return null;
    case "adherence": return { say: [`Missed sessions. You did ${Math.round(l.rate * 100)}% of what you planned lately.`, { show: "weeks" }, l.rate < 0.5 ? "Plan fewer days, and keep them." : "Keep every planned day this week."] };
    case "coverage": {
      const left = Math.max(1, l.needed - l.tested);
      // The Peak Score also needs two different areas (engine MIN_HEADLINE_DIMENSIONS).
      const area = computeHeadline(data.leafScores, data.eligibility).headline.testedDimensions === 1 ? ", in a different area" : "";
      return { say: [`I need ${left === 1 ? "one more test" : `${left} more tests`}${area} before I can tell.`, { show: "tests", ids: untested(data).slice(0, 3) }] };
    }
    case "weakest": return { say: [`${testName(l.leafId)} is your lowest score.`, { show: "tests", ids: [l.leafId] }, "Train it for three or four weeks, then test again."] };
  }
};

const gain: Answer = (data) => {
  const ids = testedLeaves(data).slice(0, 3).map((x) => x.leafId);
  return ids.length < 2 ? null : { say: ["Your lowest scores have the most room.", { show: "tests", ids }] };
};

const test: Answer = (data) => {
  const ids = untested(data).slice(0, 3);
  return ids.length ? { say: ["You haven't done these yet. One result is enough for a rank.", { show: "tests", ids }] } : null;
};

const plan: Answer = (data, now) => {
  const past = planGrid(data, now)?.rows.flatMap((r) => r.cells).filter((c) => c === "done" || c === "missed");
  if (!past) return null;
  const done = past.filter((c) => c === "done").length;
  return { say: [!past.length ? "Too early to say." : done === past.length ? `Yes, all ${done} sessions.` : `${done / past.length >= 0.75 ? "Mostly." : "Not lately."} You did ${done} of the last ${past.length} sessions.`, { show: "weeks" }] };
};

const scores: Answer = (data) => testedLeaves(data).length ? {
  say: ["Your lifts are ranked against people who train, of your sex, height and age. Everything else is placed among everyone of your sex, height and age."],
  choices: [{ label: "See the sources", do: { sources: true } }],
} : null;

/** The days with the least on them, the rest of this week first. */
const move: Answer = (data, now) => {
  if (planIsEmpty(data.weeklyPlan)) return null;
  const row = missedLately(data, now)?.row;
  const edit: Choice = { label: "Edit your week", do: { week: true } };
  if (!row) return { say: ["You can move any session in your week."], choices: [edit] };
  const at = (now.getDay() + 6) % 7;
  const free = data.weeklyPlan!.days.map((d, i) => ({ i, load: d.length, soon: i >= at })).filter((d) => d.i !== row.day)
    .sort((a, b) => a.load - b.load || Number(b.soon) - Number(a.soon) || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i);
  return { say: [`These days have the most room for ${planItemText(row.item, data.routines).title.toLowerCase()}.`], choices: [...free.map(({ i, load }) => ({ label: LONG[i] + (load ? "" : ", a rest day"), do: { move: row.item.id, to: i } })), edit] };
};

/** The first whose words are in the question answers it, so the narrower ones come first. `ask` is how it's offered. */
const TOPICS: { ask?: string; words: RegExp; answer: Answer }[] = [
  { words: /^(hi|hey|hello)\b/, answer: () => ({ say: ["Hi. What do you want to know?"] }) },
  { words: /another day|different day|\bmove\b|resched/, answer: move },
  { ask: "What's holding me back?", words: /holding|limit|weak|stuck|plateau/, answer: limit },
  { ask: "How's my food today?", words: /food|\beat(en|ing)?\b|\bate\b|calor|kcal|protein|carbs?\b|macro|nutrition/, answer: food },
  { ask: "What's on today?", words: /\bon today|work ?out|session|\btrain(ing)?\b.*\b(today|now|next)/, answer: today },
  { ask: "How are my goals going?", words: /goal/, answer: goal },
  { ask: "Am I keeping to the plan?", words: /\bplan\b|consisten|on track|missed/, answer: plan },
  { ask: "Where can I gain the most?", words: /gain|improve|lowest|raise|better|stronger|faster/, answer: gain },
  { ask: "What should I test next?", words: /\btests?\b/, answer: test },
  { ask: "How are my scores made?", words: /scores?\b|\branks?\b|ranked|sources?\b/, answer: scores },
];

/** Questions it can answer right now that haven't been asked. */
export const offers = (data: PeakData, now: Date, asked: string[]): Choice[] =>
  TOPICS.flatMap(({ ask, answer }) => (ask && !asked.includes(ask) && answer(data, now) ? [{ label: ask }] : [])).slice(0, 4);

/** " Not since Nov 27.", or nothing when it hasn't been done in the weeks looked at. */
const notSince = (grid: PlanGrid, row: PlanGrid["rows"][number], now: Date): string => {
  const i = row.cells.lastIndexOf("done");
  if (i < 0) return "";
  const d = new Date(grid.weeks[i].start);
  d.setDate(d.getDate() + row.day);
  return ` Not since ${shortDate(d, now)}.`;
};

/** Food to add that you then corrected in words gives way, so it can't go in twice. A new photo is another meal. */
export const giveWay = (chat: Message[]): Message[] => chat.map((m) => ({ ...m, say: m.say.map((x) => (typeof x !== "string" && x.show === "add" ? { ...x, old: true as const } : x)) }));

/** What it says first: the session you keep missing, or what's holding you back. */
export function opening(data: PeakData, now: Date): Message {
  const missed = missedLately(data, now), more = offers(data, now, []);
  if (missed) {
    const { row, grid } = missed, { title } = planItemText(row.item, data.routines), name = title.toLowerCase();
    return {
      say: [`You've missed your last two ${/s$/.test(name) ? name : `${name}s`}.${notSince(grid, row, now)}`, { show: "weeks", item: row.item.id }, `Is ${LONG[row.day]} the wrong day for it?`],
      choices: [{ label: MOVE }, ...(row.day === (now.getDay() + 6) % 7 ? [{ label: row.item.type === "Gym" ? "Start it now" : "Log it now", do: { start: row.item } }] : []), ...more],
    };
  }
  if (findLimiter(data, now).kind === "none") return { say: ["I don't know you yet. Log a workout or take a test first."], choices: more };
  return { say: ["What do you want to know?"], choices: more };
}

/** The day you sent a message. */
export const dayOf = (m: Message): string => localDayKey(m.at ? new Date(m.at) : undefined);
/** A chat as it's stored: without the answer being written, and with what's attached only by name, since a few photos would fill the storage. */
export const asKept = (chat: Message[]): Message[] => chat.filter((m) => !m.busy).map((m) => (m.files ? { ...m, files: m.files.map(({ name, size }) => ({ name, size })) } : m));

const about = (q: string) => TOPICS.find((t) => t.ask === q) ?? TOPICS.find((t) => t.words.test(q.toLowerCase()));
/** The questions already asked today in a chat, as they're offered. */
export const askedIn = (chat: Message[]): string[] => chat.filter((m) => m.me && dayOf(m) === localDayKey()).map((m) => about(String(m.say[0] ?? ""))?.ask ?? "");

export const NO_FILES = "I can't read pictures or files without Wolu.";
/** Its answer to what was typed or tapped. `first` is said before it: why it isn't Wolu's answer, or what it can't read. */
export function reply(text: string, data: PeakData, now: Date, chat: Message[], first?: string): Message {
  const topic = about(text), answer = topic?.answer(data, now), before = first ? [first] : [];
  const back = answer ? { ...answer, say: [...before, ...answer.say] } : { say: first && !topic ? before : [...before, topic ? "There's nothing in your log for that yet." : "I can't answer that by myself."] };
  return { ...back, stuck: !topic || undefined, choices: [...(back.choices ?? []), ...(topic?.answer === move && answer ? [] : offers(data, now, [...askedIn(chat), topic?.ask ?? ""]))].slice(0, 5) };
}

/** Typing a quick reply is the same as tapping it: "saturday" picks "Saturday, a rest day". */
export const choiceFor = (text: string, last: Message | undefined): Choice | undefined => {
  const said = text.trim().toLowerCase();
  return said.length < 3 ? undefined : last?.choices?.find((c) => c.label.toLowerCase() === said || (c.do && "move" in c.do && c.label.toLowerCase().startsWith(said)));
};

/** After a session moved: where it is now, and the way back. */
export function moved(title: string, id: string, from: number, to: number): Message {
  return { say: [`Done. ${title} is on ${LONG[to]}s now.`], choices: [{ label: "Undo", do: { move: id, to: from } }] };
}
