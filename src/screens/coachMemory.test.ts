// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { expect, test } from "bun:test";
import { COMPACT_AT, estimate, fit } from "./coachMemory";
import { MODEL, toModel, type ModelMessage } from "./coachModel";
import { asKept, askedIn, type Message } from "./coachReplies";
import { emptyPeakData } from "../defaults";
import { readBackup, reconcile } from "../data/migration";
import { recomputeAll } from "../engine";
import { SAMPLE } from "../views/sample";
import type { CoachMemory, CoachModel, PeakData } from "../types";

const NOW = new Date(), DATA = recomputeAll(SAMPLE, NOW.toISOString());
const LONG_ONE = "I did my squats and they felt fine. ".repeat(100); // 1,750 tokens as Peak counts them
/** `n` questions with their answers, numbered, and one more to ask. */
const chatOf = (n: number, words = LONG_ONE): Message[] => [...Array.from({ length: n }, (_, i): Message[] => [{ me: true, say: [`Q${i}. ${words}`] }, { say: [`A${i}. ${words}`] }]).flat(), { me: true, say: ["And the newest?"] }];
const text = (ms: ModelMessage[]) => JSON.stringify(ms);

/** Asks the question at the end of `chat`, with a model that answers notes with `notes`. */
async function send(chat: Message[], { data = DATA, memory = null, model = MODEL, fallback = false, notes = async () => "- Notes", at }: { data?: PeakData; memory?: CoachMemory | null; model?: CoachModel; fallback?: boolean; notes?: (ms: ModelMessage[]) => Promise<string>; at?: number } = {}) {
  const asked: ModelMessage[][] = [], kept: CoachMemory[] = [];
  const { messages, learn } = await fit({ chat, data: { ...data, coachMemory: memory }, now: NOW, model, fallback, at, keep: (m) => kept.push(m), ask: (ms) => { asked.push(ms); return notes(ms); } });
  return { messages, learn, asked, kept, memory: () => kept[kept.length - 1] };
}

test("the chat is kept with the log, and a log from before that still loads", () => {
  const { coachChat, coachMemory, ...old } = DATA;
  expect([coachChat, coachMemory]).toEqual([[], null]);
  expect(reconcile(JSON.parse(JSON.stringify(old)))).toMatchObject({ coachChat: [], coachMemory: null, foodLog: DATA.foodLog, sessions: { length: DATA.sessions.length } });
  expect(emptyPeakData()).toMatchObject({ version: 3, coachChat: [], coachMemory: null });

  const add = { show: "add" as const, seen: [], meal: "lunch" as const, day: "2026-12-20", ids: ["ate_1"] };
  const chat: Message[] = [{ me: true, say: ["Lunch"], at: 5, files: [{ name: "a.png", size: 9, url: "blob:x", file: new File(["x"], "a.png") }] }, { say: ["Nice.", add] }, { me: true, say: ["More"] }, { say: ["Hal"], busy: 3 }];
  const whole = JSON.stringify({ ...DATA, coachChat: asKept(chat), coachMemory: { text: "- x", upto: 1 } }), back = reconcile(JSON.parse(whole));
  // What's added stays added, a picture goes by its name, and half an answer isn't kept but its question is.
  expect(back.coachChat).toEqual([{ me: true, say: ["Lunch"], at: 5, files: [{ name: "a.png", size: 9 }] }, { say: ["Nice.", add] }, { me: true, say: ["More"] }]);
  expect(back.coachMemory).toEqual({ text: "- x", upto: 1 });
  expect(whole).not.toContain("blob:");
  expect(readBackup(whole)?.coachChat).toHaveLength(3);
});

test("the whole chat goes along, days and all, and an old picture only by name", async () => {
  const at = +new Date(2026, 0, 5, 12), png = (name: string) => [{ name, size: 1, file: new File(["x"], name) }];
  const chat: Message[] = [{ me: true, say: ["My knee hurts"], at, files: png("old.txt") }, { say: ["Rest it."] }, ...chatOf(30, "ok"), { me: true, say: ["This?"], at: +NOW, files: png("new.txt") }];
  const [system, first, ...rest] = await toModel(chat, DATA, NOW);
  expect(first.content).toMatch(/^\(Monday 2026-01-05\)\n\(They sent "old\.txt".*\nMy knee hurts$/);
  expect(rest).toHaveLength(62); // the last two questions, one without an answer, go as one
  expect(text(rest.slice(-1))).toMatch(/newest\?.*Attached file \\"new\.txt.*This\?/);
  expect(system.content).not.toContain("Earlier in this chat");
  expect(askedIn([{ me: true, say: ["What's on today?"], at }, { me: true, say: ["How's my food today?"], at: Date.now() }])).toEqual(["How's my food today?"]);
});

test("nothing is cut short of 150,000 tokens, and at that the older part becomes notes", async () => {
  expect(COMPACT_AT).toBe(150_000);
  const each = estimate(await toModel(chatOf(11), DATA, NOW)) - estimate(await toModel(chatOf(10), DATA, NOW)), base = estimate(await toModel(chatOf(0), DATA, NOW));
  const n = Math.floor((149_900 - base) / each), under = await send(chatOf(n));
  expect(estimate(under.messages)).toBeLessThan(150_000);
  expect(estimate(under.messages)).toBeGreaterThan(145_000);
  expect([under.asked.length, under.kept.length, under.messages.length]).toEqual([0, 0, 2 * n + 2]);

  const chat = chatOf(n + 1), before = JSON.stringify(chat), over = await send(chat, { notes: async () => "- Bad left knee since 2026-11-02" });
  const { upto } = over.memory();
  expect(over.asked).toHaveLength(1);
  expect(over.messages[0].content).toContain("- Bad left knee since 2026-11-02");
  expect(chat[upto].me).toBe(true);
  expect(over.messages).toHaveLength(chat.length - upto + 1);
  expect(over.messages[1].content).toBe(chat[upto].say[0]); // word for word from there
  // What the notes were made from is exactly what no longer goes along.
  expect(text(over.asked[0])).toContain("Q0.");
  expect(text(over.asked[0])).toContain(String(chat[upto - 1].say[0]).slice(0, 5));
  expect(text(over.asked[0])).not.toContain(String(chat[upto].say[0]).slice(0, 5));
  expect(estimate(over.messages)).toBeLessThan(50_000);
  expect(JSON.stringify(chat)).toBe(before); // what's on screen
});

test("Wolu's own count decides when there is one", async () => {
  const chat = chatOf(3), { messages, learn, memory } = await send(chat);
  learn({ tokens: 149_000 });
  const used = memory().used!;
  expect(used).toEqual({ tokens: 149_000, est: estimate(messages) });
  const next: Message[] = [...chat, { say: ["A."] }, { me: true, say: ["Short"] }];
  expect((await send(next, { memory: memory() })).asked).toHaveLength(0);
  const over = await send(next, { memory: { ...memory(), used: { ...used, tokens: 149_990 } }, at: 150_000 });
  expect(over.asked).toHaveLength(0); // it all fits in the part that stays word for word
  const many = chatOf(40), est = estimate(await toModel(many, DATA, NOW));
  expect((await send(many, { memory: { text: "", upto: 0, used: { tokens: 150_000, est } } })).asked).toHaveLength(1);
  // A picture's tokens are a guess, so a count with one in it isn't built on.
  const pic: ModelMessage = { role: "user", content: [{ type: "image_url", image_url: { url: "data:" } }] };
  expect(estimate([pic])).toBeGreaterThan(2000);
});

test("the next notes are made from the last ones and what came after", async () => {
  const chat = chatOf(60), first = await send(chat, { at: 40_000, notes: async () => "- Likes oats" }), one = first.memory();
  const later = [...chat, { say: ["ok"] }, ...chatOf(40).map((m) => ({ ...m, say: [`later ${m.say[0]}`] }))];
  const second = await send(later, { at: 40_000, memory: one, notes: async () => "- Likes oats\n- Left knee" }), two = second.memory();
  expect(two.upto).toBeGreaterThan(one.upto);
  expect(two.used).toBeUndefined(); // counted with what's gone
  const asked = second.asked[0][1].content as string;
  expect(asked).toStartWith("# Notes so far\n- Likes oats\n");
  expect(asked).not.toContain(` ${String(chat[one.upto - 1].say[0]).slice(0, 5)}`);
  expect(asked).toContain(` ${String(chat[one.upto].say[0]).slice(0, 5)}`);
  expect(second.messages[0].content).toContain("- Left knee");
  // Until it's full again nothing more is asked.
  expect((await send([...later, { say: ["ok"] }, { me: true, say: ["Next"] }], { at: 40_000, memory: two })).asked).toHaveLength(0);
});

test("without notes the question still goes, and the next one tries again", async () => {
  const chat = chatOf(60), fails = async () => { throw { status: 500, message: "" }; };
  for (const notes of [fails, async () => "  "]) {
    const got = await send(chat, { at: 40_000, notes });
    expect(got.kept).toHaveLength(0);
    expect(got.messages).toHaveLength(chat.length + 1); // the model holds it, so it goes whole
    expect(got.messages.at(-1)!.content).toBe("And the newest?");
  }
  expect((await send(chat, { at: 40_000 })).asked).toHaveLength(1);

  // A small model can't hold it: the newest part goes, with the notes there are, and nothing is put down as covered.
  const small: CoachModel = { id: "a/small", name: "Small", maker: "a", most: 8000, ctx: 64_000 }, had = { text: "- Likes oats", upto: 2 };
  const got = await send(chat, { model: small, memory: had, notes: fails });
  expect(estimate(got.messages)).toBeLessThan(small.ctx! - small.most);
  expect(got.messages[0].content).toMatch(/- Likes oats\n- \(Some messages/);
  got.learn({ tokens: 9000 });
  expect(got.memory()).toMatchObject(had);
});

test("a model that holds less gets notes sooner, in parts it can read", async () => {
  const small: CoachModel = { id: "a/small", name: "Small", maker: "a", most: 8000, ctx: 64_000 }, chat = chatOf(60);
  const got = await send(chat, { model: small });
  expect(got.asked.length).toBeGreaterThan(1);
  for (const ms of [...got.asked, got.messages]) expect(estimate(ms)).toBeLessThan(small.ctx! - small.most);
  // Nothing between the parts goes missing.
  const all = text(got.asked.flat());
  for (let i = 0; i < got.memory().upto; i++) expect(all).toContain(` ${String(chat[i].say[0]).split(" ")[0]} `);
  // Their own Qwen4, when it goes first, sets the size; a model that was picked is asked alone.
  const memory = { text: "", upto: 0, room: 64_000 }, short = chatOf(30);
  expect((await send(short, { memory, fallback: true })).asked.length).toBeGreaterThan(0);
  expect((await send(short, { memory })).asked).toHaveLength(0);
});
