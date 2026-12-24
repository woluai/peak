// Peak — cohort-conditioned distribution layer (§2.2, §5.2, §5.4). THE KEY DELIVERABLE.
//
// The data↔engine boundary: the engine asks for a leaf's cohort-conditioned distribution
// of the RAW measure; this layer answers by interpolating its hard-coded published norms.
// The percentile of a raw value within the returned Gaussian IS the empirical percentile,
// except for lifts: they're placed on the same curve by where people who train sit (§5.3).
//
// Contract (the only hard contract the engine relies on — the two exported functions):
//   lookupCohortDist(leafId, cohort): CohortDist | null
//     - returns a NON-NULL CohortDist for EVERY non-deferred leaf in LEAVES (so the
//       engine never lacks a distribution for a tested, eligible leaf).
//     - returns null ONLY for `deferred` leaves (agility, and muscles without a standard) or an
//       unknown leaf id.
//   methodologyNoteFor(leafId, cohort): MethodologyNote  (always non-null, §5.6)
//
// Each per-dimension builder returns null for leaves it does not own; dispatch picks
// the first non-null, then falls back to a clearly-labeled low-confidence placeholder
// for any known non-deferred leaf a builder missed — so the engine contract holds.

import type { Cohort, CohortDist, LeafId, MethodologyNote } from "../../types";
import { LEAF_BY_ID } from "../capabilityTree";
import { BLEND_K } from "../../constants";
import { makeDistId, firstPartyWeight } from "./_shared";
import { strengthCohortDist } from "./strength";
import { aerobicCohortDist } from "./aerobic";
import { anaerobicCohortDist } from "./anaerobic";
import { powerCohortDist } from "./power";
import { muscularEnduranceCohortDist } from "./bodyweightMovements";
import { mobilityCohortDist } from "./mobility";
import { balanceCohortDist } from "./balance";

// Ordered dispatch: leaf ids are disjoint across builders, so order is irrelevant to
// correctness; kept dimension-grouped for readability.
const BUILDERS: ((leafId: LeafId, cohort: Cohort) => CohortDist | null)[] = [
  strengthCohortDist,
  aerobicCohortDist,
  anaerobicCohortDist,
  powerCohortDist,
  muscularEnduranceCohortDist,
  mobilityCohortDist,
  balanceCohortDist,
];

/**
 * Last-resort fallback so NO eligible (non-deferred) leaf ever returns null even if a
 * dimension builder misses. An intentionally vague Gaussian, clearly labeled
 * low-confidence and seed-only. Should essentially never fire — every non-deferred leaf
 * has a real table — but it guarantees the engine contract.
 */
function fallbackDist(leafId: LeafId, cohort: Cohort): CohortDist {
  const leaf = LEAF_BY_ID[leafId];
  const dim = leaf?.dimension ?? "strength";
  const K = BLEND_K[dim] ?? 100;
  return {
    mean: 1,
    sd: 1,
    lowerIsBetter: false,
    seedSources: [],
    curveProvenance: "seed_population",
    confidenceBasis: leaf?.launchConfidenceCeiling ?? 0.3,
    distributionId: makeDistId(leafId, cohort),
    K,
    nObserved: 0,
    firstPartyWeight: firstPartyWeight(0, K),
    dataSourceLabel: "Generic fallback distribution — no specific seed table for this leaf.",
    assumptions: [
      "FALLBACK: no dimension-specific seed table matched this leaf id; low-confidence placeholder.",
    ],
  };
}

/**
 * §2.2 / §5.2 — the cohort-conditioned distribution of the RAW measure for one leaf.
 * Non-null for every non-deferred leaf; null for deferred or unknown ids.
 */
export function lookupCohortDist(leafId: LeafId, cohort: Cohort): CohortDist | null {
  const leaf = LEAF_BY_ID[leafId];

  // Deferred leaves may legitimately return null — nothing to score them against yet.
  if (leaf?.deferred) return null;

  for (const build of BUILDERS) {
    const d = build(leafId, cohort);
    if (d) return d;
  }

  // Known, non-deferred leaf the dispatch missed → safe fallback (never null).
  if (leaf) return fallbackDist(leafId, cohort);

  // Truly unknown leaf id → null (not a tree leaf).
  return null;
}

/**
 * §5.6 — the human-readable methodology note for a (leaf, cohort). Always non-null.
 * Denormalizes the data-source label, provenance, cold-start note, and documented
 * assumptions from the distribution that backs the percentile.
 */
export function methodologyNoteFor(leafId: LeafId, cohort: Cohort): MethodologyNote {
  const leaf = LEAF_BY_ID[leafId];

  if (leaf?.deferred) {
    return {
      distributionId: makeDistId(leafId, cohort),
      dataSourceLabel: `${leaf.label}: not scored, because the published numbers are too thin.`,
      provenance: "seed_population",
      assumptions: [],
    };
  }

  const dist = lookupCohortDist(leafId, cohort) ?? fallbackDist(leafId, cohort);

  // A lift's note already says who it's compared with.
  const coldStartNote = dist.firstPartyWeight < 0.2 && leaf?.dimension !== "strength"
    ? "Early cohort — backed mostly by seeded population data, not yet Peak's own users; the " +
      "source is labeled and first-party data is weighted in over time (§5.4)."
    : undefined;

  return {
    distributionId: dist.distributionId,
    dataSourceLabel: dist.dataSourceLabel,
    provenance: dist.curveProvenance,
    coldStartNote,
    assumptions: dist.assumptions ?? [],
  };
}
