// Cuts the equipment the animated lifts use out of sportz's gym.glb (fit-kit branch, 82 pieces) into src/viz/fit/gym.glb,
// uncompressed so the app needs no decoder. A lift on a new piece: add its name to KEEP and run this again.
//   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 draco3dgltf
//   git -C ../../../sportz show fit-kit:public/gym.glb > /tmp/gym.glb && node scripts/gym.mjs /tmp/gym.glb
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { prune, weld } from "@gltf-transform/functions";
import draco from "draco3dgltf";

const KEEP = ["bench_flat", "bench_incline", "bench_upright", "barbell", "power_rack", "dumbbell", "mat", "pullup_bar", "lat_pulldown", "leg_press", "leg_extension", "chest_press", "seated_row"];

const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({ "draco3d.decoder": await draco.createDecoderModule() });
const doc = await io.read(process.argv[2]);
const pieces = doc.getRoot().listScenes()[0].listChildren();
const missing = KEEP.filter((k) => !pieces.some((p) => p.getName() === k));
if (missing.length) throw new Error(`Not in the gym: ${missing.join(", ")}`);
for (const p of pieces) {
  if (KEEP.includes(p.getName())) continue;
  const all = [];
  p.traverse((n) => all.push(n));
  all.forEach((n) => n.dispose());
}
doc.getRoot().listExtensionsUsed().forEach((e) => e.dispose());
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }), weld()); // keepLeaves: the empty nodes mark seats and grips
await io.write(new URL("../src/viz/fit/gym.glb", import.meta.url).pathname, doc);
