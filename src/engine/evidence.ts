// What logged training already proves about a test, so a stat moves with training and
// not only with a formal test. PURE given (sessions, asOf).
//
//   reps    the best single set of a max-rep move is a floor on the max
//   runs    a run of 3 km or more implies a 5 km time (Riegel: t2 = t1 · (d2/d1)^1.06)
//   lifts   the best set of a barbell lift implies a one-rep max (Epley)
//
// Lifts are for display only: the same sets already score each muscle, so counting them
// again as a one-rep max would weigh them twice.

import type { LeafId, Session } from "../types";
import { LEAF_BY_ID, LEAVES } from "../data/capabilityTree";
import { est1RM } from "./math";
import { cardioOf } from "./sessionDetail";

export type Evidence = { value: number; at: string; setIds: string[] }; // value in the leaf's unit

const REPS_LEAF: Record<string, LeafId> = {
  pushup: "muscular_endurance.pushups_max",
  pullup: "muscular_endurance.pullups_max",
};
const LIFT_LEAF: Record<string, LeafId> = Object.fromEntries(
  LEAVES.filter((l) => l.dimension === "strength" && l.kind === "direct").flatMap((l) => l.contributingExerciseIds.map((id) => [id, l.id])),
);
const RUN_LEAF = "aerobic.5k";
const RUN_KM = 5;
const MIN_RUN_KM = 3; // shorter runs say little about 5 km
const MAX_1RM_REPS = 10; // Epley drifts beyond ten reps

const DAY_MS = 86_400_000;

/** Every claim a session makes about a test. */
function claims(s: Session): { leafId: LeafId; value: number; setIds: string[] }[] {
  const out: { leafId: LeafId; value: number; setIds: string[] }[] = [];
  for (const e of s.entries) {
    const reps = REPS_LEAF[e.exerciseId];
    const lift = LIFT_LEAF[e.exerciseId];
    for (const set of e.sets) {
      if (set.reps <= 0) continue;
      if (reps) out.push({ leafId: reps, value: set.reps, setIds: [set.id] });
      const kg = set.weight?.value ?? 0;
      if (lift && kg > 0 && set.reps <= MAX_1RM_REPS) out.push({ leafId: lift, value: est1RM(kg, set.reps), setIds: [set.id] });
    }
  }
  const ran = s.activity === "run" || (!s.activity && /\b(run|jog)/i.test(s.title));
  for (const c of cardioOf(s)) {
    if (!(c.exerciseId ? c.exerciseId === "run" : ran)) continue;
    if (c.km >= MIN_RUN_KM && c.min > 0) out.push({ leafId: RUN_LEAF, value: c.min * 60 * (RUN_KM / c.km) ** 1.06, setIds: [c.id] });
  }
  return out;
}

/**
 * The best evidence per test from the leaf's recent window. With nothing recent, the
 * last session that said anything stands, so an old result goes stale instead of vanishing.
 */
export function loggedEvidence(sessions: Session[], asOf: string): Record<LeafId, Evidence> {
  const byLeaf = new Map<LeafId, Evidence[]>();
  for (const s of sessions) {
    if (s.createdAt > asOf) continue;
    for (const { leafId, ...c } of claims(s)) {
      const list = byLeaf.get(leafId);
      const ev = { ...c, at: s.createdAt };
      if (list) list.push(ev);
      else byLeaf.set(leafId, [ev]);
    }
  }
  const out: Record<LeafId, Evidence> = {};
  for (const [leafId, all] of byLeaf) {
    const lowerIsBetter = leafId === RUN_LEAF;
    const since = new Date(Date.parse(asOf) - LEAF_BY_ID[leafId].staleAfterDays * DAY_MS).toISOString();
    const last = all.reduce((a, b) => (b.at > a.at ? b : a)).at;
    const recent = all.filter((e) => e.at >= since);
    const pool = recent.length ? recent : all.filter((e) => e.at === last);
    out[leafId] = pool.reduce((a, b) => ((lowerIsBetter ? b.value < a.value : b.value > a.value) ? b : a));
  }
  return out;
}
