// Peak — shared pure math helpers. No React, no side effects, trivially testable.
// The single home for small numeric utilities that were previously copy-pasted across
// the engine, components, and screens.

import { EPLEY_DIVISOR } from "../constants";

/**
 * Epley estimated 1RM from a weight × reps set — the ONE canonical formula, used for both
 * scoring (per-set inference) and UI display. A 1-rep (or 0-rep) set returns its own weight.
 */
export function est1RM(weightKg: number, reps: number): number {
  return reps > 1 ? weightKg * (1 + reps / EPLEY_DIVISOR) : weightKg;
}

/** Round to one decimal place. */
export const round1 = (v: number): number => Math.round(v * 10) / 10;
