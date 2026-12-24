// Peak — seed-source registry (§5.4). Versioned reference data; each external
// dataset that seeds a cohort distribution is a typed record, never an inlined
// magic number. Referenced by `Provenance.datasetId` and by every `CohortDist`'s
// `seedSources` array, and surfaced verbatim in the methodology note (§5.6) so a
// percentile is ALWAYS labeled with the data backing it.
//
// Roles, vintage notes, and URLs below reflect the real datasets researched for
// the launch seed.

import type { SeedSource } from "../types";

export const SEED_SOURCES: SeedSource[] = [
  {
    id: "OPENPOWERLIFTING",
    label: "OpenPowerlifting",
    dimensions: ["strength"],
    role:
      "How the bench press, squat and deadlift change with age: the best raw, drug-tested " +
      "results of 347,543 lifters since 2015 (docs/STANDARDS.md).",
    vintageNote: "Public domain. This app uses data from the OpenPowerlifting project, https://www.openpowerlifting.org.",
    url: "https://www.openpowerlifting.org",
  },
  {
    id: "NUZZO_2024",
    label: "Nuzzo et al. 2024, one-rep max norms",
    dimensions: ["strength"],
    role:
      "What people who train lift, how far they spread, and how well a set of several reps " +
      "predicts one: lab tests pooled from published studies.",
    vintageNote: "CC BY 4.0, open data at https://osf.io/s94gf/.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10933212",
  },
  {
    id: "CROSSFIT",
    label: "CrossFit athletes",
    dimensions: ["strength"],
    role: "How lifts change with height, and how the deadlift compares with the squat: the bests about 90,000 athletes list on their own profiles.",
    vintageNote: "CC BY 4.0. Self-reported.",
    url: "https://www.kaggle.com/datasets/ulrikthygepedersen/crossfit-athletes",
  },
  {
    id: "LIFTERS_2017",
    label: "2017 survey of lifters",
    dimensions: ["strength"],
    role: "How the bench press changes with height: 847 drug-free men with a year or more of lifting.",
    vintageNote: "CC0. Anonymous and self-reported.",
    url: "https://www.kaggle.com/datasets/raford2/2017-census-data-for-4chans-fitness-board",
  },
  {
    id: "LIFT_STUDIES",
    label: "Studies of single lifts",
    dimensions: ["strength"],
    role:
      "How every other lift compares with the bench press, squat or deadlift of the same people, or of people like them. " +
      "Each study is named in STUDIES (distributions/strength.ts) and shown on the lift's page.",
  },
  {
    id: "MILITARY_FITNESS",
    label: "US Military Fitness Tests (Army AFT/ACFT, USMC PFT)",
    dimensions: ["strength", "aerobic", "anaerobic", "muscular_endurance", "power"],
    role:
      "Anchors the athletic right tail / elite thresholds. Push-up, plank, pull-up, run, and jump " +
      "test batteries with published min (60-pt) and max (100-pt) scoring tables by age.",
    vintageNote: "Right-tail anchor only; selected (fit) population, not general-population mean.",
    url: "https://www.army.mil/acft/",
  },
  {
    id: "WHO",
    label: "World Health Organization",
    dimensions: ["body_composition"],
    role: "The least a weight goal can ask for: under a body mass index of 18.5 is underweight.",
    url: "https://www.who.int/data/gho/data/themes/topics/topic-details/GHO/body-mass-index",
  },
  {
    id: "GALLAGHER_2000",
    label: "Gallagher et al. 2000, healthy body fat",
    dimensions: ["body_composition"],
    role: "The healthy range of body fat for a sex and an age, from 1,626 adults in three countries.",
    url: "https://pubmed.ncbi.nlm.nih.gov/10966886/",
  },
  {
    id: "NHANES_DEXA",
    label: "NHANES body scans, 1999 to 2006",
    dimensions: ["body_composition"],
    role: "The weight and muscle for a height of Americans who do strength work twice a week or more.",
    vintageNote: "The last years that asked about strength work and scanned the whole body.",
    url: "https://wwwn.cdc.gov/Nchs/Nhanes/Dxa/Dxa.aspx",
  },
  {
    id: "WMA_AGE_GRADED",
    label: "World Masters Athletics Age-Graded Tables",
    dimensions: ["aerobic"],
    role:
      "Age-graded normalization tables for running (high confidence). Open-class standards per " +
      "event/sex scaled by an age factor ≤ 1.0; age-grade % = age_standard ÷ time (§2.2).",
    vintageNote: "Maintained (1989; revised 1994/2006/2010/2015/2023).",
    url: "https://world-masters-athletics.org/",
  },
  {
    id: "BALANCE_NORMS",
    label: "Balance / Postural-Stability Norms",
    dimensions: ["balance"],
    role:
      "Thin published balance norms — single-leg-stance (eyes closed) times (Springer et al. 2007) " +
      "and Y-Balance composite reach (% limb length). Seeds the low-confidence balance launch.",
    vintageNote:
      "THIN SEED — low-confidence launch (§5.6). Study-to-study SD variance is large; first-party " +
      "data needed to harden. Small K so first-party data dominates quickly.",
    url: "https://www.sralab.org/rehabilitation-measures/timed-unipedal-stance-test-single-leg-support-one-leg-stance-test",
  },
  {
    id: "AGILITY_NORMS",
    label: "Agility / Change-of-Direction Norms",
    dimensions: ["agility"],
    role: "Sparse change-of-direction / coordination norms (e.g. 5-10-5 pro agility, T-test).",
    vintageNote: "SPARSEST SEED — lowest confidence; agility is deferred to a later release (§7.3, §7.5).",
    url: "https://www.topendsports.com/testing/tests/505-agility.htm",
  },
  {
    id: "ACSM",
    label: "ACSM / ACE Fitness Norms",
    dimensions: ["muscular_endurance", "aerobic", "mobility"],
    role:
      "ACSM Guidelines norm tables: push-up/curl-up endurance, sit-and-reach flexibility and VO2max " +
      "fitness categories by sex/age. The bedrock general-population seed.",
    vintageNote: "Current (ACSM Guidelines 11th ed.).",
    url: "https://www.acsm.org/",
  },
  {
    id: "COOPER",
    label: "Cooper Institute (Aerobics Center Longitudinal Study)",
    dimensions: ["aerobic"],
    role:
      "VO2max percentile norms (ml/kg/min) by sex and age decade from 80k+ adults; the primary " +
      "cardiorespiratory-fitness reference behind the ACSM VO2max table.",
    vintageNote: "Maintained; foundational CRF percentile reference.",
    url: "https://www.cooperinstitute.org/",
  },
  {
    id: "RUNNING_LEVEL",
    label: "Running-race finishing-time distributions (10K / half / marathon)",
    dimensions: ["aerobic"],
    role:
      "Recreational finishing-time norms for the longer road races (10K, half marathon, marathon) by " +
      "sex and age, anchored to the same 'intermediate' tier as the 5K/mile seed and shaped by the WMA " +
      "age-grading curve. Large public race-result aggregates (Running Level / RunRepeat style).",
    vintageNote: "Aggregated public race results; recreational-finisher medians, not elite fields.",
    url: "https://runninglevel.com/",
  },
  {
    id: "TRIATHLON_NORMS",
    label: "Triathlon finishing-time norms (sprint / Olympic / 70.3 / Ironman)",
    dimensions: ["aerobic"],
    role:
      "Median age-group finisher times for the four standard triathlon distances by sex, from public " +
      "results aggregates. Multisport feats with thin, self-selected fields — a low-confidence seed.",
    vintageNote:
      "THIN SEED — self-selected finisher population (not general public), wide spread; low-confidence " +
      "launch. First-party data needed to harden.",
    url: "https://www.triathlon.org/",
  },
];

export const SEED_SOURCE_BY_ID = Object.fromEntries(
  SEED_SOURCES.map((s) => [s.id, s]),
) as Record<SeedSource["id"], SeedSource>;
