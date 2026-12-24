// Peak scoring engine — the integration surface the store/UI calls.
//
// recomputeAll(data, asOf) is the single pure entry point: it rebuilds leafScores
// (from tests, logged evidence and every ranked lift), muscleEstimates, and the consistency track from the
// raw event store, preserving trajectory history and never fabricating an untested
// value. Selectors (getHeadlineAndDimensions, getMethodologyNotes) and a
// scoreBenchmark helper round out the surface.
//
// PURE / DETERMINISTIC given (data, asOf).

import type {
  BenchmarkResult,
  BuildSnapshot,
  Headline,
  LeafId,
  LeafScore,
  MeasurementId,
  MethodologyNote,
  MuscleGroup,
  PeakData,
  RawMeasurement,
  Sex,
} from "../types";
import { MODELS, PEAK_CAP } from "../constants";
import { LEAF_BY_ID, LEAVES } from "../data/capabilityTree";
import { lookupCohortDist, methodologyNoteFor } from "../data/distributions";
import { MUSCLE_LIFT } from "../data/distributions/strength";
import { buildCohort } from "./cohort";
import {
  scoreLeafRaw,
  tierForPercentile,
  percentileInGaussian,
  daysBetween,
  recencyFactor,
  leafConfidence,
  distributionDepthOf,
} from "./score";
import { computeHeadline } from "./rollup";
import type { DimensionRollup } from "./rollup";
import { liftRanks, muscleRanks, standingOn, testMax, type LiftRank } from "./ranks";
import { computeConsistency } from "./consistency";
import { loggedEvidence } from "./evidence";
import { applyFloorGuard } from "./composition";

// ── Re-exports: the UI imports engine helpers from one place ────────────────
export {
  tierForPercentile,
  cappedOf,
  percentileInGaussian,
  peakScoreFromPercentile,
  effConf,
  scoreLeafRaw,
} from "./score";
export { computeHeadline, rollupDimension } from "./rollup";
export type { DimensionRollup, SubcategoryRollup, Eligibility } from "./rollup";
export { liftRanks } from "./ranks";
export type { LiftRank } from "./ranks";
export { regionTrainingForGroup } from "./regions";
export type { RegionTraining, RegionTrainingResult } from "./regions";
export { computeRecovery, recoveryColor, soreness, RECOVERY } from "./recovery";
export type { RecoverySnapshot, MuscleRecovery, Soreness } from "./recovery";
export { computeConsistency } from "./consistency";
export { backToBack, computeWeekStatus, matchItems, missedLately, mondayIndex, moveItem, planGrid, planIsEmpty, weekStreak, EMPTY_WEEK_DAYS } from "./weeklyPlan";
export type { WeekStatus, WeekDayStatus, DayKind } from "./weeklyPlan";
export { projectToTarget } from "./projection";
export { compositionSnapshotFrom } from "./composition";
export {
  ageYearsFrom,
  ageBandOf,
  heightBandOf,
  buildCohort,
  cohortKeyString,
  cohortTuple,
  cohortKeyOf,
} from "./cohort";

// ── RawMeasurement → scalar (in the leaf's unit) ────────────────────────────

/**
 * §4.2 — extract the raw scalar a leaf is percentiled on from a RawMeasurement.
 * The scalar is in the LEAF's declared unit (e.g. seconds for runs, kg for lifts,
 * reps for endurance). Returns null when the union has no usable value for the leaf.
 */
export function rawScalarFor(leafId: LeafId, raw: RawMeasurement, sex: Sex): number | null {
  const leaf = LEAF_BY_ID[leafId];
  switch (raw.kind) {
    case "max_load":
      return testMax(raw, sex); // §4.2 — any variant, as the standard lift's one-rep max
    case "rep_max":
      return raw.reps; // bodyweight-movement rep counts
    case "time_for_distance":
    case "distance_in_time":
      // Time-based leaves (sec/min) → duration; distance-based → distance.
      return leaf?.unit === "m" || leaf?.unit === "km" || leaf?.unit === "mi"
        ? raw.distance.value
        : raw.duration.value;
    case "vo2_proxy":
      return raw.vo2.value;
    case "hold_duration":
    case "balance_hold":
      return raw.duration.value;
    case "rom":
      return raw.angle.value;
    case "jump_height":
      return raw.height.value;
    case "throw_distance":
    case "reach_distance":
      return raw.distance.value;
    case "sprint_time":
      return leaf?.unit === "m" ? raw.distance.value : raw.duration.value;
    case "agility_time":
      return raw.duration.value;
  }
}

// ── scoreBenchmark (onboarding + benchmark screen) ──────────────────────────

/**
 * §4.2 — score a completed benchmark into a full BenchmarkResult. Extracts the
 * raw scalar by leaf unit, applies the §3.6.1 healthy-floor guard for mass-
 * relative leaves, percentiles it, and stamps provenance. `protocolLeafId` is the
 * leaf the protocol targets.
 */
export function scoreBenchmark(
  protocolLeafId: LeafId,
  raw: RawMeasurement,
  build: BuildSnapshot,
  asOf: string,
): BenchmarkResult {
  const leaf = LEAF_BY_ID[protocolLeafId];
  const scalar = rawScalarFor(protocolLeafId, raw, build.sex);
  const cohort = buildCohort(build);
  const dist = lookupCohortDist(protocolLeafId, cohort);

  const measurementId: MeasurementId = `bench_${protocolLeafId}_${asOf}`;
  const baseResult: Omit<
    BenchmarkResult,
    "normalizedValue" | "percentileRaw" | "cappedPercentile" | "tier" | "curveSource" | "distributionId" | "confidence"
  > = {
    id: measurementId,
    protocolId: `${protocolLeafId}.v1`,
    protocolVersion: 1,
    leafId: protocolLeafId,
    performedAt: asOf,
    raw,
    buildSnapshot: build,
    source: "measured",
  };

  if (scalar == null || !dist || !leaf) {
    return {
      ...baseResult,
      normalizedValue: 0,
      percentileRaw: null,
      cappedPercentile: null,
      tier: null,
      curveSource: dist?.curveProvenance ?? "seed_population",
      distributionId: dist?.distributionId ?? `${protocolLeafId}|unknown`,
      confidence: 0,
    };
  }

  // §3.6.1 — mass-relative leaves apply the healthy-floor guard to the value fed
  // to the percentiler (raw is preserved unchanged on the result).
  const guarded = applyFloorGuard(scalar, build, leaf);
  const guardApplied = guarded !== scalar;

  const percentileRaw = percentileInGaussian(guarded, dist);
  const confidence = leafConfidence(leaf, dist, {
    distributionDepth: distributionDepthOf(dist),
    measurementQuality: 1.0, // benchmark = top of the ladder
    recency: 1,
    inferenceChainLength: 1,
  });

  return {
    ...baseResult,
    normalizedValue: percentileRaw,
    percentileRaw,
    cappedPercentile: Math.min(percentileRaw, PEAK_CAP),
    tier: tierForPercentile(percentileRaw),
    curveSource: dist.curveProvenance,
    distributionId: guardApplied ? `${dist.distributionId}+floor_guard` : dist.distributionId,
    confidence,
  };
}

// ── recomputeAll ────────────────────────────────────────────────────────────

function latestBuild(data: PeakData): BuildSnapshot | null {
  return data.biometric?.build ?? null;
}

/** Most recent benchmark result per leaf (by performedAt). */
function latestBenchmarkByLeaf(results: BenchmarkResult[]): Record<LeafId, BenchmarkResult> {
  const out: Record<LeafId, BenchmarkResult> = {};
  for (const r of results) {
    const cur = out[r.leafId];
    if (!cur || r.performedAt > cur.performedAt) out[r.leafId] = r;
  }
  return out;
}

/**
 * §2 — the pure recompute. Returns a NEW PeakData with refreshed leafScores,
 * muscleEstimates, and consistency. Untested leaves remain absent (never zeroed).
 * Trajectory is preserved: when a leaf already had a LeafScore, the new score
 * appends a ScorePoint to its history rather than discarding it.
 */
export function recomputeAll(data: PeakData, asOf: string): PeakData {
  const build = latestBuild(data);
  const prevScores = data.leafScores ?? {};
  const leafScores: Record<LeafId, LeafScore> = {};

  // Without a build there is no cohort → no percentiles (§4.5 unconditioned
  // preview). We return data unchanged except for a recomputed consistency track,
  // which needs no build.
  if (!build) {
    return {
      ...data,
      consistency: computeConsistency(data.sessions ?? [], asOf),
    };
  }

  // 1) Direct benchmark leaves — score the latest result per leaf. Lifts come from step 2.
  const latestBench = latestBenchmarkByLeaf(data.benchmarkResults ?? []);
  for (const [leafId, result] of Object.entries(latestBench)) {
    const daysSince = daysBetween(result.performedAt, asOf);
    const leaf = LEAF_BY_ID[leafId];
    if (!leaf || leaf.viaMuscles) continue;
    const scalar = rawScalarFor(leafId, result.raw, build.sex);
    if (scalar == null) continue;
    const score = scoreLeafRaw(leafId, scalar, result.buildSnapshot ?? build, {
      source: "benchmark",
      provenanceSource: "measured",
      state: "measured",
      asOf,
      // recency relative to when the benchmark was actually performed.
      measurementQuality: recencyFactor(0, leaf.staleAfterDays),
      inferenceChainLength: 1,
      existing: prevScores[leafId],
    });
    // Override recency-aware confidence using the true age of the benchmark.
    if (score.confidence != null) {
      const dist = lookupCohortDist(leafId, buildCohort(result.buildSnapshot ?? build));
      if (dist) {
        score.confidence = leafConfidence(leaf, dist, {
          distributionDepth: distributionDepthOf(dist),
          measurementQuality: 1.0,
          recency: recencyFactor(daysSince, leaf.staleAfterDays),
          inferenceChainLength: 1,
        });
        score.state = daysSince > leaf.staleAfterDays ? "stale" : "measured";
      }
    }
    leafScores[leafId] = score;
  }

  // 1b) Runs and max-rep sets that prove more than the last test did.
  for (const [leafId, ev] of Object.entries(loggedEvidence(data.sessions ?? [], asOf))) {
    const leaf = LEAF_BY_ID[leafId];
    const score = scoreLeafRaw(leafId, ev.value, build, {
      source: "logged_set",
      provenanceSource: "inferred-related",
      state: "inferred",
      asOf,
      contributingSetIds: ev.setIds,
      existing: prevScores[leafId],
    });
    if (score.percentileRaw == null || score.percentileRaw <= (leafScores[leafId]?.percentileRaw ?? -1)) continue;
    if (daysBetween(ev.at, asOf) > leaf.staleAfterDays) score.state = "stale";
    leafScores[leafId] = score;
  }

  // 2) Strength: the four lifts with a test, then each muscle at its best-ranked lift.
  const ranks = liftRanks(data, asOf);
  const lifted = (leafId: LeafId, kg: number, r: LiftRank): LeafScore => {
    const tested = r.test != null;
    const score = scoreLeafRaw(leafId, kg, build, {
      source: tested ? "benchmark" : "logged_set",
      provenanceSource: tested ? "measured" : "inferred-strength",
      state: tested ? "measured" : "inferred",
      asOf,
      measurementQuality: (tested ? 1 : 0.85) * recencyFactor(daysBetween(r.at, asOf), LEAF_BY_ID[leafId].staleAfterDays),
      inferenceChainLength: 1,
      existing: prevScores[leafId],
    });
    if (r.old) score.state = "stale";
    return (leafScores[leafId] = score);
  };
  for (const { id, viaMuscles, contributingExerciseIds: [lift] } of LEAVES) {
    if (viaMuscles && ranks[lift]) lifted(id, ranks[lift].kg, ranks[lift]);
  }
  const muscleEstimates: PeakData["muscleEstimates"] = {};
  for (const [muscle, r] of Object.entries(muscleRanks(ranks)) as [MuscleGroup, LiftRank][]) {
    const kg = standingOn(MUSCLE_LIFT[muscle]!, r, buildCohort(build));
    const { percentileRaw, peakScore } = lifted(`strength.${muscle}`, kg, r);
    muscleEstimates[muscle] = { exerciseId: r.exerciseId, estStrength: { value: kg, unit: "kg" }, percentileRaw: percentileRaw!, peakScore: peakScore!, at: r.at };
  }

  return {
    ...data,
    leafScores,
    muscleEstimates,
    consistency: computeConsistency(data.sessions ?? [], asOf),
  };
}

// ── Selectors for the UI ────────────────────────────────────────────────────

/** §2.6 — the headline + dimension rollup tree for the UI. */
export function getHeadlineAndDimensions(data: PeakData): {
  headline: Headline;
  dimensions: DimensionRollup[];
} {
  return computeHeadline(data.leafScores ?? {}, data.eligibility ?? {});
}

/** §5.6 — distinct methodology notes across the tested leaves (for transparency). */
export function getMethodologyNotes(data: PeakData): MethodologyNote[] {
  const build = data.biometric?.build;
  if (!build) return [];
  const cohort = buildCohort(build);
  const seen = new Set<string>();
  const notes: MethodologyNote[] = [];
  for (const [leafId, score] of Object.entries(data.leafScores ?? {})) {
    if (score.percentileRaw == null) continue; // only tested leaves
    const note = methodologyNoteFor(leafId, cohort);
    if (note && !seen.has(note.distributionId)) {
      seen.add(note.distributionId);
      notes.push(note);
    }
  }
  return notes;
}

// Model-version stamps re-exported for callers that build an AIContext export.
export const ENGINE_MODELS = MODELS;
