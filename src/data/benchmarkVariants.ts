// Peak — the ways to take a strength test (§4.2). A test ranks one lift, but anyone who trains
// its dumbbell or machine version can take it too: the result is converted by how the two lifts
// compare in the standards (distributions/strength.ts), so there is no second set of numbers here.

import type { Equipment, LeafId, Sex } from "../types";
import { sexKey } from "./distributions/_shared";
import { standardFor } from "./distributions/strength";

export type VariantEntryMode = "total" | "perHand";

export type BenchmarkVariant = {
  id: string;                  // stable, e.g. "bench.dumbbell"
  label: string;               // e.g. "Dumbbell"
  equipment: Equipment;
  entry: VariantEntryMode;     // "perHand" → capture UI takes one dumbbell and ×2
  exerciseId: string;          // the lift it is, in the standards
  note?: string;               // shown under the picker
  isStandard?: boolean;
};

export const VARIANTS_BY_LEAF: Record<LeafId, BenchmarkVariant[]> = {
  "strength.bench_1rm": [
    { id: "bench.barbell", label: "Barbell", equipment: "barbell", entry: "total", exerciseId: "barbell-bench-press", isStandard: true },
    { id: "bench.dumbbell", label: "Dumbbell", equipment: "dumbbell", entry: "perHand", exerciseId: "dumbbell-bench-press", note: "Two dumbbells add up to about 84% of a barbell press." },
    { id: "bench.smith", label: "Smith machine", equipment: "machine", entry: "total", exerciseId: "smith-bench-press", note: "People press about 6% less on a Smith machine than with a free bar." },
    { id: "bench.machine", label: "Chest press machine", equipment: "machine", entry: "total", exerciseId: "machine-chest-press", note: "Machines differ, so this is a rough conversion." },
  ],
  "strength.squat_1rm": [
    { id: "squat.barbell_back", label: "Barbell back squat", equipment: "barbell", entry: "total", exerciseId: "barbell-back-squat", isStandard: true },
    { id: "squat.smith", label: "Smith machine", equipment: "machine", entry: "total", exerciseId: "smith-squat", note: "People squat about 9% more on a Smith machine than with a free bar." },
  ],
  "strength.deadlift_1rm": [
    { id: "deadlift.conventional", label: "Conventional", equipment: "barbell", entry: "total", exerciseId: "barbell-deadlift", isStandard: true },
    { id: "deadlift.sumo", label: "Sumo", equipment: "barbell", entry: "total", exerciseId: "sumo-deadlift", note: "Counts the same as a conventional deadlift." },
    { id: "deadlift.trap_bar", label: "Trap / hex bar", equipment: "barbell", entry: "total", exerciseId: "trap-bar-deadlift", note: "People pull about 4% more with a trap bar than with a straight one." },
  ],
  "strength.ohp_1rm": [
    { id: "ohp.barbell", label: "Barbell (strict)", equipment: "barbell", entry: "total", exerciseId: "barbell-overhead-press", isStandard: true },
    { id: "ohp.dumbbell", label: "Dumbbell", equipment: "dumbbell", entry: "perHand", exerciseId: "dumbbell-shoulder-press", note: "Two dumbbells add up to about 93% of a barbell press." },
    { id: "ohp.seated", label: "Seated barbell", equipment: "barbell", entry: "total", exerciseId: "barbell-overhead-press", note: "Counts the same as standing." },
  ],
};

const VARIANT_BY_ID: Record<string, BenchmarkVariant> = Object.fromEntries(
  Object.values(VARIANTS_BY_LEAF).flat().map((v) => [v.id, v]),
);

/** Variants offered for a leaf (empty if the leaf has none — most leaves). */
export function variantsForLeaf(leafId: LeafId): BenchmarkVariant[] {
  return VARIANTS_BY_LEAF[leafId] ?? [];
}

export const variantById = (id: string | undefined): BenchmarkVariant | undefined => (id ? VARIANT_BY_ID[id] : undefined);

/** What a variant's one-rep max is multiplied by to read as the standard lift's. A result without a
 *  variant was the standard lift; one that's no longer offered can't be converted, so it's null. */
export function standardEquivFactor(variantId: string | undefined, sex: Sex): number | null {
  if (!variantId) return 1;
  const v = VARIANT_BY_ID[variantId];
  const standard = v && Object.values(VARIANTS_BY_LEAF).find((list) => list.includes(v))!.find((x) => x.isStandard)!;
  const [mine, its] = [v, standard].map((x) => x && standardFor(x.exerciseId)?.share[sexKey(sex) === "female" ? 1 : 0]);
  return mine && its ? its / (mine * (v.entry === "perHand" ? 2 : 1)) : null;
}
