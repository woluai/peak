// Peak — what's in food. The built-in list is USDA FoodData Central (public domain): 5,000 foods as people eat them, and a few raw and
// dry staples. scripts/foods.mjs builds foods.txt from it. It loads when it's first needed and nothing about you is sent anywhere.

import type { Food, NutrientId, Nutrients } from "../types";

/** In the order foods.txt holds them. */
export const NUTRIENTS: [id: NutrientId, name: string, unit: "kcal" | "g" | "mg" | "µg"][] = [
  ["kcal", "Calories", "kcal"], ["protein", "Protein", "g"], ["carbs", "Carbs", "g"], ["fat", "Fat", "g"],
  ["fiber", "Fiber", "g"], ["satFat", "Saturated fat", "g"], ["sodium", "Sodium", "mg"],
  ["vitA", "Vitamin A", "µg"], ["vitC", "Vitamin C", "mg"], ["vitD", "Vitamin D", "µg"], ["vitE", "Vitamin E", "mg"], ["vitK", "Vitamin K", "µg"],
  ["b1", "Thiamin (B1)", "mg"], ["b2", "Riboflavin (B2)", "mg"], ["b3", "Niacin (B3)", "mg"], ["b6", "Vitamin B6", "mg"], ["folate", "Folate (B9)", "µg"], ["b12", "Vitamin B12", "µg"], ["choline", "Choline", "mg"],
  ["calcium", "Calcium", "mg"], ["iron", "Iron", "mg"], ["magnesium", "Magnesium", "mg"], ["phosphorus", "Phosphorus", "mg"], ["potassium", "Potassium", "mg"], ["zinc", "Zinc", "mg"], ["copper", "Copper", "mg"], ["selenium", "Selenium", "µg"],
];

/** A line is id, name, portions, nutrients per 100 g (a blank one isn't known) and a 1 for a staple. */
export const parseFoods = (text: string): Food[] =>
  text.trimEnd().split("\n").map((line) => {
    const [id, name, portions, values, plain] = line.split("\t");
    const per100: Partial<Record<NutrientId, number>> = {};
    values.split(",").forEach((v, i) => { if (v !== "") per100[NUTRIENTS[i][0]] = Number(v); });
    return { id, name, per100: per100 as Nutrients, portions: portions.split("|").filter(Boolean).map((p): [string, number] => { const [label, g] = p.split("~"); return [label, Number(g)]; }), ...(plain ? { plain: true } : {}) };
  });

let list: Promise<Food[]> | undefined;
/** Every built-in food. A failed load can be tried again. */
export const loadFoods = (): Promise<Food[]> =>
  (list ??= import("./foods.txt?raw").then((m) => parseFoods(m.default)).catch((e) => { list = undefined; throw e; }));

/** The ones kept with your data, so yours to correct: made by you or from a photo, or a packaged one. */
export const isOwn = (f: Food): boolean => /^(own|off)[._]/.test(f.id);

// ── Search ───────────────────────────────────────────────────────────────────
const words = (s: string): string[] => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9%]+/g) ?? [];
const single = (w: string): string => (w.length > 3 ? w.replace(/([^s])s$/, "$1") : w); // "eggs" finds "egg"
/** Foods with every word typed. The ones you eat (`eaten`, higher for more often) come first, then staples, then the plainest name. */
export function searchFoods(foods: Food[], q: string, eaten: (f: Food) => number = () => 0, limit = 40): Food[] {
  const asked = words(q).map(single);
  if (!asked.length) return [];
  const hits: { f: Food; score: number }[] = [];
  for (const f of foods) {
    const has = words(`${f.name} ${f.brand ?? ""}`).map(single);
    const at = asked.map((a) => {
      const whole = has.indexOf(a);
      if (whole >= 0) return whole;
      const start = has.findIndex((w) => w.startsWith(a));
      return start < 0 && a.length > 4 ? has.findIndex((w) => w.includes(a)) : start; // "burger" is in "hamburger"
    });
    if (at.includes(-1)) continue;
    const fit = at.reduce((n, k, i) => n + (has[k] === asked[i] ? 12 : 0) + (k === i ? 8 : 0) - Math.min(k, 8), 0);
    hits.push({ f, score: eaten(f) * 100 + (f.plain ? 25 : 0) + fit - has.length * 1.2 });
  }
  return hits.sort((a, b) => b.score - a.score || a.f.name.length - b.f.name.length).slice(0, limit).map((x) => x.f);
}
