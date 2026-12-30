// Runs under bun: `bun test`. Excluded from the production tsc build (tsconfig.json).

import { expect, test } from "bun:test";
import { eat } from "../engine/food";
import { parseFoods } from "./foods";
import { askAbout, readPhoto } from "./photo";

const FOODS = parseFoods(await Bun.file(new URL("./foods.txt", import.meta.url)).text());
const RICE = { name: "Rice, white, cooked", g: 200, kcal: 260, protein: 5.4, carbs: 56, fat: 0.6, fiber: 0.8 };
const STEW = { name: "Grandma's stew", g: 400, kcal: 480, protein: 32, carbs: 40, fat: 20, fiber: 6 };
const read = (foods: unknown[], wrap = (x: string) => x) => readPhoto(wrap(JSON.stringify({ foods })), FOODS);

test("a food the list has brings its own numbers, vitamins and all; any other keeps the model's", () => {
  const [rice, stew] = read([RICE, STEW])!;
  expect(FOODS).toContain(rice.food);
  expect(rice.food.name).toMatch(/rice/i);
  expect(rice.food.per100.iron).toBeGreaterThan(0);
  expect(stew.food).toMatchObject({ name: "Grandma's stew", per100: { kcal: 120, protein: 8, carbs: 10, fat: 5, fiber: 1.5 } });
  expect(stew.food.id).toStartWith("own_"); // kept with your foods, so it can be corrected
  expect(eat(stew.food, stew.amount, "2026-12-26", "dinner")).toMatchObject({ g: 400, kcal: 480, protein: 32 });
});

test("a name that matches isn't enough when the numbers are another food's", () => {
  const [fried] = read([{ ...RICE, kcal: 700, fat: 50 }])!;
  expect(FOODS).not.toContain(fried.food);
  expect(fried.food.per100.kcal).toBe(350);
});

test("a label's numbers stay as they are, for a photo too, and its product keeps its name", () => {
  const label = { name: "Rice, white, cooked", g: 200, kcal: 280, protein: 6, carbs: 60, fat: 1, fiber: 1, stated: true, serving: "1 pouch (100 g)", servings: 2, iron: 2, vitC: -1, sodium: 9e9 };
  const [{ food, amount, stated }] = read([label])!;
  expect(stated).toBe(true);
  expect(food).toMatchObject({ name: label.name, portions: [["1 pouch (100 g)", 100]] });
  expect(food.per100).toEqual({ kcal: 140, protein: 3, carbs: 30, fat: 0.5, fiber: 0.5, iron: 1 }); // nothing filled in from the list's rice
  expect(food.unweighed).toBeUndefined();
  expect(eat(food, amount, "2026-12-26", "dinner")).toMatchObject({ g: 200, portion: [2, "1 pouch (100 g)"], kcal: 280, protein: 6, carbs: 60, fat: 1 });
  // The same packet another day is the same food.
  expect(readPhoto(JSON.stringify({ foods: [label] }), [food])![0].food).toBe(food);
  expect(read([label, label])!.map((x) => x.amount)).toEqual([{ g: 400, portion: [4, "1 pouch (100 g)"] }]);
});

test("a drink measured in mL offers no grams, and one of your foods only stands in for the same product", () => {
  const drink = { name: "Core Power Elite, strawberry", g: 414, kcal: 230, protein: 42, carbs: 9, fat: 3.5, stated: true, serving: "1 bottle (414 mL)", servings: 1 };
  const [{ food }] = read([drink])!;
  expect(food.unweighed).toBe(true);
  const guess = (name: string) => readPhoto(JSON.stringify({ foods: [{ ...drink, name, stated: false }] }), [food])![0].food;
  expect(guess("Core Power, strawberry")).not.toBe(food);
  expect(guess("Core Power Elite strawberry")).toBe(food);
});

test("what can't be right is left out, and the same food twice is one row", () => {
  expect(read([{ ...STEW, g: 0 }, { ...STEW, g: 5000 }, { ...STEW, kcal: 9000 }, { ...STEW, protein: 500 }, { ...STEW, fat: undefined }, { ...STEW, name: " " }, null, 3])).toEqual([]);
  expect(read([RICE, RICE])!.map((x) => x.amount.g)).toEqual([400]);
  expect(read([{ ...STEW, kcal: null }])![0].food.per100.kcal).toBe(117); // from the macros
});

test("words around the answer don't matter, and no answer isn't an empty plate", () => {
  expect(read([STEW], (x) => `Here you go:\n\`\`\`json\n${x}\n\`\`\``)).toHaveLength(1);
  expect(read([])).toEqual([]);
  expect(readPhoto("I can't see images.", FOODS)).toBeNull();
  expect(readPhoto('{"foods":[{"name":"Stew"', FOODS)).toBeNull();
  expect(readPhoto("null", FOODS)).toBeNull();
  expect(readPhoto('{"foods":null}', FOODS)).toBeNull();
});

test("only the photo is sent", () => {
  const sent = askAbout("data:image/jpeg;base64,AA");
  expect(sent.map((m) => m.role)).toEqual(["system", "user"]);
  expect(JSON.stringify(sent[1])).toContain("data:image/jpeg;base64,AA");
});
