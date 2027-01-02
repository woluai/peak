// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { test, expect } from "bun:test";
import { NO_FILES, choiceFor, giveWay, moved, opening, reply, type Message } from "./coachReplies";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { recomputeAll } from "../engine";
import { NEW_USER, SAMPLE } from "../views/sample";

const NOW = new Date(); // the sample is built around today
const DATA = recomputeAll(SAMPLE, NOW.toISOString());
const ask = (q: string, data = DATA) => reply(q, data, NOW, []);
const text = (m: Message) => m.say.filter((x) => typeof x === "string").join(" ");
const shown = (m: Message) => m.say.flatMap((x) => (typeof x === "string" ? [] : [x]));

test("every question it offers gets a real answer, without a hole in it", () => {
  for (const q of ["What's holding me back?", "What's on today?", "How's my food today?", "How are my goals going?", "Am I keeping to the plan?", "Where can I gain the most?", "What should I test next?", "How are my scores made?"]) {
    expect(text(ask(q))).not.toMatch(/can't answer|nothing in your log|undefined|NaN|null|\.\./);
  }
});

test("typed in your own words, it finds the same answer", () => {
  expect(ask("how much protein have I had")).toEqual(ask("How's my food today?"));
  expect(ask("how is my food, this was after the morning session")).toEqual(ask("How's my food today?"));
  expect(text(ask("what's my workout today"))).toBe(text(ask("What's on today?")));
  expect(text(ask("how do i get stronger"))).toBe(text(ask("Where can I gain the most?")));
});

test("what it doesn't know, it says", () => {
  expect(text(ask("does my knee need a doctor"))).toBe("I can't answer that by myself.");
  expect(text(ask("How are my goals going?", NEW_USER))).toBe("There's nothing in your log for that yet.");
  expect(text(opening(NEW_USER, NOW))).toMatch(/^I don't know you yet/);
});

test("it owns up to files it can't read, and still answers the words", () => {
  const sent = (q: string) => reply(q, DATA, NOW, [], NO_FILES);
  expect(sent("").say).toEqual([NO_FILES]);
  expect(sent("does this look right").say).toEqual([NO_FILES]);
  expect(sent("How's my food today?").say).toEqual([NO_FILES, ...ask("How's my food today?").say]);
  expect(reply("hi", DATA, NOW, [{ me: true, say: [], files: [{ name: "a.png", size: 1 }] }]).say).toEqual(["Hi. What do you want to know?"]);
});

test("a missed session can be moved by typing the day, and undone", () => {
  const friday = new Date(2026, 11, 18, 17), item = (id: string, title: string) => ({ id, type: "Cardio", title });
  const days = [[item("a", "Swim")], [item("b", "Swim")], [item("c", "Swim")], [item("d", "Swim")], [item("e", "Intervals")], [], [item("f", "Long run")]];
  const data = { ...NEW_USER, weeklyPlan: { days, completions: ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-13", "2026-11-27"], createdAt: "2026-11-01T12:00:00.000Z" } } as unknown as typeof SAMPLE;
  expect(text(opening(data, friday))).toBe("You've missed your last two intervals. Not since Nov 27. Is Friday the wrong day for it?");
  const offered = reply("Try another day", data, friday, []);
  const to = choiceFor("saturday", offered)!.do as { move: string; to: number };
  expect(to).toEqual({ move: "e", to: 5 });
  expect(choiceFor("sat on my bike", offered)).toBeUndefined();
  expect(moved("Intervals", to.move, 4, to.to).choices).toEqual([{ label: "Undo", do: { move: "e", to: 4 } }]);
});

test("a component names things that exist, and never carries a number", () => {
  const all = ["What's holding me back?", "What's on today?", "How's my food today?", "How are my goals going?", "Am I keeping to the plan?", "Where can I gain the most?", "What should I test next?"].map((q) => ask(q));
  const parts = all.flatMap(shown);
  expect(all.every((m) => shown(m).length > 0)).toBe(true);
  expect(new Set(parts.map((p) => p.show))).toEqual(new Set(["tests", "day", "food", "goals", "weeks"]));
  for (const p of parts) {
    expect(Object.values(p).flat().every((v) => typeof v === "string")).toBe(true);
    if (p.show === "goals") expect(p.ids.every((id) => DATA.goals.some((g) => g.id === id))).toBe(true);
    if (p.show === "tests") expect(p.ids.every((id) => id in LEAF_BY_ID)).toBe(true);
  }
});

test("a corrected estimate gives way, and nothing else does", () => {
  const add = { show: "add" as const, seen: [], meal: "lunch" as const }, chat: Message[] = [{ me: true, say: ["Lunch"] }, { say: ["Looks good.", add, { show: "weeks" }] }];
  const sets = { show: "lifts" as const, rows: [], day: "2026-12-18" };
  expect(giveWay([...chat, { say: [sets] }], "lifts")).toEqual([...chat, { say: [{ ...sets, old: true }] }]);
  expect(giveWay(chat)).toEqual([chat[0], { say: ["Looks good.", { ...add, old: true }, { show: "weeks" }] }]);
});
