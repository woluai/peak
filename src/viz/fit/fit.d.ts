// Types for fit.js (plain JS copied from sportz). Only what Peak calls is typed.
import type { Object3D, Quaternion, Vector3 } from "three";

export type FitOpts = { body?: string; plate?: string; ramp?: [string, string, string]; ghostColor?: string; shade?: string; shoe?: string; sole?: string; line?: string };

export type Fit = {
  figure: Object3D;
  joints: Record<string, Vector3>;
  hands(kind: "fist" | "open"): void;
  heat(map: Record<string, number>): void;
  mark(m: { untested?: string[]; selected?: string[] }): void;
  pose(turns: Record<string, Quaternion>, k?: number): void;
  body(stance?: object): Record<string, Quaternion>;
};

export const MUSCLE_NAMES: string[];
export const LIGHT: [color: string, intensity: number], SHADE: [color: string, intensity: number];
export function loadFit(opts?: FitOpts): Promise<Fit>;
