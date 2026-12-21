// Types for gym.js (plain JS copied from sportz).
import type { Object3D } from "three";

export type Gym = { get(name: string): Object3D };
export function loadGym(): Promise<Gym>;
