// Types for lifts.js (plain JS copied from sportz). Only what Peak calls is typed.
import type { Object3D } from "three";
import type { Fit } from "./fit";
import type { Gym } from "./gym";

type Vec = [number, number, number];
export const LIFTS: Record<string, { view: [from: Vec, at: Vec] }>;
export function hasLift(exerciseId: string): boolean;
export function buildLift(exerciseId: string, fit: Fit, gym: Gym, room: Object3D): (k: number) => object;
export function rep(seconds: number): { k: number; effort: number };
