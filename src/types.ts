// Peak — canonical data model (peak-data-v3).
//
// This file is the SINGLE SOURCE OF TRUTH for the capability-meter data contract,
// authored directly from docs/SPEC.md (§2–§6). Every other module — the reference
// data (src/data/*), the scoring engine (src/engine/*), and the UI (src/screens/*)
// — builds against these types. Conventions that are load-bearing per the spec's
// "Canonical conventions" block are enforced in the shapes below:
//
//   1. Percentiles are [0,1] fractions everywhere (never 0..100).
//   2. `percentileRaw` (uncapped, canonical) + `cappedPercentile = min(raw, 0.95)`
//      are one fixed pair; there is no bare `percentile` field.
//   3. `tier` derives from the UNCAPPED `percentileRaw`.
//   4. Tier bands are half-open, lower-inclusive [lo, hi); Peak threshold = 0.95.
//   5. Dimension / leaf IDs are one snake_case namespace.
//   6. Measured/derived numerics carry units via `Quantity` (except documented
//      [0,1] fractions).
//
// "untested is null, never 0" and "no fabricated data" are invariants: an
// unmeasured leaf is absent / null, never zero; confidence is null when unknown.

import type { Message } from "./screens/coachReplies";

// ── Units & quantities (convention 6) ────────────────────────────────────────
export type Unit =
  | "kg" | "lb" | "reps" | "rpe" | "sec" | "min" | "m" | "km" | "mi"
  | "ml/kg/min" | "percent" | "bpm" | "kg/m2" | "degree" | "count" | "points" | "fraction01";

export type Quantity = { value: number; unit: Unit };

// Display/entry preference. The store is always canonical metric; this only
// changes how values are shown and entered (see src/units.ts). One global flag
// flips every input + display; subtle per-field toggles all write to it.
export type UnitSystem = "metric" | "imperial";

// ── Controlled vocabularies (§6.3) ───────────────────────────────────────────
export type DimensionId =
  | "strength"            // "Maximal Strength"
  | "power"               // "Power & Explosiveness"
  | "muscular_endurance"  // "Muscular Endurance"
  | "aerobic"             // "Aerobic Endurance"
  | "anaerobic"           // "Anaerobic Capacity"
  | "mobility"            // "Mobility & Flexibility"
  | "balance"             // "Balance & Stability"
  | "agility"             // "Agility & Coordination"
  | "body_composition"    // "Body Composition"
  | "consistency";        // "Consistency" (momentum, own track — no capability leaves)

export type LeafId = string;        // e.g. "strength.chest", "aerobic.5k"
export type SubCategoryId = string; // e.g. "push.horizontal", "aerobic.running"
export type MeasurementId = string; // stable id on every raw, percentile-backing event
export type DistributionId = string;
export type CohortId = string;

export type MuscleGroup =
  | "chest" | "front_delt" | "side_delt" | "rear_delt" | "biceps" | "triceps"
  | "forearms" | "lat" | "trap" | "lower_back" | "abs" | "obliques"
  | "glutes" | "quads" | "hamstrings" | "calves" | "tibialis";

// Granular sub-region (head/portion) of a MuscleGroup — the ATTRIBUTION layer below
// the scoring groups (§4.3 extension). Different exercises bias these differently
// (lower vs upper chest, long vs lateral triceps head, VL vs VM quad). Metadata,
// parent mapping, and per-exercise emphasis live in src/data/muscleRegions.ts; the
// regions of any group always sum back to that group's existing muscleWeight, so the
// scoring spine is untouched. Whole-muscle groups (delts, lower back, tibialis) do not
// subdivide — their region id equals the group id.
export type MuscleRegion =
  | "chest_upper" | "chest_mid" | "chest_lower"
  | "triceps_long" | "triceps_lateral" | "triceps_medial"
  | "biceps_long_head" | "biceps_short_head" | "biceps_brachialis"
  | "lat_upper" | "lat_lower"
  | "trap_upper" | "trap_mid" | "trap_lower"
  | "quads_rectus_femoris" | "quads_vastus_lateralis" | "quads_vastus_medialis"
  | "hamstrings_lateral" | "hamstrings_medial"
  | "glutes_max_lower" | "glutes_max_upper" | "glutes_med_min"
  | "abs_upper" | "abs_lower" | "abs_deep"
  | "obliques_external" | "obliques_internal"
  | "forearms_flexors" | "forearms_extensors" | "forearms_brachioradialis"
  | "calves_gastroc_medial" | "calves_gastroc_lateral" | "calves_soleus"
  // whole-muscle regions (group does not subdivide):
  | "front_delt" | "side_delt" | "rear_delt" | "lower_back" | "tibialis";

export type MovementPattern =
  | "horizontal_push" | "vertical_push" | "horizontal_pull" | "vertical_pull"
  | "squat" | "hinge" | "lunge" | "carry" | "rotation" | "isolation"
  | "run" | "row_erg" | "cycle" | "swim" | "jump" | "isometric" | "mobility";

export type Equipment =
  | "barbell" | "dumbbell" | "machine" | "cable" | "bodyweight"
  | "kettlebell" | "band" | "treadmill" | "track" | "erg" | "none";

export type MeasureKind =
  | "max_load" | "rep_max" | "time_for_distance" | "distance_in_time"
  | "vo2_proxy" | "hold_duration" | "rom"
  | "jump_height" | "throw_distance" | "sprint_time"
  | "balance_hold" | "reach_distance" | "agility_time";

export type NormalizerMethod =
  | "lift_standard"
  | "power_norm"
  | "musc_endurance_norm"
  | "wma_age_grade"
  | "vo2_relative"
  | "anaerobic_norm"
  | "rom_norm"
  | "balance_norm"
  | "agility_norm";

// Tier is a stable enum of percentile bands (§2.3 / §5.1). Naming is cosmetic
// (OQ-5); the bands and the 0.95 Peak threshold are fixed.
export type TierId = "foundation" | "developing" | "proficient" | "advanced" | "elite" | "peak";

// LeafState (§2.5) — the canonical machine-readable "what we know".
export type LeafState = "measured" | "inferred" | "stale" | "untested";

export type Sex = "male" | "female" | "unspecified";

// ── Provenance (§6.2) ────────────────────────────────────────────────────────
export type ProvenanceSource =
  | "measured"
  | "inferred-strength"
  | "inferred-related"
  | "seed-population"
  | "healthkit"
  | "user-stated"
  | "ai-suggested"
  | "untested";

export type Provenance = {
  source: ProvenanceSource;
  confidence: number | null;  // [0,1]; null = unknown (untested), NEVER 0.0 for a gap
  asOf: string;               // ISO-8601
  method?: string;            // e.g. "epley", "wma-age-grade", "...+floor_guard"
  modelVersion?: string;      // e.g. "infer/2", "weights/1"
  datasetId?: string;         // FK into the seed-dataset registry (§5.4)
  authoredBy?: "user" | "template" | "ai";
  contextRef?: string;
  staleAfterDays?: number;
};

// ── Build & composition snapshots (§2.8, §3.7, §6.7) ─────────────────────────
export type BuildSnapshot = {
  sex: Sex;                   // immutable covariate
  heightCm: number;           // immutable covariate
  birthDate: string;          // ISO-8601 — SOURCE OF TRUTH for age
  ageYears: number;           // DERIVED from birthDate at capturedAt (convenience)
  bodyweightKg: number | null;  // yours to change: a goal, and what a pull-up lifts, never who you're compared with
  bodyFatPct: number | null;
  ffmi: number | null;
  capturedAt: string;         // ISO-8601
  source: "healthkit" | "googlefit" | "manual" | "inferred" | "user-stated";
};

export type CompMethod = "dexa" | "bia" | "tape_navy" | "inferred_from_strength" | "none";

export type CompositionSnapshot = {
  bodyweight: Quantity | null;
  bodyFatPct: Quantity | null;     // null = untested (NOT 0)
  ffmi: Quantity | null;
  leanMass?: Quantity | null;
  measurementLadder?: CompMethod;
  provenance: Provenance;
  measuredAt: string;              // ISO-8601
};

export type BiometricProfile = {
  build: BuildSnapshot;
  latestComposition: CompositionSnapshot | null;
  healthSources: { healthKit: boolean; googleFit: boolean };
  cohort: { sex: string; heightBand: string; ageBand: string; schemaVersion: string };
  cohortKey: string;
};

// ── Capability tree (§2.1, §6.5) ─────────────────────────────────────────────
export type LeafKind = "direct" | "inferred";

export type NormalizerSpec = {
  method: NormalizerMethod;
  version: string;
  conditionsOn: ("sex" | "height" | "age")[];
};

export type CapabilityLeaf = {
  id: LeafId;
  label: string;
  dimension: DimensionId;             // never "consistency"
  subCategory: SubCategoryId;
  kind: LeafKind;
  muscleGroups: MuscleGroup[];        // [] for pure aerobic/anaerobic/mobility/balance/agility
  movementPatterns: MovementPattern[];
  contributingExerciseIds: string[];
  normalizer: NormalizerSpec;
  unit: Unit;                         // unit of the RAW measure
  staleAfterDays: number;
  massRelative?: boolean;             // §3.6.1 healthy-floor guard applies
  launchConfidenceCeiling?: number;   // [0,1] — caps confidence at launch (cold-start, §5.3)
  deferred?: boolean;                 // carried in taxonomy but not scored (agility, and muscles no study covers yet)
  viaMuscles?: boolean;               // ranked and tested on its own, but counted through the muscles it works
};

export type CapabilityNode = {
  id: string;                  // "strength.chest" (leaf) | "push.horizontal" (subcat) | "dim.strength" | "headline.peak"
  kind: "leaf" | "subcategory" | "dimension" | "headline";
  label: string;
  dimension: DimensionId | null;
  parentId: string | null;
  muscleGroup?: MuscleGroup;
  sourceExerciseIds?: string[];
};

export type DimensionMeta = {
  id: DimensionId;
  label: string;
  blurb: string;
  weight: number;              // dimWeight (weights/1)
  color: string;
  performed: boolean;          // false for what is tracked but isn't an ability: body composition, consistency
  lowConfidence?: boolean;     // balance, agility launch low-confidence
};

// ── Exercise catalog (§6.5) — reference data ─────────────────────────────────
/** What a set of an exercise is written down as: load and reps, a hold, a carry, or distance and time. */
export type LogKind = "reps" | "time" | "distance" | "cardio";

export type ExerciseDef = {
  id: string;                  // stable, e.g. "barbell-bench-press"
  name: string;
  aliases?: string[];          // alternate names / gym nicknames for search (e.g. "skull crusher", "rdl")
  movementPattern: MovementPattern;
  equipment: Equipment;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  muscleWeights: Partial<Record<MuscleGroup, number>>;  // attribution coeffs (sum ~1), exported (§6.9)
  dimension: DimensionId;
  isBodyweight?: boolean;
  assisted?: boolean;          // bodyweight with help: the help is stored as a negative weight
  log?: LogKind;               // only where the movement pattern would say it wrong (see logKindOf)
  custom?: boolean;            // made by the user (PeakData.customExercises)
  archived?: boolean;          // deleted by the user; kept so old workouts still know its name
};

// ── Benchmark library (§4.1, §4.2) — reference data + results ────────────────
export type FieldSpec = { name: string; type: "number" | "int" | "duration" | "bool"; unit: Unit };

export type BenchmarkProtocol = {
  protocolId: string;          // e.g. "bench.1rm.v1"
  protocolVersion: number;
  leafId: LeafId;
  dimension: DimensionId;      // never "consistency"
  movementPattern: MovementPattern;
  primaryMuscles: MuscleGroup[];
  equipment: Equipment;
  measure: MeasureKind;
  units: Unit;
  normalizationMethod: NormalizerMethod;
  rawCaptureSchema: FieldSpec[];
  restGuidanceSec: number;
  instructions: string;
  confidenceCeiling: number;   // [0,1]
  // beta UX helpers:
  category: string;            // grouping label for the benchmark picker
  starter?: boolean;           // part of the recommended onboarding starter set
};

// RawMeasurement is a typed union keyed by `kind` (§4.2).
export type RawMeasurement =
  // `load`/`reps` are ALWAYS the actual variant lifted (canonical, honest). For a
  // non-standard variant (e.g. dumbbell bench), `variantId`/`equipment` record what
  // was done; the engine maps the est-1RM onto the standard's curve via a documented
  // conversion factor (§4.2 flexible benchmarking) — the raw is never rewritten.
  | { kind: "max_load"; load: Quantity; reps: number; variantId?: string; equipment?: Equipment }
  | { kind: "rep_max"; reps: number; load?: Quantity }
  | { kind: "time_for_distance"; distance: Quantity; duration: Quantity }
  | { kind: "distance_in_time"; distance: Quantity; duration: Quantity }
  | { kind: "vo2_proxy"; vo2: Quantity }
  | { kind: "hold_duration"; duration: Quantity }
  | { kind: "rom"; angle: Quantity }
  | { kind: "jump_height"; height: Quantity }
  | { kind: "throw_distance"; distance: Quantity }
  | { kind: "sprint_time"; distance: Quantity; duration: Quantity }
  | { kind: "balance_hold"; duration: Quantity }
  | { kind: "reach_distance"; distance: Quantity }
  | { kind: "agility_time"; duration: Quantity };

export type CurveProvenance = "seed_population" | "first_party" | "blended";

export type BenchmarkResult = {
  id: MeasurementId;
  protocolId: string;
  protocolVersion: number;
  leafId: LeafId;
  performedAt: string;         // ISO-8601
  raw: RawMeasurement;
  sets?: SetRecord[];
  normalizedValue: number;     // DERIVED [0,1]
  percentileRaw: number | null;
  cappedPercentile: number | null;
  tier: TierId | null;
  curveSource: CurveProvenance;
  distributionId: DistributionId;
  confidence: number;
  buildSnapshot: BuildSnapshot;
  source: ProvenanceSource;    // "measured"
};

// ── Per-set logging — the raw event store (§6.4) ─────────────────────────────
export type WorkoutType = "Gym" | "Cardio" | "Sport" | "Mobility";

export type SetDerived = {
  computedAt: string;
  est1RM: Quantity;
  provenance: Provenance;
  superseded: boolean;
};

/** A set that isn't a plain working set. */
export type SetKind = "warmup" | "drop" | "failure";

export type SetRecord = {
  id: MeasurementId;
  seq: number;
  kind?: SetKind;
  weight: Quantity | null;     // null for bodyweight-only
  reps: number;                // 0 for a hold, a carry or cardio
  durationSec?: number;        // holds and cardio
  distanceM?: number;          // carries and cardio
  rpe: number | null;          // 1..10; null = not captured (NOT 0)
  restSec: Quantity | null;
  targetHit: boolean | null;
  tempo?: string;
  derived?: SetDerived[];
};

export type ProgrammedSet = {
  targetWeight?: Quantity;
  targetReps?: number;
  targetRpe?: number;
  provenance: Provenance;
};

export type ExerciseEntry = {
  id: string;
  exerciseId: string;          // FK → ExerciseDef
  programmedSets?: ProgrammedSet[];
  sets: SetRecord[];
  warmups?: SetRecord[];       // apart from `sets`, so nothing that scores or totals work counts them
  note?: string;
  superset?: number;           // neighbours with the same number were done as one superset
};

export type CardioSetRecord = {
  id: MeasurementId;
  seq: number;
  distance: Quantity | null;
  duration: Quantity;
  avgHr: Quantity | null;
  vo2Estimate?: Quantity;
  targetHit: boolean | null;
  derived?: SetDerived[];
};

/** One target inside a session: `sets` sets of at least `reps`, at `kg` or more when set. */
export type Objective = { exerciseId: string; kg: number | null; reps: number; sets: number };
/** What a session was when it was finished. `planned` is null when the plan didn't ask for it. */
export type SessionAward = { planned: "day" | "makeup" | null; objectives: (Objective & { met: boolean })[] };

export type CardioActivity = "run" | "ride" | "swim" | "row" | "walk";

/** Where a run went, as SVG paths: the streets around it, and the route over them.
 *  It holds the whole route, so the start and end must be cut off before it leaves the phone (docs/SOCIAL.md). */
export type RunMap = {
  route: string; roads: string; lanes: string; parks: string;
  water: string;               // rivers, as lines
  lakes?: string;              // water with an outline
  box?: [x: number, y: number, w: number, h: number];  // around the route. Without one, the paths are drawn for 390 × 180
  proj?: [x: number, y: number, k: number];            // from the world (0–1, Mercator) to the paths: (x − proj x) · k
};
/** What a recorded run adds to a workout. Its route is kept apart, by the workout's id (src/data/runs.ts). */
export type RunStats = {
  elapsedSec: number;          // start to finish, with the stops
  upM?: number;                // climbed and dropped, when the phone knew the height
  downM?: number;
  bests: { m: number; sec: number }[];  // the quickest stretch of each distance in it
};

export type Session = {
  id: string;
  seq: number;
  createdAt: string;           // ISO-8601 UTC
  localDay: string;            // "YYYY-MM-DD" local — drives consistency track
  type: WorkoutType;
  title: string;
  build: BuildSnapshot;
  composition: CompositionSnapshot | null;
  programId?: string;          // FK → RoutineDef.id when started from a routine
  entries: ExerciseEntry[];
  cardio?: CardioSetRecord[];
  notes?: string;
  durationMin?: number;
  map?: RunMap;                // sample data only; a recorded run's is with its route
  run?: RunStats;              // recorded with GPS, or read from a file
  activity?: CardioActivity;   // cardio only; older sessions are read from their title
  award?: SessionAward;        // what the plan asked and the objectives met, fixed when the session was finished
};

// ── Routines / templates (§6.4 program scaffolding) ──────────────────────────
// A reusable Gym template the live session can be seeded from. Built-ins ship as
// reference data; user-saved routines live in PeakData.routines. Suggested sets /
// rep range are scaffolding only — the honest raw events are still the logged sets.
/** One planned set. A blank value is left to what you did last time. */
export type RoutineSet = { kind?: SetKind; kg?: number; repLow?: number; repHigh?: number; sec?: number; m?: number };

export type RoutineExercise = {
  exerciseId: string;          // FK → ExerciseDef
  sets: number;                // suggested working-set count
  repLow?: number;             // suggested rep-range low
  repHigh?: number;            // suggested rep-range high
  restSec?: number;            // preferred rest after each completed set
  plan?: RoutineSet[];         // set by set, warm-ups too, when a count and a range can't say it
  note?: string;
  superset?: number;           // as on ExerciseEntry
};

export type RoutineDef = {
  id: string;
  name: string;
  focus?: string;              // short tag, e.g. "Push", "Full Body"
  blurb?: string;
  exercises: RoutineExercise[];
  builtIn?: boolean;           // true for shipped templates
  createdAt?: string;          // ISO-8601, for user-saved routines
  folder?: string;             // the heading it's listed under
};

// ── Weekly routine plan (§6.4 — recurring weekly agenda) ─────────────────────
// A recurring 7-day template the Feed's "This Week" card renders against. Each
// weekday (index 0 = Monday … 6 = Sunday) holds zero or more plan items; an empty
// day is a rest day. A Gym item links to a RoutineDef (so "Start" can seed the live
// session); cardio / sport / mobility items carry a free-text title + detail.
//
// Completion is EARNED, never fabricated: a planned day reads "done" when a real
// Session is logged that calendar day, OR the user explicitly ticks it off — those
// manual ticks live in `completions` as "YYYY-MM-DD" local-day keys.
export type WeeklyPlanItem = {
  id: string;
  type: WorkoutType;           // drives the accent + status semantics (Gym/Cardio/Sport/Mobility)
  routineId?: string;          // FK → RoutineDef.id when type === "Gym" and linked to a routine
  title: string;               // display name, e.g. "Push Day", "Run · 5K"
  detail?: string;             // sub line, e.g. "Tempo · 28 min" (Gym items derive it live)
};

export type WeeklyPlan = {
  days: WeeklyPlanItem[][];    // length 7, index 0 = Monday … 6 = Sunday
  completions: string[];       // "YYYY-MM-DD" local days manually ticked done
  createdAt: string;           // ISO-8601 — when the plan was first set up
  updatedAt: string;           // ISO-8601 — last structural edit
};

// ── Capability scores (§2.2, §6.6) ───────────────────────────────────────────
export type ScorePoint = {
  at: string;                  // ISO-8601
  percentileRaw: number | null;
  cappedPercentile: number | null;
  normalizedValue?: number;
};

export type Attribution = {
  leafId: LeafId;
  fromPercentileRaw: number;
  toPercentileRaw: number;
  fromCappedPercentile: number;
  toCappedPercentile: number;
  headlineDelta: number;
  triggeringSessionId: string | null;
  triggeringMeasurementIds: MeasurementId[];
  windowStart: string;
  windowEnd: string;
};

// The persisted per-leaf score (LeafScore / CapabilityScore unified for the beta).
export type LeafScore = {
  leafId: LeafId;
  // RAW
  raw?: Quantity;
  rawSource?: "benchmark" | "logged_set" | "health_integration";
  contributingSetIds?: MeasurementId[];
  // DERIVED
  normalized?: number;         // [0,1]
  normalizerMethod?: NormalizerMethod;
  normalizerVersion?: string;
  percentileRaw: number | null;   // UNCAPPED canonical; null = untested
  cappedPercentile: number | null;
  peakScore: number | null;       // [0,1] §2.6 closeness to your trained ceiling (the displayed RATING); null = untested
  tier: TierId | null;
  isPeak?: boolean;
  // CONTEXT / TRUST
  buildSnapshot?: BuildSnapshot;
  confidence: number | null;      // null = untested (NOT 0)
  distributionSource?: CurveProvenance;
  distributionId?: DistributionId;
  computedAt: string;
  state: LeafState;
  coverage: number;               // [0,1]
  eligible: boolean;
  history: ScorePoint[];
  attributions?: Attribution[];
};

// ── Muscle strength (§4.3) ───────────────────────────────────────────────────
/** A muscle stands at its best-ranked lift. One with no ranked lift has no estimate. */
export type MuscleGroupEstimate = {
  exerciseId: string;             // the lift that put it there
  estStrength: Quantity;          // that standing as a one-rep max on the muscle's own lift (MUSCLE_LIFT)
  percentileRaw: number;
  peakScore: number;              // [0,1] §2.6
  at: string;                     // when the lift was done
};

// ── Consistency / momentum track (§2.7) ──────────────────────────────────────
export type ConsistencyPoint = { at: string; momentum: number; currentStreakDays: number; activeDaysTrailing28: number };

export type ConsistencyTrack = {
  currentStreakDays: number;
  longestStreakDays: number;
  activeDaysTrailing28: number;
  adherenceTrailing28: number | null;
  momentum: number;               // [0,1] own scale — NOT a build percentile, NOT capped
  momentumModel: string;          // "momentum/1"
  history: ConsistencyPoint[];
  asOf: string;
};

// ── Recalibration (§2.8) ─────────────────────────────────────────────────────
export type RecalibrationEvent = {
  id: string;
  trigger: "age_band_change" | "height_correction" | "normalizer_version_bump" | "distribution_reseed";
  affectedLeafIds: LeafId[];
  buildSnapshotBefore: BuildSnapshot;
  buildSnapshotAfter: BuildSnapshot;
  at: string;
};

// ── Headline rollup output (§2.6) ────────────────────────────────────────────
export type Headline = {
  peakScore: number | null;       // [0,1] closeness to your trained ceiling (§2.6, NOT a percentile); null until MIN_HEADLINE_LEAVES met
  coverage: number;               // [0,1]
  peakBadges: number;
  rendered: boolean;
  minHeadlineLeavesMet: boolean;
  testedLeaves: number;
  testedDimensions: number;
  eligibleLeaves: number;
  correlationModel: string;       // "xdim/1"
  weightsModel: string;           // "weights/1"
};

// ── Distributions & seed registry (§5.4) ─────────────────────────────────────
export type SeedSourceId =
  | "OPENPOWERLIFTING" | "NUZZO_2024" | "CROSSFIT" | "LIFTERS_2017" | "LIFT_STUDIES" | "MILITARY_FITNESS" | "WHO"
  | "NHANES_DEXA" | "GALLAGHER_2000" | "WMA_AGE_GRADED" | "BALANCE_NORMS" | "AGILITY_NORMS"
  | "ACSM" | "COOPER" | "RUNNING_LEVEL" | "TRIATHLON_NORMS";

export type SeedSource = {
  id: SeedSourceId;
  label: string;
  dimensions: DimensionId[];
  role: string;
  vintageNote?: string;
  url?: string;
};

// A cohort-conditioned distribution as a Gaussian (mean+sd) on the NORMALIZED value,
// or an explicit quantile table. Higher normalized value = better, unless `lowerIsBetter`.
export type Distribution = {
  distributionId: DistributionId;
  leafId: LeafId;
  dimension: DimensionId;
  units: Unit;
  repr: { kind: "gaussian"; mean: number; sd: number } | { kind: "quantiles"; q: { p: number; v: number }[] };
  lowerIsBetter?: boolean;
  seedSources: SeedSourceId[];
  firstPartyWeight: number;       // [0,1]
  nObserved: number;
  K: number;
  confidenceBasis: number;        // [0,1] base confidence before per-user adjustment
  methodologyDocId: string;
  version: number;
};

export type MethodologyNote = {
  distributionId: DistributionId;
  dataSourceLabel: string;
  provenance: CurveProvenance;
  coldStartNote?: string;
  assumptions: string[];
};

// ── The data↔engine boundary (the contract both parallel layers agree on) ────
// A Cohort is who someone is compared with (§5.2). The engine asks the data layer for a
// leaf's cohort-conditioned distribution; the data layer interpolates its hard-coded
// published norms to answer. Body weight stays out of it (§3.2).
export type Cohort = { sex: Sex; heightCm: number; ageYears: number };

// Cohort-conditioned distribution of the RAW measure for one leaf. The percentile
// of a raw value within this Gaussian IS the build-relative empirical percentile
// (§2.2): mean/sd are conditioned on the immutable build, so percentile ranks the
// user against similar-build people. `lowerIsBetter` flips direction (run/sprint
// times). `confidenceBasis` is the seed's base confidence before per-user factors.
/**
 * Optional measurement-space transform for a cohort distribution. When set, `mean`/`sd`
 * live in the TRANSFORMED space and a raw value is mapped through the transform before
 * the z-score. `log1p` (x → ln(1+x)) models a right-skewed, zero-floored metric
 * (rep counts, hold times) so the curve never leaks probability below zero — fixing the
 * symmetric-Gaussian-over-a-count bug (e.g. pull-ups, single-leg-stance). `log` models a
 * lift, whose spread is a share of the load.
 */
export type DistTransform = "log1p" | "log";

export type CohortDist = {
  mean: number;          // expected RAW value for this cohort, in the leaf's unit (transformed space when `transform` set)
  sd: number;            // spread of the RAW value for this cohort (transformed space when `transform` set)
  lowerIsBetter: boolean;
  /** When set, fit + percentile happen in this transformed space (right-skewed zero-floored metrics). */
  transform?: DistTransform;
  seedSources: SeedSourceId[];
  curveProvenance: CurveProvenance;
  confidenceBasis: number; // [0,1]
  distributionId: DistributionId;
  K: number;
  nObserved: number;
  firstPartyWeight: number;
  dataSourceLabel: string; // human-readable, for the methodology note (§5.6)
  assumptions?: string[];
};

// ── Goals (§6.8) ─────────────────────────────────────────────────────────────
export type GoalV3 = {
  id: string;
  name: string;
  dimension: DimensionId;
  createdAt: string;
  /** A test or an area, and how far to take it. A lift aims for a weight on the bar; "weight" and "fat" are the body's own, in kg and percent. */
  target?: { nodeId: string; targetPercentileRaw?: number; targetQuantity?: Quantity };
  provenance: Provenance;
  etaProjectedAt?: { low: string; high: string } | null;
  projectionModel?: string;
  state?: "active" | "insufficient_data" | "no_trend" | "achieved";
};

// ── Projection output (§2.6.1) ───────────────────────────────────────────────
export type Projection =
  | { state: "ok"; etaWeeks: { low: number; high: number }; perWeek: number; model: string }  // perWeek in the unit of the points
  | { state: "no_trend"; model: string }
  | { state: "insufficient_data"; model: string };

// ── Logging preferences and body measurements ────────────────────────────────
export type Settings = {
  restSec: number;             // for an exercise without its own rest
  restSound: boolean;
  keepAwake: boolean;          // the screen stays on during a workout
  autoPause: boolean;          // a run's clock waits while you stand still
  runVoice: boolean;           // each kilometre or mile is spoken
  streets: boolean;            // maps load the streets around a run
  rpe: boolean;                // the RPE column
  coachAsks: boolean;          // questions to the coach, with the log, and photos of food may go to Wolu: off until you say so
  coachModel?: CoachModel;     // the one model that's asked; without it, their own Qwen4 when it's on, else Claude
};
/** A model as it was picked, with what has to be known to ask it. */
export type CoachModel = {
  id: string; name: string; maker: string;
  own?: true;                  // on one of their computers
  low?: true;                  // can be told to think little; Wolu turns the asking down where it can't
  images?: true; pdfs?: true;  // what it can open
  most: number;                // how long an answer may get, in tokens
  ctx?: number;                // how much it can read and write at once, in tokens; missing on one picked before this was kept
};

export type MeasureId =
  | "weight" | "fat" | "neck" | "shoulders" | "chest" | "armLeft" | "armRight" | "forearmLeft" | "forearmRight"
  | "waist" | "abdomen" | "hips" | "thighLeft" | "thighRight" | "calfLeft" | "calfRight";

/** What was measured at one time: kg for weight, percent for fat, cm for the rest. */
export type Measurement = { id: string; at: string; values: Partial<Record<MeasureId, number>> };

// ── Food ─────────────────────────────────────────────────────────────────────
export type MealId = "breakfast" | "lunch" | "dinner" | "snacks";
export type MacroId = "protein" | "carbs" | "fat";
export type NutrientId = "kcal" | MacroId | "fiber" | "satFat" | "sodium"
  | "vitA" | "vitC" | "vitD" | "vitE" | "vitK" | "b1" | "b2" | "b3" | "b6" | "folate" | "b12" | "choline"
  | "calcium" | "iron" | "magnesium" | "phosphorus" | "potassium" | "zinc" | "copper" | "selenium";
export type Macros = Record<"kcal" | MacroId, number>;
/** In the units of NUTRIENTS (data/foods.ts). One that's left out isn't known, which is not the same as none. */
export type Nutrients = Macros & Partial<Record<NutrientId, number>>;

/** Something to eat. The built-in ones ship as data; only your own, and packaged ones you've logged, are stored. */
export type Food = {
  id: string;
  name: string;
  brand?: string;
  per100: Nutrients;                      // in 100 g
  portions: [label: string, g: number][]; // the usual one first
  plain?: boolean;                        // a staple, first in a search
  unweighed?: boolean;                    // nobody said what a serving weighs, so it's written down as 100 g and grams aren't offered
};

/** One food, eaten. What was in it is kept with it, so correcting a food never rewrites the past. */
export type FoodEntry = Macros & {
  id: string;
  day: string;                 // "YYYY-MM-DD" local day
  meal: MealId;
  foodId: string;
  name: string;
  g: number;
  portion?: [n: number, label: string];  // how it was measured, when that wasn't grams: 2 of "1 egg"
};

export type FoodPlan = {
  track: "full" | "protein" | "none";  // calories and protein, protein alone, or no targets
  activity: 0 | 1 | 2 | 3;             // how much a usual day moves (ACTIVITY in engine/food.ts)
  kcal?: number;                       // your own numbers, over the worked-out ones
  protein?: number;
};

// ── Root document (§6.8) ─────────────────────────────────────────────────────
export type PeakData = {
  version: number;             // document/migration version → lands as 3
  schema: {
    spec: "peak-data-v3";
    units: "explicit";
    scales: { percentile: "fraction01"; confidence: "fraction01"; coverage: "fraction01" };
    entitySchemas: Record<string, string>;
    referenceModels: Record<string, string>;
    generatedBy: string;
  };
  onboarded: boolean;
  name?: string;               // shown on You and its tab as initials
  unitSystem: UnitSystem;      // display/entry preference (canonical store stays metric)
  biometric: BiometricProfile | null;
  sessions: Session[];
  routines: RoutineDef[];      // user-saved Gym templates (built-ins ship as data)
  restPreferences: Record<string, number>; // exerciseId → preferred rest seconds
  barKg: Record<string, number>;           // exerciseId → its bar, when it isn't the standard one
  customExercises: ExerciseDef[];
  measurements: Measurement[];             // newest first
  settings: Settings;
  foods: Food[];
  foodLog: FoodEntry[];                    // in the order it was logged
  foodPlan: FoodPlan;
  weeklyPlan: WeeklyPlan | null;  // recurring weekly routine; null = not set up yet
  leafScores: Record<LeafId, LeafScore>;
  muscleEstimates: Partial<Record<MuscleGroup, MuscleGroupEstimate>>;
  benchmarkResults: BenchmarkResult[];
  consistency: ConsistencyTrack;
  recalibrations: RecalibrationEvent[];
  goals: GoalV3[];
  eligibility: Record<LeafId, boolean>;
  coachChat: Message[];                    // everything said with the coach, oldest first; what's attached only by name
  coachMemory: CoachMemory | null;         // what a model gets in place of the older part of that
};

/** The coach's chat as a model gets it (screens/coachMemory.ts). Nothing here changes what's on screen. */
export type CoachMemory = {
  text: string;                            // notes on the first messages…
  upto: number;                            // …this many of them; the rest goes along word for word
  used?: { tokens: number; est: number };  // what Wolu counted for the last question sent, and what Peak had guessed
  room?: number;                           // the context of their own Qwen4, when it was on at the last question
};

// ── AI context export (§2.9, §6.9) ───────────────────────────────────────────
export type AIContext = {
  schemaVersion: "capability/1";
  generatedAt: string;
  scales: { percentile: "fraction01"; confidence: "fraction01"; coverage: "fraction01" };
  weightsModel: string;
  correlationModel: string;
  projectionModel: string;
  build: { sex: Sex; heightCm: number; birthDate: string; ageYears: number };
  headline: Headline;
  consistency: Pick<ConsistencyTrack, "momentum" | "currentStreakDays" | "activeDaysTrailing28" | "adherenceTrailing28" | "momentumModel">;
  leaves: unknown[];
  attributions: Attribution[];
  recalibrations: RecalibrationEvent[];
  methodologyNotes: MethodologyNote[];
};
