# Peak — Food: where the numbers come from

Built 2026-12-26. The code is `src/engine/food.ts`, `src/data/foods.ts`, `src/data/packaged.ts` and `src/data/photo.ts`.

## What's in food

| | Holds | Licence |
|---|---|---|
| **Built in** (`src/data/foods.txt`) | 5,049 foods: the 2021–2023 survey foods (FNDDS) as people eat them, with cups, slices and pieces, and about 80 raw and dry staples. 27 numbers each | [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide/), public domain (CC0). Asks to be named |
| **Packaged** | Looked up by name or barcode, only when asked for. Sends what was typed and nothing else | [Open Food Facts](https://world.openfoodfacts.org), ODbL: credited in the list and behind the ⓘ |
| **Your own** | What the packet says. No vitamins | |
| **From a photo** | A model names each food and guesses its grams. A food the built-in list has uses the list's numbers; any other keeps the model's and becomes one of your own. What a label or you say is always kept | |

Anyone can add to Open Food Facts, so a product missing calories or a macro, over 902 kcal in 100 g, or holding more than
105 g in 100 g, is left out.

**From a photo.** The photo goes through Wolu to the same model as the coach's, shrunk to 1,280 px, without where it was taken and
without anything from your log. It counts as the list's food when every word of the name is in it and calories, protein, carbs and
fat in 100 g are within 25% (or 20 kcal and 5 g, if that's more). Our margins, not from a study. The amount is the weak part: a
photo doesn't show depth, oil or what's underneath. So nothing is logged until you've looked it over, and each amount can be changed.
Answers that can't be right are left out by the same rule as packaged foods.

**A label, or numbers you give, come first.** The model marks a food whose numbers were read or told (`stated`), and those are never
swapped for the list's or an earlier food's. It becomes one of your own, under its own name, with what the label gives and nothing
filled in from a food like it. A bottle in mL is counted in bottles, not turned into grams. One of your own foods only stands in for
an unlabelled one when their names have the same words.

**In the coach's chat.** A photo sent there, or a meal described in words, comes back as a card to check and add to today. A photo
of something else, or a question about food you aren't eating, gets an ordinary answer. The coach
writes the same JSON after its sentence (`Food to add` in `coachModel.ts`), and it's read by the same code. "It was two slices" gets
a new card, and the old one gives way so nothing goes in twice. A number that differs from the old card's by more
than rounding is kept, marked or not. A sentence that gives the food other calories or macros than its card is left out. Here the
photo goes with the chat and the log, as any question does.

To rebuild the list, download the FNDDS and SR Legacy CSV files from
[FoodData Central](https://fdc.nal.usda.gov/download-datasets/), unpack each, and run `node scripts/foods.mjs <survey folder>
<sr legacy folder>`. The staples that come first in a search are hand-picked there.

**What was in a food is kept with the entry**, so correcting a food later never rewrites a past day. Vitamins are looked up
again each time, so they do follow the food.

## What to aim for

Adults of 19 and up, because that's who the formulas are for. Younger people can log, without targets. None of it is for
pregnancy, breastfeeding or a medical diet, and the ⓘ says so.

| Number | Rule | Source |
|---|---|---|
| **What you burn, to begin with** | The estimated energy requirement for sex, age, height, weight and one of four activity levels. Without a sex, the middle of the two | [National Academies 2023, on Health Canada's site](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html) |
| **What you burn, from your log** | What you ate, less what your weight did × 7,700 kcal a kg, over the four weeks to this Monday | [Hall 2008](https://www.nature.com/articles/0803720) for the 7,700 (3,500 kcal a pound). It runs high for lean people |
| **A weight or body fat goal** | The middle of the healthy pace: 0.75% of your weight a week down, 0.375% up | [`STANDARDS.md`](STANDARDS.md) |
| **The least it asks for when losing** | 1,500 kcal for men, 1,200 for women, or what you burn if that's less | 2013 AHA/ACC/TOS guideline: 1,500–1,800 and 1,200–1,500 |
| **Protein** | 1.6 g a kg, up to 35% of calories | [Morton 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/); the National Academies' 10–35% |
| **Fat, carbs** | 30% of calories, and the rest | The National Academies' 20–35% and 45–65% |

**Mixing the formula with your log.** Each is weighted by how far off it tends to be, so a thin log barely moves the target
and a full one leads. The three spreads are estimates of ours, not from a study: 300 kcal for the formula, 0.7 kg for one weigh-in,
400 kcal for one day's eating (`OFF`). It takes seven logged days and two weigh-ins to start. A day under half the estimate counts as
part logged and is left out. The target only moves on Mondays. Weighing in most days makes it much surer than once a week.

What people log runs low, but it corrects itself here: the target is in the same logged calories.

## Vitamins and minerals

100% is the recommended amount for your age and sex (RDA), or the adequate intake where there isn't one (fibre, vitamin K,
choline, potassium): [Health Canada's tables](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables.html).
The RDA covers nearly everyone, so a little under it isn't a deficiency. Without a sex, the larger of the two.

Stay under: 2,300 mg of sodium (the National Academies' level above which more raises risk), and 10% of calories from
saturated fat ([Dietary Guidelines for Americans](https://medlineplus.gov/ency/patientinstructions/000838.htm)).

There's no 0 to 100 score for a day's vitamins: nothing we found to base one on.
