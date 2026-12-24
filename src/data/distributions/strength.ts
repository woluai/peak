// Peak — how much people who train can lift, by sex, height and age. The ranks and the
// standards pages both read this file. docs/STANDARDS.md has the sources and the working.
//
//   level   the middle of people who train, at one usual height: lab tests pooled by Nuzzo et al. 2024
//           (CC BY 4.0) beside the 393 people of Isenmann et al. 2026
//   height  how a lift grows with it: CrossFit athletes' own bests (CC BY 4.0) and a 2017 survey of lifters (CC0)
//   age     how a lift moves with it: OpenPowerlifting, each lifter's best raw, drug-tested result since 2015
//           (public domain)
//   others  studies that tested a lift, set against one of those three by the same people, or by
//           people of the same sex, age, size and training (STUDIES)
//
// Body weight is left out: it's yours to change, so it's a goal (engine/goalLadder.ts), and a rank mustn't
// move with it. A weight here is the one that gets logged: one dumbbell of a pair, or everything a
// pull-up lifts, body weight included.

import type { Cohort, CohortDist, ExerciseDef, LeafId, MuscleGroup, Sex } from "../../types";
import { BLEND_K } from "../../constants";
import { firstPartyWeight, interp, invNormCdf, makeDistId, sexKey, zAtScore } from "./_shared";

type MF = readonly [men: number, women: number];
export type Main = "bench" | "squat" | "deadlift";

const pick = (v: MF, sex: Sex): number => v[sexKey(sex) === "female" ? 1 : 0];

// ── The three lifts everything hangs from ────────────────────────────────────
/** The people in the lab tests are about this tall. */
const TYPICAL_CM: MF = [178, 165];
const AGES = [14.5, 16.5, 18.5, 21, 24, 27.5, 32.5, 37.5, 42.5, 47.5, 52.5, 57.5, 62.5, 67.5, 72.5, 78];
/** `kg` is the middle of people who train at TYPICAL_CM and 25 to 34. A lift goes with height to the power
 *  `height`, so 10 cm is worth about 3% on the bench and deadlift and under 2% on the squat. `age` is each
 *  age's middle result as a share of 25 to 34, among that many `lifters`. */
export const MAINS: Record<Main, { kg: MF; height: number; lifters: number; age: number[] }> = {
  bench: { kg: [104, 53], height: 0.6, lifters: 333_873, age: [0.623, 0.782, 0.87, 0.947, 0.975, 1, 1.012, 1.011, 1.011, 0.973, 0.936, 0.883, 0.813, 0.739, 0.688, 0.584] },
  squat: { kg: [139, 82], height: 0.3, lifters: 280_034, age: [0.646, 0.811, 0.905, 0.968, 0.992, 1, 0.992, 0.968, 0.938, 0.889, 0.835, 0.79, 0.713, 0.636, 0.568, 0.477] },
  deadlift: { kg: [160, 102], height: 0.6, lifters: 301_112, age: [0.679, 0.831, 0.913, 0.975, 1, 1, 0.993, 0.98, 0.946, 0.913, 0.879, 0.839, 0.785, 0.732, 0.655, 0.596] },
};
/** Everyone in those competition results, once each: raw, drug-tested, since 2015. */
export const LIFTERS = 347_543;

/** How far people of one sex, height and age who train spread around their middle: one standard deviation, in logs. */
const SPREAD = 0.25;

/** Men's bench by years of lifting, as a share of the typical number (658 men, Nuzzo et al. 2024). */
export const BENCH_BY_YEARS: [years: string, share: number][] = [
  ["Under 6 months", 0.59], ["6 months to 2 years", 0.82], ["3 or 4 years", 0.9], ["5 or 6 years", 1.03], ["7 years or more", 1.15],
];

// ── Who measured what ────────────────────────────────────────────────────────
/** `women` is how many of the people were women; the two studies that don't say (Saeterbakken 2017, Wong 2013) count none. */
export type Study = { by: string; people: number; women: number; url: string };
const pmc = (id: number) => `https://pmc.ncbi.nlm.nih.gov/articles/PMC${id}`;
const pubmed = (id: number) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
export const STUDIES = {
  an2026: { by: "An 2026", people: 13, women: 0, url: pmc(13541996) },
  andersen2014: { by: "Andersen 2014", people: 15, women: 0, url: pubmed(24662157) },
  ari2025: { by: "Arı 2025", people: 27, women: 0, url: pmc(12560331) },
  baker2004: { by: "Baker 2004", people: 42, women: 0, url: pubmed(15320678) },
  camara2016: { by: "Camara 2016", people: 20, women: 0, url: pubmed(26840440) },
  campos2020: { by: "Campos 2020", people: 13, women: 0, url: pmc(7706677) },
  carbone2020: { by: "Carbone 2020", people: 17, women: 0, url: pmc(7725042) },
  chen2026: { by: "Chen 2026", people: 133, women: 64, url: pmc(13218461) },
  coope2026: { by: "Coope 2026", people: 56, women: 28, url: pmc(12845468) },
  cotterman2005: { by: "Cotterman 2005", people: 32, women: 16, url: pubmed(15705030) },
  garciaRamos2021: { by: "García-Ramos 2021", people: 24, women: 12, url: pubmed(31296136) },
  isenmann2026: { by: "Isenmann 2026", people: 393, women: 197, url: pmc(13338387) },
  johnson2009: { by: "Johnson 2009", people: 58, women: 23, url: pubmed(19387371) },
  jurik2025: { by: "Jurik 2025", people: 30, women: 18, url: pmc(12051315) },
  lake2017: { by: "Lake 2017", people: 11, women: 0, url: pubmed(29910442) },
  lockie2017: { by: "Lockie 2017", people: 20, women: 0, url: pmc(5765782) },
  lockie2018: { by: "Lockie 2018", people: 26, women: 6, url: pmc(6162370) },
  marquez2025: { by: "Márquez 2025", people: 14, women: 0, url: pmc(12641881) },
  naunton2026: { by: "Naunton 2026", people: 36, women: 18, url: pmc(13060652) },
  nietoHips2023: { by: "Nieto-Acevedo 2023 (deadlift and hip thrust)", people: 32, women: 16, url: pmc(10048953) },
  nietoRows2023: { by: "Nieto-Acevedo 2023 (rows)", people: 28, women: 14, url: pmc(10675667) },
  saeterbakken2011: { by: "Saeterbakken 2011", people: 12, women: 0, url: pubmed(21225489) },
  saeterbakken2013: { by: "Saeterbakken 2013", people: 15, women: 0, url: pubmed(23096062) },
  saeterbakken2017: { by: "Saeterbakken 2017", people: 12, women: 0, url: pmc(5504579) },
  sigvaldsen2023: { by: "Sigvaldsen 2023", people: 28, women: 6, url: pmc(10343053) },
  swinton2011: { by: "Swinton 2011", people: 19, women: 0, url: pubmed(21659894) },
  tillaar2012: { by: "van den Tillaar 2012", people: 11, women: 0, url: pubmed(22158100) },
  west2023: { by: "West 2023", people: 33, women: 9, url: pmc(10655824) },
  wong2013: { by: "Wong 2013", people: 29, women: 0, url: pmc(3761768) },
  zeitz2020: { by: "Zeitz 2020", people: 22, women: 9, url: pmc(7466681) },
} satisfies Record<string, Study>;
/** The pooled tests, for a link: its people are counted per lift, in `pooled`. */
export const NUZZO = { by: "Nuzzo 2024", url: pmc(10933212) };

export type Standard = {
  of: Main;
  share: MF;                                              // of a typical bench, squat or deadlift
  by?: (keyof typeof STUDIES)[];                          // who tested it
  pooled?: readonly [studies: number, people: number, women: number]; // more tests of it, from the ones Nuzzo pooled
  derived?: string;                                       // worked out from two others, rather than measured beside one
  like?: string;                                          // the exercise whose numbers it uses
  spread?: number;                                        // how much people differ on it, where that isn't SPREAD
  note?: string;                                          // what to know before trusting it
};

const MEASURED: Record<string, Standard> = {
  "barbell-bench-press": { of: "bench", share: [1, 1], by: ["isenmann2026"], pooled: [72, 1544, 169] },
  "incline-bench-press": { of: "bench", share: [0.88, 0.9], by: ["garciaRamos2021", "saeterbakken2017"] },
  "smith-bench-press": { of: "bench", share: [0.94, 0.94], by: ["cotterman2005", "saeterbakken2011", "tillaar2012"] },
  "dumbbell-bench-press": { of: "bench", share: [0.42, 0.42], by: ["saeterbakken2011", "tillaar2012"] },
  "incline-dumbbell-press": { of: "bench", share: [0.37, 0.37], by: ["garciaRamos2021", "saeterbakken2011", "saeterbakken2017", "tillaar2012"], derived: "the flat dumbbell press and the incline barbell press" },
  "machine-chest-press": { of: "bench", share: [0.96, 0.755], pooled: [7, 342, 166] },

  "barbell-overhead-press": { of: "bench", share: [0.6, 0.605], by: ["ari2025", "campos2020", "garciaRamos2021", "zeitz2020"] },
  "dumbbell-shoulder-press": { of: "bench", share: [0.28, 0.28], by: ["saeterbakken2013", "wong2013"] },
  "lateral-raise": { of: "bench", share: [0.16, 0.16], by: ["campos2020", "naunton2026"] },

  "close-grip-bench": { of: "bench", share: [0.935, 0.935], by: ["lockie2017", "lockie2018", "saeterbakken2017"] },
  skullcrusher: { of: "bench", share: [0.43, 0.335], by: ["jurik2025"] },
  "overhead-triceps-extension": { of: "bench", share: [0.32, 0.32], by: ["wong2013"] },
  "barbell-curl": { of: "bench", share: [0.48, 0.39], by: ["an2026", "ari2025", "wong2013"], pooled: [6, 193, 127] },
  "dumbbell-curl": { of: "bench", share: [0.23, 0.2], by: ["jurik2025"] },
  "hammer-curl": { of: "bench", share: [0.21, 0.177], by: ["wong2013"] },

  "lat-pulldown": { of: "bench", share: [0.85, 0.67], by: ["andersen2014", "ari2025"], pooled: [5, 153, 49] },
  // The groups land at .98, .98 and 1.19 of a typical bench in men, .95 and 1.29 in women: middles weighted by people.
  // Most of a pull-up is body weight, so people differ less on it: 13% inside a study (Baker, Johnson), against 16 to 18% on the bench.
  pullup: { of: "bench", share: [1.03, 1.12], spread: 0.19, by: ["baker2004", "coope2026", "johnson2009"], note: "The two studies with women are a third apart, so the women's numbers are rough." },
  "barbell-row": { of: "bench", share: [0.97, 1.09], by: ["nietoRows2023"] },
  "seal-row": { of: "bench", share: [0.97, 1], by: ["chen2026", "marquez2025", "nietoRows2023", "sigvaldsen2023"] },
  "dumbbell-row": { of: "bench", share: [0.6, 0.6], by: ["naunton2026"] },

  "barbell-back-squat": { of: "squat", share: [1, 1], by: ["isenmann2026"], pooled: [27, 548, 98] },
  "smith-squat": { of: "squat", share: [1.09, 1.09], by: ["cotterman2005"] },
  "barbell-deadlift": { of: "deadlift", share: [1, 1], by: ["isenmann2026"], pooled: [2, 54, 26], note: "The studies disagree, so the level also leans on 100,000 CrossFit athletes, who deadlift about a quarter more than they squat." },
  "trap-bar-deadlift": { of: "deadlift", share: [1.045, 1.045], by: ["camara2016", "lake2017", "swinton2011"] },
  "romanian-deadlift": { of: "deadlift", share: [0.8, 0.8], by: ["west2023"] },
  "hip-thrust": { of: "deadlift", share: [1.22, 1.29], by: ["carbone2020", "nietoHips2023"] },
};
const like = (id: string, ids: string[]) => Object.fromEntries(ids.map((x) => [x, { ...MEASURED[id], like: id }]));
const STANDARDS: Record<string, Standard> = {
  ...MEASURED,
  ...like("skullcrusher", ["ez-bar-skullcrusher"]),
  ...like("barbell-curl", ["ez-bar-curl"]),
  ...like("lat-pulldown", ["wide-grip-pulldown", "close-grip-pulldown", "neutral-grip-pulldown"]),
  ...like("pullup", ["chinup", "weighted-pullup", "assisted-pullup"]),
  ...like("barbell-row", ["pendlay-row"]),
  ...like("barbell-deadlift", ["sumo-deadlift"]), // competition deadlifts are pulled either way
};
export const RANKED_LIFTS = Object.keys(STANDARDS);
export const standardFor = (exerciseId: string): Standard | null => STANDARDS[exerciseId] ?? null;

/** How many studies, and people in them, stand behind a standard. */
export const evidenceFor = ({ by = [], pooled = [0, 0, 0] }: Standard): { studies: number; people: number; women: number } => ({
  studies: pooled[0] + by.length,
  people: pooled[1] + by.reduce((n, id) => n + STUDIES[id].people, 0),
  women: pooled[2] + by.reduce((n, id) => n + STUDIES[id].women, 0),
});

/** Why an exercise gets no rank: a lift needs two studies or twenty people, and the studies have to agree. */
export function whyNoStandard(ex: ExerciseDef): string {
  if (ex.custom) return "No rank: there's nothing to compare an exercise of your own with.";
  if (ex.id.includes("leg-press")) return "No rank: across 17 studies the typical leg press ranges sevenfold, so the weight says more about the machine than about you.";
  if (ex.equipment === "machine" || ex.equipment === "cable") return "No rank: this weight changes from one gym's machine to the next, so there is no fair number to compare it with.";
  return "No rank: there isn't enough research on this one to trust a number yet.";
}

// ── What someone should lift ─────────────────────────────────────────────────
/** What people who train weigh at a height: a body mass index near 26 for men and 24 for women in lab tests, in
 *  CrossFit athletes' profiles and in the national body scans. */
export const typicalBodyweightKg = (sex: Sex, heightCm: number): number => pick([26, 24], sex) * (heightCm / 100) ** 2;

/** The middle of people who train, for someone's sex, height and age. */
export function typicalKg(exerciseId: string, { sex, heightCm, ageYears }: Cohort): number | null {
  const std = STANDARDS[exerciseId];
  if (!std) return null;
  const main = MAINS[std.of];
  const age = interp(ageYears, AGES.map((a, i) => ({ x: a, y: main.age[i] })));
  return pick(main.kg, sex) * (heightCm / pick(TYPICAL_CM, sex)) ** main.height * age * pick(std.share, sex);
}

/** How much people who train differ on a lift, as a standard deviation of its logarithm. */
export const spreadOf = (exerciseId: string): number => STANDARDS[exerciseId]?.spread ?? SPREAD;

// The scoring curve is laid over that spread so the typical lift starts B, and one person in
// twenty who trains reaches S. A lift's percentile is a place on that curve, not a share of people.
// Scores show rounded, so B and S start half a point under 55 and 85 (score.ts, rawAtScore).
const [Z_B, Z_S] = [zAtScore(0.5451), zAtScore(0.8451)];
const WIDEN = invNormCdf(0.95) / (Z_S - Z_B);

export function liftDist(exerciseId: string, cohort: Cohort): CohortDist | null {
  const std = STANDARDS[exerciseId];
  const typical = typicalKg(exerciseId, cohort);
  if (!std || typical == null) return null;
  const { studies } = evidenceFor(std), sd = WIDEN * spreadOf(exerciseId);
  return {
    mean: Math.log(typical) - sd * Z_B, sd, transform: "log", lowerIsBetter: false,
    seedSources: ["NUZZO_2024", "CROSSFIT", "LIFTERS_2017", "OPENPOWERLIFTING", "LIFT_STUDIES"],
    curveProvenance: "seed_population",
    confidenceBasis: std.share[0] === 1 ? 0.8 : studies > 1 ? 0.7 : 0.5,
    distributionId: makeDistId("strength", cohort), // one method for every lift, so one note
    K: BLEND_K.strength, nObserved: 0, firstPartyWeight: firstPartyWeight(0, BLEND_K.strength),
    dataSourceLabel: "Lifts are compared with people who train, at your sex, height and age.",
    assumptions: [
      `Lab tests of people who train give the level. CrossFit athletes and a survey of lifters give how it changes with height, and ${LIFTERS.toLocaleString("en-US")} powerlifters how it changes with age.`,
      "Body weight isn't part of it: it's yours to change, so it can't move a rank.",
      "Other lifts come from studies that let them be set against the bench press, squat or deadlift.",
      ...(cohort.sex === "unspecified" ? ["Sex unspecified → male-coded norms used as fallback."] : []),
    ],
  };
}

/** The lift each muscle's number is given in. The muscles left out have no standard yet. */
export const MUSCLE_LIFT: Partial<Record<MuscleGroup, string>> = {
  chest: "barbell-bench-press", front_delt: "barbell-overhead-press", side_delt: "lateral-raise", triceps: "close-grip-bench",
  lat: "lat-pulldown", biceps: "barbell-curl",
  quads: "barbell-back-squat", hamstrings: "romanian-deadlift", glutes: "hip-thrust", lower_back: "barbell-deadlift",
};
const LEAF_LIFT: Record<LeafId, string> = {
  "strength.bench_1rm": "barbell-bench-press", "strength.squat_1rm": "barbell-back-squat",
  "strength.deadlift_1rm": "barbell-deadlift", "strength.ohp_1rm": "barbell-overhead-press",
  ...Object.fromEntries(Object.entries(MUSCLE_LIFT).map(([muscle, id]) => [`strength.${muscle}`, id])),
};
export const strengthCohortDist = (leafId: LeafId, cohort: Cohort): CohortDist | null =>
  LEAF_LIFT[leafId] ? liftDist(LEAF_LIFT[leafId], cohort) : null;
