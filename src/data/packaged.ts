// Peak — packaged foods, from Open Food Facts (openfoodfacts.org, ODbL: it has to be credited wherever it's shown).
// Only what's typed is sent, and only when asked for. Anyone can add to it, so nothing in it is trusted as it stands.

import type { Food, Macros, NutrientId, Nutrients } from "../types";

const FIELDS = "code,product_name,brands,nutriments,serving_size,serving_quantity";
/** Theirs → ours, and how many of ours are in one of theirs: they count everything in grams. */
const KEYS: [string, NutrientId, number][] = [["fiber", "fiber", 1], ["saturated-fat", "satFat", 1], ["sodium", "sodium", 1000]];

const num = (v: unknown): number | null => { const n = typeof v === "string" ? parseFloat(v) : v; return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null; };

/** Whether 100 g can hold this: pure fat is 900 kcal, and nothing holds more than it weighs. */
export const possible = (m: Macros): boolean => m.kcal <= 902 && m.protein + m.carbs + m.fat <= 105;

/** One of their products as a food, or null when it doesn't say enough or can't be right. */
export function fromPackaged(raw: unknown): Food | null {
  const p = (raw ?? {}) as Record<string, unknown>, n = (p.nutriments ?? {}) as Record<string, unknown>;
  const per = (key: string) => num(n[`${key}_100g`]);
  const name = typeof p.product_name === "string" ? p.product_name.trim().slice(0, 120) : "";
  const [protein, carbs, fat, kj] = [per("proteins"), per("carbohydrates"), per("fat"), per("energy-kj")];
  const kcal = per("energy-kcal") ?? (kj == null ? null : kj / 4.184);
  if (!name || !p.code || kcal == null || protein == null || carbs == null || fat == null) return null;
  const per100: Nutrients = { kcal, protein, carbs, fat };
  if (!possible(per100)) return null;
  for (const [theirs, ours, times] of KEYS) { const v = per(theirs); if (v != null && v <= 100) per100[ours] = v * times; }
  const g = num(p.serving_quantity), size = typeof p.serving_size === "string" ? p.serving_size.trim() : "";
  const brand = (Array.isArray(p.brands) ? String(p.brands[0] ?? "") : String(p.brands ?? "").split(",")[0]).replace(/^[a-z]{2}:/, "").trim();
  return {
    id: `off.${p.code}`, name, ...(brand ? { brand: brand[0].toUpperCase() + brand.slice(1) } : {}), per100,
    portions: g && g < 3000 ? [[/[a-z]{3}/i.test(size) && size.length < 24 && /^1 /.test(size) ? size : "1 serving", g]] : [],
  };
}

const ask = async (url: string): Promise<Record<string, unknown>> => {
  const r = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (r.status === 404) return {};
  if (!r.ok) throw new Error(`Open Food Facts answered ${r.status}`);
  return r.json();
};
export const isBarcode = (q: string): boolean => /^\d{8,14}$/.test(q.replace(/\s/g, ""));
/** Looks up a barcode, or searches by name. Throws when it can't be reached. */
export async function findPackaged(q: string): Promise<Food[]> {
  const found = isBarcode(q)
    ? [(await ask(`https://world.openfoodfacts.org/api/v2/product/${q.replace(/\s/g, "")}?fields=${FIELDS}`)).product]
    : ((await ask(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q.trim())}&page_size=30&fields=${FIELDS}`)).hits as unknown[] | undefined) ?? [];
  const seen = new Set<string>();
  return found.map(fromPackaged).filter((f): f is Food => !!f && !seen.has(f.id) && !!seen.add(f.id));
}
