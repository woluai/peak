// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { expect, test } from "bun:test";
import { logText, readAnswer, toModel } from "./coachModel";
import { recomputeAll } from "../engine";
import { localDayKey } from "../utils/date";
import { NEW_USER, SAMPLE } from "../views/sample";
import type { Show } from "./coachReplies";
import { whyNot } from "../wolu";

const NOW = new Date(), DAY = localDayKey(NOW); // the sample is built around today
const DATA = recomputeAll(SAMPLE, NOW.toISOString());
const read = (text: string, data = DATA) => readAnswer(text, data, NOW);
const item = DATA.weeklyPlan!.days.flat()[0], goal = DATA.goals[0].id;

test("the log holds what the coach is asked about, and not who they are", () => {
  const log = logText({ ...DATA, name: "Zebulon", sessions: DATA.sessions.map((s) => ({ ...s, notes: "secret note" })) }, NOW);
  for (const x of [DAY, goal, item.id, "Workouts of the last four weeks", "Daily food target", "Overall:", "Body weight"]) expect(log).toContain(x);
  expect(log).not.toMatch(/undefined|NaN|null|\[object|Zebulon|secret note/);
  expect(log.length).toBeLessThan(16_000);
  expect(logText(NEW_USER, NOW)).not.toMatch(/undefined|NaN|null/);
});

test("tags become components, and one for something that isn't there is dropped", () => {
  expect(read(`Protein is short.\n\n[food ${DAY}]\n\nEat **eggs**.`).say).toEqual(["Protein is short.", { show: "food", day: DAY }, "Eat eggs."]);
  expect(read(`[goals ${goal} nope]`).say).toEqual([{ show: "goals", ids: [goal] }]);
  expect(read("[goals nope]\n[tests made.up]\n[day 1999-01-01]\n[food 2999-01-01]").say).toEqual([]);
  expect(read("[tests strength.chest]", NEW_USER).say).toEqual([{ show: "tests", ids: ["strength.chest"] }]);
  expect(read("[weeks]").say).toEqual([{ show: "weeks" }]);
  expect(read("[weeks]", NEW_USER).say).toEqual([]);
  expect(read("Do this:\n- squat\n- bench").say).toEqual(["Do this:\n• squat\n• bench"]);
});

test("half a tag never shows while it's being written", () => {
  const whole = `Look.\n\n[food ${DAY}]\n\nMore.`;
  for (let i = 1; i <= whole.length; i++) expect(JSON.stringify(read(whole.slice(0, i)).say)).not.toMatch(/\[f|\[food|"\[/);
});

test("a move is offered, never made, and only for a real session on another day", () => {
  const from = DATA.weeklyPlan!.days.findIndex((d) => d.includes(item)), names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], to = (from + 1) % 7;
  const { say, choices } = read(`Try this.\n[move ${item.id} ${names[to]}]\n[move ${item.id} ${names[from]}]\n[move nope Monday]\n[move ${item.id}]`);
  expect(say).toEqual(["Try this."]);
  expect(choices!.map((c) => c.do)).toEqual([{ move: item.id, to }]);
});

test("a chat starts with a question, and what the coach opened with is told apart", async () => {
  const chat = [{ say: ["You missed two swims."] }, { me: true, say: ["Why?"] }, { say: ["Sundays.", { show: "food" as const, day: DAY }] }, { me: true, say: ["And now?"], files: [{ name: "plan.zip", size: 9 }] }];
  const [system, ...said] = await toModel(chat, DATA, NOW);
  expect(system.content).toContain("You missed two swims.");
  expect(said.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
  expect(said[1].content).toBe(`Sundays.\n\n[food ${DAY}]`);
  expect(JSON.stringify(said[2].content)).toMatch(/plan\.zip.*can't open.*And now\?/);
});

const STEW = { name: "Grandma's stew", g: 400, kcal: 480, protein: 32, carbs: 40, fat: 20, fiber: 6 };
const LUNCH = `Looks filling.\n\n\`\`\`json\n${JSON.stringify({ meal: "lunch", foods: [STEW] })}\n\`\`\``;

test("food to add becomes a card once it's whole, and its text never shows on the way", () => {
  for (let i = 1; i <= LUNCH.length; i++) expect(JSON.stringify(read(LUNCH.slice(0, i)).say)).not.toMatch(/foods|meal|json|`|\{\\/);
  const { say } = readAnswer(LUNCH, DATA, NOW, []);
  expect(say).toMatchObject(["Looks filling.", { show: "add", meal: "lunch", seen: [{ food: { name: "Grandma's stew" }, amount: { g: 400 } }] }]);
  expect(readAnswer(`${JSON.stringify({ foods: [STEW] })}\nMore?`, DATA, new Date(2026, 0, 5, 8), []).say).toMatchObject(["More?", { show: "add", meal: "breakfast" }]);
});

test("food that can't be read says so, and an answer without any is left alone", () => {
  for (const bad of ['{"foods":[]}', '{"foods":null}', '{"foods":[{"name":"Stew"', "{}"]) expect(readAnswer(`Hm.\n${bad}`, DATA, NOW, []).say).toEqual(["Hm.", expect.stringMatching(/amounts/)]);
  expect(readAnswer("Eat more.", DATA, NOW, []).say).toEqual(["Eat more."]);
});

test("a correction starts from the foods as they stand", async () => {
  const [, card] = readAnswer(LUNCH, DATA, NOW, []).say as [string, Extract<Show, { show: "add" }>];
  const now = { ...card, seen: [{ ...card.seen[0], amount: { g: 200 } }, { ...card.seen[0], food: { ...card.seen[0].food, name: "Bread" }, off: true }] };
  const sent = await toModel([{ me: true, say: ["Lunch"] }, { say: ["Looks filling.", now] }, { me: true, say: ["More stew"] }], DATA, NOW);
  expect(sent[2].content).toBe('Looks filling.\n\n{"meal":"lunch","foods":[{"name":"Grandma\'s stew","g":200,"kcal":240,"protein":16,"carbs":20,"fat":10}]}');
});

test("why there's no answer is said plainly", () => {
  expect(whyNot({ status: 429, message: "Usage limit exceeded. Window cost: $10.0100 / $10.00" })).toMatch(/plan/);
  expect(whyNot({ status: 0, message: "" })).toMatch(/connection/);
  expect(whyNot({})).toBe("Wolu couldn't answer. Try again.");
});

const SETS = `Good session.\n\n${JSON.stringify({ lifts: [{ exercise: "Bench Press (Dumbbell)", sets: [{ weight: 30, reps: 8 }, { weight: 30, reps: 7 }] }, { exercise: "Moon Press", sets: [{ weight: 5, reps: 5 }] }] })}`;

test("sets to add become a card on the equipment they named, and never show as text on the way", async () => {
  for (let i = 1; i <= SETS.length; i++) expect(JSON.stringify(read(SETS.slice(0, i)).say)).not.toMatch(/lifts|exercise|\{\\/);
  const { say } = readAnswer(SETS, DATA, NOW, []), card = say[1] as Extract<Show, { show: "lifts" }>;
  expect(say).toMatchObject(["Good session.", { show: "lifts", day: DAY, missing: ["Moon Press"], rows: [{ exerciseId: "dumbbell-bench-press", sets: [{ weightKg: 30, reps: 8 }, { weightKg: 30, reps: 7 }] }] }]);
  const sent = await toModel([{ me: true, say: ["30s for 8 and 7"] }, { say: ["Good.", card] }, { me: true, say: ["the last was 6"] }], DATA, NOW);
  expect(sent[2].content).toBe('Good.\n\n{"lifts":[{"exercise":"Bench Press (Dumbbell)","sets":[{"weight":30,"reps":8},{"weight":30,"reps":7}]}]}');
});

test("sets it can't place are said, not dropped", () => {
  const end = (lifts: unknown) => readAnswer(`Ok.\n${JSON.stringify({ lifts })}`, DATA, NOW, []).say;
  expect(end([{ exercise: "Moon Press", sets: [{ reps: 5 }] }])).toEqual(["Ok.", expect.stringMatching(/no exercise called Moon Press/)]);
  for (const bad of [[], null, [{ exercise: "Bench Press", sets: [{ weight: 60 }] }]]) expect(end(bad)).toEqual(["Ok.", expect.stringMatching(/the sets/)]);
});

test("the log names each exercise with its equipment", () => {
  expect(logText(DATA, NOW)).toMatch(/Bench Press \(Barbell\) [\d.]+\skg\s×/);
});
