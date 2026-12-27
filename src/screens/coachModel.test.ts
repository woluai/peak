// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { expect, test } from "bun:test";
import { logText, readAnswer, toModel } from "./coachModel";
import { recomputeAll } from "../engine";
import { eat, macrosIn } from "../engine/food";
import { localDayKey } from "../utils/date";
import { NEW_USER, SAMPLE } from "../views/sample";
import { giveWay, toCorrect, type Message, type Show } from "./coachReplies";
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
  expect(sent[2].content).toBe('Looks filling.\n\n{"meal":"lunch","foods":[{"name":"Grandma\'s stew","g":200,"kcal":240,"protein":16,"carbs":20,"fat":10,"fiber":3}]}');
});

// A bottle of 355 mL whose label says 170/30/8/3.5/5, when a shake of 163/33/2.2/2.7 was logged before under much the same name.
const SHAKE = { id: "own_shake", name: "Meal replacement shake, strawberry", per100: { kcal: 16300 / 355, protein: 3300 / 355, carbs: 220 / 355, fat: 270 / 355 }, portions: [["1 serving", 355] as [string, number]] };
const LABEL = { name: SHAKE.name, g: 355, kcal: 170, protein: 30, carbs: 8, fat: 3.5, fiber: 5 }, TOLD = { ...LABEL, stated: true, serving: "1 bottle (355 mL)", servings: 1, sodium: 230 };
const OLD = { ...LABEL, kcal: 163, protein: 33, carbs: 2.2, fat: 2.7, fiber: undefined };
type Card = Extract<Show, { show: "add" }>;
const cardIn = (m: Pick<Message, "say">) => m.say.find((x): x is Card => typeof x !== "string" && x.show === "add")!;
const answer = (food: object, words = "Here it is.", before?: Card["seen"]) => readAnswer(`${words}\n${JSON.stringify({ foods: [food] })}`, DATA, NOW, [SHAKE], before);
const LABELLED = { kcal: 170, protein: 30, carbs: 8, fat: 3.5 };
/** What the card shows, and what its Add puts in the log. */
const holds = ({ seen: [{ food, amount }] }: Card, want: Record<string, number>) => { for (const has of [macrosIn(food.per100, amount.g), eat(food, amount, DAY, "snacks")]) for (const [k, v] of Object.entries(want)) expect(has[k as "kcal"]).toBeCloseTo(v, 6); };

test("a label's numbers are on the card and in the log, not those of a food like it", () => {
  const card = cardIn(answer(TOLD)), { food, amount } = card.seen[0];
  holds(card, LABELLED);
  expect(food.id).not.toBe(SHAKE.id);
  expect((food.per100.fiber! * amount.g) / 100).toBeCloseTo(5, 6);
  expect((food.per100.sodium! * amount.g) / 100).toBeCloseTo(230, 6);
  expect(amount).toEqual({ g: 355, portion: [1, "1 bottle (355 mL)"] });
  // Without a label the earlier shake still stands in, as before.
  expect(cardIn(answer(LABEL)).seen[0].food).toBe(SHAKE);
});

test("a correction changes the card, whether or not it says where the numbers are from", async () => {
  const first = answer(OLD), chat: Message[] = [{ me: true, say: ["A strawberry shake"] }, first, { me: true, say: ["The label says 170 cal, 30 protein, 8 carbs, 3.5 fat"] }];
  expect(cardIn(first).seen[0].food).toBe(SHAKE);
  for (const said of [TOLD, LABEL]) {
    const next = answer(said, "Corrected.", toCorrect(chat));
    holds(cardIn(next), LABELLED);
    // The old one gives way, and what's asked next starts from the label's numbers.
    const then = [...giveWay(chat), next, { me: true, say: ["It was two bottles"] }];
    expect(toCorrect(then)).toEqual(cardIn(next).seen);
    const sent = JSON.parse(String((await toModel(then, DATA, NOW)).at(-2)!.content).split("\n\n")[1]).foods[0];
    expect(sent).toMatchObject({ ...LABELLED, name: SHAKE.name, stated: true });
    const twice = Object.fromEntries(Object.entries(sent).map(([k, v]) => [k, typeof v === "number" ? v * 2 : v]));
    for (const again of [twice, { ...twice, stated: undefined, serving: undefined }]) holds(cardIn(answer(again, "Two.", toCorrect(then))), { kcal: 340, protein: 60, carbs: 16, fat: 7 });
  }
});

test("the words never give the food other numbers than its card", () => {
  const said = (words: string) => answer(TOLD, words).say.filter((x) => typeof x === "string");
  expect(said("Corrected from the label: 163 kcal, 33 g protein. Look it over.")).toEqual(["Corrected from the label: Look it over."]);
  expect(said("It has 33 g of protein.")).toEqual([]);
  for (const fine of ["170 kcal, 30 g protein, 8 g carbs, 3.5 g fat, 5 g fiber per 355 mL.", "That leaves 60 g protein for today.", "Got it, all 355 mL."]) expect(said(fine)).toEqual([fine]);
});

test("why there's no answer is said plainly", () => {
  expect(whyNot({ status: 429, message: "Usage limit exceeded. Window cost: $10.0100 / $10.00" })).toMatch(/plan/);
  expect(whyNot({ status: 0, message: "" })).toMatch(/connection/);
  expect(whyNot({})).toBe("Wolu couldn't answer. Try again.");
});
