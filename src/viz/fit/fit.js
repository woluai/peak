// The Fit figure: a plain white body for showing exercises, with a heat map over the muscles being worked.
// Copied from sportz (public/fit.js @ 96583a7) for Peak. Peak's changes: loadFit(opts) takes the body colour, the heat ramp,
// the heat glow and rim strength (DESIGN.md: no glow), a grey "not tested" state and a selection that dims the other muscles
// (mark()); the GLB is resolved by Vite and the Draco decoder matches the installed three.
// fit.glb is built by blender/fit_kit.py from a Meshy model on Meshy's rig (Hips, Spine, LeftArm...): 12k triangles, no texture.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'

const V3 = THREE.Vector3, Q = THREE.Quaternion
const v = (x = 0, y = 0, z = 0) => new V3(x, y, z)
const TALL = 1.4 // metres; the sizes below are for a figure this tall
const PALM = 0.05, HOLD = 0.026 // from the wrist to the middle of what a hand holds: along the hand, and out of its palm
const FRONT = v(0, 0, 1), BACK = v(0, 0, -1)

// Each muscle is one or more capsules lying just under the skin of the bind pose: [from, to, radius, facing, cut]. Only skin
// facing `facing` lights up, so the biceps and triceps can share a bone; `cut` is how squarely it has to face it (0: anything
// on that side, 0.5: within about 60 degrees), for telling a shoulder's three heads apart. Metres, measured off this model
// and placed by eye; they're given for the left side (+x) and the shader mirrors them.
const at = (p, x, y, z) => v(p.x + x, p.y + y, p.z + z), mix = (a, b, t) => a.clone().lerp(b, t)
const ARM = v(0.157, 0.881, -0.026), ELBOW = v(0.254, 0.751, -0.038), WRIST = v(0.371, 0.652, 0) // the left arm's joints
const MUSCLES = {
  Chest: {
    upperChest: [[v(0.03, 0.872, 0.085), v(0.125, 0.868, 0.07), 0.048, FRONT]], // the clavicular head: collarbone to armpit
    midChest: [[v(0.03, 0.826, 0.105), v(0.125, 0.832, 0.07), 0.048, FRONT]], // the sternal head
    lowerChest: [[v(0.035, 0.782, 0.105), v(0.115, 0.795, 0.075), 0.044, FRONT]],
  },
  Shoulders: {
    frontDelts: [[at(ARM, 0.005, 0, 0.03), at(ARM, 0.03, -0.03, 0.03), 0.07, v(0.25, 0.2, 1), 0.45]],
    sideDelts: [[at(ARM, 0.02, 0.01, 0), at(ARM, 0.045, -0.035, 0), 0.075, v(1, 0.45, 0), 0.5]],
    rearDelts: [[at(ARM, 0.005, 0, -0.03), at(ARM, 0.03, -0.03, -0.03), 0.07, v(0.25, 0.2, -1), 0.45]],
  },
  Arms: {
    biceps: [[at(mix(ARM, ELBOW, 0.4), 0, 0, 0.02), at(mix(ARM, ELBOW, 0.85), 0, 0, 0.02), 0.075, v(0.2, 0, 1), 0.3]],
    tricepsLateral: [[at(mix(ARM, ELBOW, 0.3), 0.02, 0.015, -0.02), at(mix(ARM, ELBOW, 0.75), 0.02, 0.015, -0.02), 0.07, v(0.75, 0.5, -0.7), 0.5]],
    tricepsLong: [[at(mix(ARM, ELBOW, 0.3), -0.02, -0.015, -0.02), at(mix(ARM, ELBOW, 0.85), -0.02, -0.015, -0.02), 0.07, v(-0.6, -0.45, -0.8), 0.45]],
    forearmFlexors: [[mix(ELBOW, WRIST, 0.12), mix(ELBOW, WRIST, 0.75), 0.085, v(-0.55, -0.6, 0.5), 0.25]], // the palm's side
    forearmExtensors: [[mix(ELBOW, WRIST, 0.12), mix(ELBOW, WRIST, 0.75), 0.085, v(0.55, 0.6, -0.5), 0.25]],
  },
  Core: {
    upperAbs: [[v(0, 0.7, 0.09), v(0, 0.755, 0.1), 0.05, FRONT]],
    lowerAbs: [[v(0, 0.6, 0.085), v(0, 0.655, 0.09), 0.05, FRONT]],
    obliques: [[v(0.085, 0.61, 0.045), v(0.095, 0.72, 0.05), 0.045, v(1, 0, 0.5), 0.25]],
    serratus: [[v(0.115, 0.745, 0.06), v(0.135, 0.8, 0.045), 0.032, v(1, 0, 0.55), 0.35]],
  },
  Back: {
    upperTraps: [[v(0, 0.935, -0.07), v(0.1, 0.905, -0.07), 0.05, v(0, 0.6, -1), 0.2]],
    midTraps: [[v(0, 0.875, -0.11), v(0.07, 0.87, -0.115), 0.04, BACK]],
    lowerTraps: [[v(0, 0.83, -0.115), v(0, 0.775, -0.105), 0.04, BACK]],
    lats: [[v(0.115, 0.82, -0.105), v(0.075, 0.7, -0.07), 0.065, v(0.4, 0, -1), 0.15]],
    lowerBack: [[v(0, 0.63, -0.08), v(0, 0.72, -0.07), 0.05, BACK]],
  },
  Legs: {
    gluteMax: [[v(0.055, 0.585, -0.1), v(0.06, 0.545, -0.1), 0.065, BACK]],
    gluteMed: [[v(0.1, 0.63, -0.045), v(0.115, 0.6, -0.03), 0.045, v(0.8, 0.2, -0.6), 0.3]],
    rectusFemoris: [[v(0.075, 0.54, 0.065), v(0.085, 0.4, 0.055), 0.05, FRONT, 0.45]], // the quad down the middle
    outerQuad: [[v(0.125, 0.53, 0.02), v(0.125, 0.4, 0.02), 0.05, v(1, 0, 0.35), 0.45]], // vastus lateralis
    innerQuad: [[v(0.045, 0.43, 0.045), v(0.05, 0.375, 0.045), 0.042, v(-0.6, 0, 0.8), 0.35]], // vastus medialis, the teardrop
    adductors: [[v(0.03, 0.555, 0), v(0.035, 0.46, 0), 0.045, v(-1, 0, 0), 0.4]],
    hamstrings: [[v(0.08, 0.51, -0.065), v(0.085, 0.39, -0.06), 0.065, BACK, 0.3]],
    calves: [[v(0.095, 0.29, -0.085), v(0.095, 0.19, -0.08), 0.06, BACK, 0.2]],
    tibialis: [[v(0.1, 0.29, 0.005), v(0.105, 0.17, -0.01), 0.04, v(0.3, 0, 1), 0.4]], // the shin
  },
}
// { Chest: ['upperChest', ...], ... } for a picker, and every muscle's name in one list.
export const MUSCLE_GROUPS = Object.fromEntries(Object.entries(MUSCLES).map(([g, ms]) => [g, Object.keys(ms)]))
export const MUSCLE_NAMES = Object.values(MUSCLE_GROUPS).flat()
// Heat, low to high: the body's white, then these. HEAT_CSS is the same ramp for a legend.
const RAMP = ['#ffd84d', '#ff8a1f', '#ee2f2a']
export const HEAT_CSS = `linear-gradient(90deg, #f6f5f2, ${RAMP.join(', ')})`
export const heatColor = h => { // the color a muscle at this level shows at its middle
  const [a, b, c] = RAMP.map(x => new THREE.Color(x))
  return '#' + (h < 0.5 ? a.lerp(b, h * 2) : b.lerp(c, h * 2 - 1)).getHexString()
}

// Soft toy shading and a rim light; the heat goes on under the lighting. TONES is how much of a light skin takes as it turns
// away from it (first) to facing it (last): a ramp rather than the Doll's two flat tones, since white needs it to show the
// muscles. What's left in the shade is the scene's ambient light, so make that cool.
export const TONES = new THREE.DataTexture(new Uint8Array([0, 0, 0, 20, 90, 160, 220, 255]), 8, 1, THREE.RedFormat)
TONES.magFilter = TONES.minFilter = THREE.LinearFilter
TONES.needsUpdate = true
const RIM = 0.12
function heated(shader, u, count, opts = {}) {
  Object.assign(shader.uniforms, u)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRest, vRestN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vRestN = normal;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vRest, vRestN;
      uniform vec4 capA[${count}], capB[${count}]; // from + radius, to + which muscle
      uniform vec4 capN[${count}]; // facing + cut
      uniform vec3 ramp[3];
      uniform float heat[${MUSCLE_NAMES.length}], ghost[${MUSCLE_NAMES.length}], sel[${MUSCLE_NAMES.length}];
      uniform float selOn;
      uniform vec3 ghostColor;
      float gAt, sAt; // set by heatAt(): how much of a not-tested muscle, and of a selected one, is here
      float heatAt() {
        vec3 p = vec3(abs(vRest.x), vRest.yz), n = normalize(vRestN);
        n.x *= sign(vRest.x);
        float h = 0.; gAt = 0.; sAt = 0.;
        for (int i = 0; i < ${count}; i++) {
          vec3 a = capA[i].xyz, ab = capB[i].xyz - a;
          float d = distance(p, a + ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0., 1.)) / capA[i].w;
          float facing = dot(capN[i].xyz, capN[i].xyz) > 0. ? smoothstep(capN[i].w - .28, capN[i].w + .28, dot(n, capN[i].xyz)) : 1.;
          float w = facing * (1. - smoothstep(.45, 1., d));
          int m = int(capB[i].w);
          h = max(h, heat[m] * w); gAt = max(gAt, ghost[m] * w); sAt = max(sAt, sel[m] * w);
        }
        return h;
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float h = heatAt();
      vec3 hot = h < .5 ? mix(ramp[0], ramp[1], h * 2.) : mix(ramp[1], ramp[2], h * 2. - 1.);
      float k = smoothstep(0., .22, h);
      if (selOn > .5) k *= mix(.35, 1., smoothstep(0., .22, sAt)); // the rest fade toward the body
      diffuseColor.rgb = mix(diffuseColor.rgb, hot, k);
      diffuseColor.rgb = mix(diffuseColor.rgb, ghostColor, smoothstep(0., .22, gAt) * (selOn > .5 && sAt < .1 ? .45 : .9));`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += hot * h * ${(opts.glow ?? .18).toFixed(2)} + ${(opts.rim ?? RIM).toFixed(2)} * pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);`)
}

// One figure: { figure, joints, heat, pose, aim, reach, body, ribs }.
export async function loadFit(opts = {}) {
  // ponytail: Draco decoder from the CDN for the mock gallery; re-export fit.glb uncompressed before the desktop build (no network).
  const draco = new DRACOLoader().setDecoderPath(`https://cdn.jsdelivr.net/npm/three@0.${THREE.REVISION}.0/examples/jsm/libs/draco/gltf/`)
  const figure = (await new GLTFLoader().setDRACOLoader(draco).loadAsync(new URL('./fit.glb', import.meta.url).href)).scene
  let mesh
  figure.traverse(o => { if (o.isSkinnedMesh) mesh = o })
  figure.updateMatrixWorld(true)
  const bones = mesh.skeleton.bones

  // The muscles, in the mesh's own bind space (whatever its units).
  mesh.geometry.computeBoundingBox()
  const m = mesh.geometry.boundingBox.max.y / TALL // bind-space units to a metre
  const caps = Object.values(MUSCLES).flatMap(Object.values).flatMap((list, muscle) => list.map(([a, b, r, n, cut = 0.17]) => ({ a, b, r, n, cut, muscle })))
  const levels = new Float32Array(MUSCLE_NAMES.length), ghost = new Float32Array(MUSCLE_NAMES.length), sel = new Float32Array(MUSCLE_NAMES.length)
  const uniforms = {
    capA: { value: caps.map(c => new THREE.Vector4(c.a.x * m, c.a.y * m, c.a.z * m, c.r * m)) },
    capB: { value: caps.map(c => new THREE.Vector4(c.b.x * m, c.b.y * m, c.b.z * m, c.muscle)) },
    capN: { value: caps.map(c => new THREE.Vector4(...(c.n?.clone().normalize() ?? v()), c.cut)) },
    ramp: { value: (opts.ramp ?? RAMP).map(c => new THREE.Color(c)) }, heat: { value: levels },
    ghost: { value: ghost }, sel: { value: sel }, selOn: { value: 0 }, ghostColor: { value: new THREE.Color(opts.ghostColor ?? '#bdb8b0') },
  }
  mesh.material = new THREE.MeshToonMaterial({ color: opts.body ?? '#ffffff', gradientMap: TONES })
  mesh.material.onBeforeCompile = s => heated(s, uniforms, caps.length, opts)
  mesh.frustumCulled = false // its bounds are the bind pose's, and it lies down
  mesh.castShadow = true

  // Posing. Everything here is in the figure's own frame: x its left, y up, z the way it faces; metres.
  const rest = bones.map(b => ({ name: b.name, parent: bones.indexOf(b.parent), local: b.quaternion.clone(),
    world: b.getWorldQuaternion(new Q()), pos: b.getWorldPosition(v()) }))
  const root = bones[0].parent.getWorldQuaternion(new Q())
  const joints = Object.fromEntries(rest.map(r => [r.name, r.pos]))
  const along = {} // the way each limb bone points at rest: toward its child
  for (const r of rest) if (rest[r.parent] && !(rest[r.parent].name in along)) along[rest[r.parent].name] = r.pos.clone().sub(rest[r.parent].pos).normalize()
  for (const s of ['Left', 'Right']) along[s + 'Hand'] = along[s + 'ForeArm']

  const span = (a, b) => joints[a].distanceTo(joints[b])
  const upper = span('LeftArm', 'LeftForeArm'), fore = span('LeftForeArm', 'LeftHand'), thigh = span('LeftUpLeg', 'LeftLeg'), shin = span('LeftLeg', 'LeftFoot')
  // Where the spine's bend (the chest's turn from the pelvis) leaves a place on the ribcage, in the figure's frame.
  const ribs = (bend, p) => joints.Spine02.clone()
    .add(joints.Spine01.clone().sub(joints.Spine02).applyQuaternion(new Q().slerp(bend, 1 / 3)))
    .add(joints.Spine.clone().sub(joints.Spine01).applyQuaternion(new Q().slerp(bend, 2 / 3)))
    .add(p.clone().sub(joints.Spine).applyQuaternion(bend))

  const fit = {
    figure, joints,
    // heat({ midChest: 1, tricepsLong: 0.4 }): light those muscles, 0 to 1; the rest go white.
    heat(map = {}) { MUSCLE_NAMES.forEach((n, i) => levels[i] = map[n] ?? 0) },
    // mark({ untested: ['gluteMax'], selected: ['lats'] }): grey out muscles with no data; fade all but the selected ones.
    mark({ untested = [], selected = [] } = {}) {
      MUSCLE_NAMES.forEach((n, i) => { ghost[i] = untested.includes(n) ? 1 : 0; sel[i] = selected.includes(n) ? 1 : 0 })
      uniforms.selOn.value = selected.length ? 1 : 0
    },
    // pose({ LeftArm: turn, ... }, k): each turn takes that bone from how it rests to how it should sit, whatever its parents
    // are doing; bones left out hang off their parents as they rest. k eases toward it (1: at once).
    pose(turns = {}, k = 1) {
      const world = []
      rest.forEach((r, i) => {
        const up = world[r.parent] ?? root
        world[i] = turns[r.name] ? turns[r.name].clone().multiply(r.world) : up.clone().multiply(r.local)
        bones[i].quaternion.slerp(up.clone().invert().multiply(world[i]), k)
      })
    },
    // The turn that points a bone along `dir`, with the side that faces `side` at rest (its front, unless given) facing `toward`.
    aim(name, dir, toward, side = FRONT) {
      const d = dir.clone().normalize(), q = new Q().setFromUnitVectors(along[name], d)
      if (!toward) return q
      const from = side.clone().applyQuaternion(q).projectOnPlane(d).normalize(), to = toward.clone().projectOnPlane(d).normalize()
      const angle = Math.atan2(from.clone().cross(to).dot(d), from.dot(to))
      return new Q().setFromAxisAngle(d, angle).multiply(q)
    },
    // Two-bone reach from `from` to `to` with limbs a and b long: where the middle joint goes, bulging toward `pole`.
    reach(from, to, a, b, pole) {
      const d = to.clone().sub(from), L = Math.min(Math.max(d.length(), Math.abs(a - b) + 1e-4), (a + b) * 0.995)
      d.normalize()
      const x = (a * a - b * b + L * L) / (2 * L), out = pole.clone().projectOnPlane(d).normalize()
      return from.clone().addScaledVector(d, x).addScaledVector(out, Math.sqrt(Math.max(a * a - x * x, 0)))
    },
    // Stand the figure in the room and pose all of it: -> the turns for pose(). Everything given is in the room's frame
    // (metres, y up), and what's left out rests. hips: where its Hips joint goes. pelvis, chest, head: how each is turned
    // from standing facing +z (the spine bends between pelvis and chest). hands: [left, right], each where it grips, or
    // { at, point, palm } to also say which way the hand points and its palm faces. feet: [left, right] ankles; soles: how
    // each foot is turned, flat on the floor unless given. elbows, knees: the way each bulges.
    body({ hips = joints.Hips, pelvis = new Q(), chest = pelvis, head = chest, hands = [], elbows = [], feet = [], knees = [], soles = [] } = {}) {
      figure.quaternion.copy(pelvis)
      figure.position.copy(hips).sub(joints.Hips.clone().applyQuaternion(pelvis))
      const back = pelvis.clone().invert(), way = d => d.clone().applyQuaternion(back), here = p => way(p.clone().sub(figure.position))
      const bend = back.clone().multiply(chest)
      const turns = { Spine02: new Q().slerp(bend, 1 / 3), Spine01: new Q().slerp(bend, 2 / 3), Spine: bend, Head: back.clone().multiply(head) }
      ;[['Left', 1], ['Right', -1]].forEach(([S, s], i) => {
        if (hands[i]) {
          const { at = hands[i], point, palm } = hands[i]
          const along = point && way(point).normalize(), face = palm && way(palm).normalize(), inner = v(-s, -1, 0) // a palm faces in and down at rest
          const shoulder = ribs(bend, joints[S + 'Arm']), wrist = here(at)
          if (along) wrist.addScaledVector(along, -PALM)
          if (face) wrist.addScaledVector(face, -HOLD)
          const elbow = fit.reach(shoulder, wrist, upper, along ? fore : fore + PALM, elbows[i] ? way(elbows[i]) : v(s, -0.6, -0.6))
          const lower = wrist.clone().sub(elbow)
          turns[S + 'Arm'] = fit.aim(S + 'Arm', elbow.clone().sub(shoulder), lower) // biceps toward the forearm, as an elbow bends
          turns[S + 'ForeArm'] = fit.aim(S + 'ForeArm', lower, face, inner)
          turns[S + 'Hand'] = fit.aim(S + 'Hand', along ?? lower, face, inner)
        }
        if (feet[i]) {
          const hip = joints[S + 'UpLeg'], ankle = here(feet[i]), pole = knees[i] ? way(knees[i]) : v(s * 0.2, 0, 1)
          const knee = fit.reach(hip, ankle, thigh, shin, pole)
          turns[S + 'UpLeg'] = fit.aim(S + 'UpLeg', knee.clone().sub(hip), pole)
          turns[S + 'Leg'] = fit.aim(S + 'Leg', ankle.clone().sub(knee), pole)
          turns[S + 'Foot'] = back.clone().multiply(soles[i] ?? new Q())
        }
      })
      return turns
    },
    // Where a place on the ribcage (given on the bind pose: a shoulder joint, the skin of the chest) is in the room, for a
    // figure stood as body() would stand it.
    ribs: ({ hips = joints.Hips, pelvis = new Q(), chest = pelvis }, p) =>
      ribs(pelvis.clone().invert().multiply(chest), p).sub(joints.Hips).applyQuaternion(pelvis).add(hips),
  }
  return fit
}
