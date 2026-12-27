// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { expect, test } from "bun:test";
import { goesTo, groupsOf, modelRows } from "./coachModels";
import { toModel } from "./coachModel";
import { LISTING } from "../views/models";
import { SAMPLE } from "../views/sample";
import { whyNot } from "../wolu";

const NOW = Date.UTC(2026, 11, 26) / 1000, DAY = 86400;
const model = (id: string, more = {}) => ({ id, name: id, type: "text", owned_by: id.split("/")[0], created: NOW - DAY, ...more });
const ids = (models: object[], hosts: object[] = []) => modelRows({ models, hosts }, NOW).map((r) => r.id);

test("a computer's models come first, and only from one that shares them", () => {
  const rows = modelRows(LISTING, NOW);
  expect(rows[0]).toMatchObject({ id: "host/spark/inference/local:unsloth~sQwen4-35B-A3B-GGUF:Q8_0", own: true, group: "On Spark", maker: "qwen" });
  const host = (ready: boolean, can: string) => ({ deviceId: "d", capabilities: { adapters: [{ appId: "a", ready, capabilities: [can], models: { models: [{ id: "m" }] } }] } });
  expect(ids([], [host(true, "infer"), host(false, "infer"), host(true, "steer"), {}])).toEqual(["host/d/a/m"]);
});

test("models no chat can use, and the same one at another price, are left out", () => {
  expect(ids([model("auto"), model("a/x"), model("a/x-batch"), model("a/x-fast"), model("a/x-free"), model("a/y-fast"), model("a/pic", { type: "image" })])).toEqual(["a/x", "a/y-fast"]);
});

test("a retired model turns up only in a search", () => {
  const rows = modelRows({ models: [model("a/new"), model("a/old", { created: NOW - 300 * DAY })], hosts: [] }, NOW);
  expect(groupsOf(rows, "").flatMap((g) => g.rows.map((r) => r.id))).toEqual(["a/new"]);
  expect(groupsOf(rows, " OLD ").flatMap((g) => g.rows.map((r) => r.id))).toEqual(["a/old"]);
});

test("a model is asked only for what it can do", async () => {
  const [able, not] = modelRows({ models: [model("a/able", { image_inp: true, pdf_inp: true, max_tokens: 128000, reasoning_options: [{ type: "effort", values: ["low"] }] }), model("a/not", { max_tokens: 4000, reasoning_options: [{ type: "effort", values: ["high"] }] })], hosts: [] }, NOW);
  expect(able).toMatchObject({ low: true, images: true, pdfs: true, most: 8000 });
  expect(not.low ?? not.images ?? not.pdfs).toBeUndefined();
  expect(not.most).toBe(4000);
  const files = [{ name: "lunch.png", size: 1, url: "blob:x" }, { name: "Blood.PDF", size: 1, file: new File(["x"], "Blood.PDF") }];
  const sent = JSON.stringify((await toModel([{ me: true, say: ["ok?"], files }], SAMPLE, new Date(), not))[1]);
  expect(sent).not.toMatch(/image_url|file_data/);
  expect(sent.match(/can't open/g)).toHaveLength(2);
});

test("it says where a question goes", () => {
  expect(goesTo()).toContain("Anthropic");
  expect(goesTo(modelRows(LISTING, NOW)[0])).toBe("Qwen4 35B A3B on your own computer");
  expect(goesTo({ id: "openai/x", name: "GPT X", maker: "openai", most: 1 })).toBe("GPT X, from OpenAI");
  expect(whyNot({ status: 500, message: "The computer this model runs on is offline." })).toContain("Settings");
});
