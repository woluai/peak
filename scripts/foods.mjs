// Builds src/data/foods.txt, the foods Peak knows without a network, from two USDA FoodData Central downloads (public domain, CC0):
// the survey foods (FNDDS 2021-2023), which are foods as people eat them with no gaps in any nutrient, and a hand-picked list of raw
// and dry staples from SR Legacy (2018), for people who weigh before cooking.
// Get both as CSV from https://fdc.nal.usda.gov/download-datasets and unzip them.
// usage: node scripts/foods.mjs <survey folder> <sr legacy folder>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [survey, legacy] = process.argv.slice(2);
if (!legacy) throw new Error("usage: node scripts/foods.mjs <survey folder> <sr legacy folder>");

/** Every field is quoted in these files, and no value holds a line break. */
const rows = (dir, file) => {
  const [head, ...lines] = readFileSync(join(dir, file), "utf8").trim().split(/\r?\n/).map((l) => [...l.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map((m) => m[1].replaceAll('""', '"')));
  return lines.map((l) => Object.fromEntries(head.map((h, i) => [h, l[i] ?? ""])));
};

// Keep in step with NUTRIENTS in src/data/foods.ts: [survey file's number, SR Legacy's id].
const NUTRIENTS = [
  [208, 1008], [203, 1003], [205, 1005], [204, 1004], [291, 1079], [606, 1258], [307, 1093],
  [320, 1106], [401, 1162], [328, 1114], [323, 1109], [430, 1185], [404, 1165], [405, 1166], [406, 1167], [415, 1175], [435, 1190], [418, 1178], [421, 1180],
  [301, 1087], [303, 1089], [304, 1090], [305, 1091], [306, 1092], [309, 1095], [312, 1098], [317, 1103],
];
const nutrientsOf = (dir, at) => {
  const col = new Map(NUTRIENTS.map((n, i) => [String(n[at]), i])), out = new Map();
  for (const r of rows(dir, "food_nutrient.csv")) {
    const i = col.get(r.nutrient_id);
    if (i == null || r.amount === "") continue;
    if (!out.has(r.fdc_id)) out.set(r.fdc_id, NUTRIENTS.map(() => ""));
    out.get(r.fdc_id)[i] = String(Number(Number(r.amount).toPrecision(3)));
  }
  return out;
};

const out = [];
const add = (id, name, portions, values) => {
  if (values.slice(0, 4).some((v) => v === "")) throw new Error(`${name} has no calories or macros`);
  if (/[\t|~]/.test(name + portions.map((p) => p[0]).join(""))) throw new Error(`${name} holds a separator`);
  out.push([id, name, portions.map(([label, g]) => `${label}~${g}`).join("|"), values.join(",")].join("\t"));
};

// ── Foods as eaten ───────────────────────────────────────────────────────────
const RENAMED = {
  2710742: "Protein powder, whey", 2710743: "Protein powder, soy", 2710745: "Protein powder", 2710731: "Protein powder, whey (EAS)", 2710734: "Protein powder (Isopure)", 2710735: "Protein powder (Muscle Milk)",
};
const nameOf = (f) => RENAMED[f.fdc_id] ?? f.description.replace(/^Soybean curd\b/, "Tofu").replace(/, NFS\b/g, "").replace(/, from raw$/, "").replace("skin / coating", "skin and coating").replace(/\bready-to-eat\b/, "ready to eat").replace(", excluding honey roasted", "").replace(/  +/g, " ");
const portionsOf = new Map();
for (const p of rows(survey, "food_portion.csv")) (portionsOf.get(p.fdc_id) ?? portionsOf.set(p.fdc_id, []).get(p.fdc_id)).push(p);
const surveyed = nutrientsOf(survey, 0), seen = new Set();
for (const f of rows(survey, "food.csv")) {
  const group = Number(f.food_category_id);
  // Baby food, formula and human milk; the survey's own building blocks; and "not specified as to…" beside the ones that say.
  if ((group > 9000 && group < 9700) || / as ingredient|for use (with|on)|\bNS as to\b|^Oats, raw$/.test(f.description)) continue;
  const name = nameOf(f);
  if (seen.has(name)) continue;
  seen.add(name);
  const all = (portionsOf.get(f.fdc_id) ?? []).sort((a, b) => a.seq_num - b.seq_num).map((p) => [p.portion_description.trim(), Number(p.gram_weight)]).filter(([, g]) => g > 0);
  const usual = all.find(([label]) => label === "Quantity not specified")?.[1];
  const named = all.filter(([label], i) => !/^(Quantity not|Guideline)/.test(label) && !/\bNFS\b|yields$/.test(label) && all.findIndex(([x]) => x === label) === i);
  // What people usually have comes first. When it's a named portion, or a few of one, that name says it better.
  const one = named.find(([, g]) => g === usual);
  add(f.fdc_id, name, [...(one ? [one] : usual ? [["1 serving", usual]] : []), ...named.filter((p) => p !== one)].slice(0, 9), surveyed.get(f.fdc_id));
}

// ── Raw and dry ──────────────────────────────────────────────────────────────
const RAW = {
  171077: "Chicken breast, raw, no skin", 171474: "Chicken breast, raw, with skin", 173627: "Chicken thigh, raw, no skin", 172385: "Chicken thigh, raw, with skin", 173614: "Chicken drumstick, raw, no skin", 172373: "Chicken drumstick, raw, with skin", 172390: "Chicken wing, raw, with skin", 171116: "Ground chicken, raw",
  171098: "Turkey breast, raw, no skin", 172850: "Ground turkey, 93% lean, raw", 174493: "Ground turkey, 85% lean, raw", 172847: "Ground turkey, 99% lean, raw",
  173111: "Ground beef, 97% lean, raw", 171790: "Ground beef, 95% lean, raw", 173110: "Ground beef, 93% lean, raw", 174030: "Ground beef, 90% lean, raw", 171796: "Ground beef, 85% lean, raw", 174036: "Ground beef, 80% lean, raw", 168652: "Ground beef, 70% lean, raw",
  174776: "Flank steak, raw", 172143: "Ribeye steak, raw, trimmed", 174002: "Strip steak, raw, trimmed", 173053: "Sirloin steak, raw, trimmed", 171767: "Beef tenderloin, raw, trimmed", 171757: "Top round steak, raw, trimmed", 170804: "Chuck eye steak, raw, trimmed", 172158: "Skirt steak, raw", 168607: "Beef brisket, raw, trimmed", 174770: "Tri-tip, raw, trimmed",
  168249: "Pork tenderloin, raw", 168263: "Pork chop, raw, trimmed", 167843: "Pork shoulder, raw", 167812: "Pork belly, raw", 167902: "Ground pork, raw", 169190: "Ground pork, 96% lean, raw", 168277: "Bacon, raw",
  174370: "Ground lamb, raw", 174313: "Leg of lamb, raw, trimmed", 175290: "Ground veal, raw", 172602: "Ground venison, raw", 173851: "Bison, raw",
  175167: "Salmon, farmed, raw", 173686: "Salmon, wild, raw", 171955: "Cod, raw", 175176: "Tilapia, raw", 175159: "Tuna steak, raw", 171964: "Haddock, raw", 174200: "Halibut, raw", 173717: "Trout, raw", 175142: "Sea bass, raw", 175119: "Mackerel, raw", 173698: "Snapper, raw", 173703: "Swordfish, raw", 175179: "Shrimp, raw", 174220: "Scallops, raw",
  168877: "Rice, white, dry", 169703: "Rice, brown, dry", 169742: "Rice noodles, dry", 169736: "Pasta, dry", 169738: "Pasta, whole wheat, dry", 169731: "Egg noodles, dry", 168874: "Quinoa, dry", 169699: "Couscous, dry", 170688: "Bulgur, dry", 170284: "Barley, dry", 170685: "Buckwheat, dry", 168906: "Soba noodles, dry",
  173904: "Oats, dry", 168894: "Flour, white", 168893: "Flour, whole wheat",
  172420: "Lentils, dry", 174284: "Lentils, red, dry", 173756: "Chickpeas, dry", 173734: "Black beans, dry", 175193: "Kidney beans, dry", 175199: "Pinto beans, dry", 173745: "Navy beans, dry", 172428: "Split peas, dry",
  172183: "Egg white, raw", 172184: "Egg yolk, raw", 170026: "Potato, raw", 168482: "Sweet potato, raw",
};
/** "1 fillet", "0.5 cup": a pinch of the household measures, after the 100 g that suits something on a scale. */
const measures = new Map();
for (const p of rows(legacy, "food_portion.csv")) {
  const label = `${Number(p.amount)} ${p.modifier}`;
  if (RAW[p.fdc_id] && Number(p.amount) === 1 && p.modifier.length < 24 && !/serving|\blb\b|\boz\b|unit/.test(label)) (measures.get(p.fdc_id) ?? measures.set(p.fdc_id, []).get(p.fdc_id)).push([label, Number(p.gram_weight)]);
}
const listed = nutrientsOf(legacy, 1), known = new Set(rows(legacy, "food.csv").map((f) => f.fdc_id));
for (const [id, name] of Object.entries(RAW)) {
  if (!known.has(id)) throw new Error(`${name} isn't in the SR Legacy file`);
  if (seen.has(name)) throw new Error(`${name} is there twice`);
  add(id, name, [["100 g", 100], ...(measures.get(id) ?? []).slice(0, 3)], listed.get(id));
}

// What a plain word means: "egg" is an egg before it's an egg burrito. These come first in a search.
const STAPLES = `Egg, whole, raw;Egg, whole, boiled or poached;Egg, whole, fried with oil;Egg, white, cooked, no added fat;Egg omelet or scrambled egg, no added fat;Egg omelet or scrambled egg, made with butter
Chicken breast, raw, no skin;Chicken breast, baked, broiled, or roasted, skin not eaten;Chicken breast, grilled without sauce, skin not eaten;Chicken thigh, baked, broiled, or roasted, skin not eaten;Chicken thigh, raw, no skin;Ground chicken, raw;Ground turkey, 93% lean, raw;Turkey, ground;Turkey, light meat, skin not eaten
Ground beef, 90% lean, raw;Ground beef, 80% lean, raw;Beef, steak;Sirloin steak, raw, trimmed;Pork chop, raw, trimmed;Pork tenderloin, raw;Ham;Sausage;Bacon, raw
Fish, salmon;Fish, tuna;Fish, cod;Fish, tilapia;Salmon, farmed, raw;Shrimp;Tofu
Rice, white, cooked, no added fat;Rice, brown, cooked, no added fat;Rice, white, dry;Pasta, cooked;Pasta, dry;Pasta, whole grain, cooked;Oatmeal, regular or quick, made with water, no added fat;Oatmeal, regular or quick, made with milk, no added fat;Oats, dry;Bread, white;Bread, whole wheat;Bread, sour dough;Bagel;Tortilla, flour;Tortilla, corn;Cereal, granola;Quinoa, dry
Potato, baked;Potato, boiled;Potato, mashed;Potato, french fries;Potato, raw;Sweet potato
Milk, whole;Milk, reduced fat (2%);Milk, low fat (1%);Milk, fat free (skim);Almond milk, unsweetened;Oat milk;Soy milk, unsweetened;Yogurt, Greek, nonfat milk, plain;Yogurt, Greek, whole milk, plain;Yogurt, whole milk, plain;Cheese, Cheddar;Cheese, Mozzarella;Cheese, cottage;Cheese, cottage, low fat;Cheese, Parmesan, hard;Butter;Protein powder, whey;Protein powder
Olive oil;Vegetable oil;Peanut butter;Almond butter;Almonds;Cashews;Peanuts;Walnuts;Mixed nuts;Honey;Sugar;Jam;Ketchup;Mayonnaise, regular;Mustard;Salsa;Hummus, plain;Avocado, raw
Banana, raw;Apple, raw;Orange, raw;Grapes, raw;Strawberries, raw;Blueberries, raw;Raspberries, raw;Pineapple, raw;Mango, raw;Pear, raw;Peach, raw;Watermelon, raw;Kiwi fruit, raw
Broccoli, raw;Broccoli, fresh, cooked, no added fat;Spinach, raw;Carrots, raw;Tomatoes, raw;Lettuce, raw;Cucumber, raw;Onions, raw;Mushrooms, raw;Peppers, raw;Corn, raw;Cauliflower, raw;Kale, raw;Asparagus, raw;Black beans;Chickpeas;Lentils;Beans
Coffee, brewed;Coffee, Latte;Coffee, Cappuccino;Coffee, espresso;Tea, hot, leaf, black;Tea, hot, leaf, green;Orange juice, 100%;Soft drink, cola;Water;Beer;Wine, red;Wine, white
Pizza, cheese, from restaurant or fast food, medium crust;Pizza with pepperoni, from restaurant or fast food, medium crust;Hamburger;Cheeseburger;Ice cream;Potato chips;Popcorn;Chocolate candy;Dark chocolate candy`.split(/[;\n]/);
const plain = new Set(STAPLES), lost = STAPLES.filter((n) => !out.some((l) => l.split("\t")[1] === n));
if (lost.length) throw new Error(`Not in the list: ${lost.join("; ")}`);
for (const [i, l] of out.entries()) if (plain.has(l.split("\t")[1])) out[i] = `${l}\t1`;

const text = out.join("\n") + "\n";
writeFileSync("src/data/foods.txt", text);
console.log(`${out.length} foods, ${(text.length / 1e6).toFixed(2)} MB`);
