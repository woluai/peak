// Draws the pictures in src/viz/fit/stills: each lift's figure held at one moment of a rep, and one running. They're files
// so a list of workouts needs no 3D. Run this again when a lift or the figure changes. With `npm run dev` and /views.html
// open, in the browser's console:
//   for (const [name, file] of await (await import("/src/views/stills.ts")).stills()) { … save it as stills/<name>.webp }
import * as THREE from "three";
import { EXERCISE_BY_ID } from "../data/exercises";
import { loadFit } from "../viz/fit/fit";
import { loadGym } from "../viz/fit/gym";
import { LIFTS, buildLift } from "../viz/fit/lifts";
import { liftHeat } from "../viz/fit/muscleFigure";

/** How far through the rep each lift is clearest, 0 stretched to 1 squeezed. */
const AT: Record<string, number> = {
  "barbell-bench-press": 0.55, "incline-bench-press": 0.6, "barbell-back-squat": 0.15, "romanian-deadlift": 0.1, "dumbbell-curl": 0.7, "dumbbell-shoulder-press": 0.8,
  pushup: 0.4, pullup: 0.8, "lat-pulldown": 0.7, "leg-press": 0.4, "leg-extension": 0.8, "machine-chest-press": 0.6, "machine-row": 0.8,
};
const W = 960, H = 768;
/** Two cuts, each a line weight and a scale: one for a card, and one with a heavier line that holds up small. That one is
 *  also drawn small, because a browser shrinking a large picture breaks its lines into dashes. */
const CUTS = [["", 1.4, 1], ["-s", 2.4, 0.4]] as const;

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lean = (deg: number) => new THREE.Quaternion().setFromAxisAngle(v(1), (deg * Math.PI) / 180);

async function draw(id: string, weight: number, scale: number): Promise<Blob> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  const scene = new THREE.Scene(), room = new THREE.Group(), camera = new THREE.PerspectiveCamera(28, W / H, 0.1, 50);
  const fit = await loadFit({ line: "#E4F0F1", weight });
  scene.add(room, fit.figure);
  if (id === "run") {
    const { Hips: { y: hip }, LeftArm: { y: arm } } = fit.joints;
    fit.hands("fist");
    fit.pose(fit.body({
      hips: v(0, hip + 0.04), pelvis: lean(6), chest: lean(13), head: lean(4),
      feet: [v(0.05, hip - 0.36, 0.16), v(-0.05, hip - 0.29, -0.36)], knees: [v(0.05, 0.6, 1), v(-0.05, -0.2, 1)], soles: [lean(-6), lean(75)],
      hands: [v(0.15, arm - 0.22, -0.16), v(-0.1, arm - 0.05, 0.27)], elbows: [v(0.3, 0.1, -1), v(-0.35, -1, -0.2)],
    }));
    fit.heat({ rectusFemoris: 0.8, outerQuad: 0.8, innerQuad: 0.8, hamstrings: 0.7, calves: 1, gluteMax: 0.6 });
    camera.position.set(3.1, 1, 1.5);
    camera.lookAt(0, 0.62, 0);
  } else {
    const [from, at] = LIFTS[id].view;
    const pose = buildLift(id, fit, await loadGym(), room);
    if (id === "barbell-back-squat") room.children[0].visible = false; // the rack would make the figure tiny
    fit.pose(fit.body(pose(AT[id])));
    fit.heat(liftHeat(EXERCISE_BY_ID[id]));
    camera.position.set(...from);
    camera.lookAt(...at);
  }
  renderer.render(scene, camera);
  const still = trimmed(renderer.domElement, scale);
  renderer.dispose();
  renderer.forceContextLoss();
  return new Promise((ok, no) => still.toBlob((b) => (b ? ok(b) : no(new Error(id))), "image/webp", 0.82));
}

/** Without the empty space round it, and at its final size. */
function trimmed(from: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const flat = Object.assign(document.createElement("canvas"), { width: W, height: H }), ctx = flat.getContext("2d")!;
  ctx.drawImage(from, 0, 0);
  const { data } = ctx.getImageData(0, 0, W, H);
  let l = W, t = H, r = 0, b = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 8) {
    const x = ((i - 3) / 4) % W, y = Math.floor((i - 3) / 4 / W);
    l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1);
  }
  const out = Object.assign(document.createElement("canvas"), { width: Math.round((r - l) * scale), height: Math.round((b - t) * scale) });
  const to = out.getContext("2d")!;
  to.imageSmoothingQuality = "high";
  to.drawImage(flat, l, t, r - l, b - t, 0, 0, out.width, out.height);
  return out;
}

export async function stills(): Promise<[name: string, file: Blob][]> {
  const out: [string, Blob][] = [];
  for (const id of ["run", ...Object.keys(LIFTS)]) for (const [cut, weight, scale] of CUTS) out.push([id + cut, await draw(id, weight, scale)]);
  return out;
}
