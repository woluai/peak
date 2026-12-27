// The Fit figure: a line drawing of a body for showing exercises, with the muscles being worked filled in.
// Copied from sportz (public/fit.js @ 96583a7) for Peak, then redrawn here: a slim plain body (shape.js) in a pale outline, see-through
// unless it's given a colour, and muscles as smooth flat patches. mark() adds a "not tested" state and a selection that fades the
// other muscles. The GLB is uncompressed and inlined, so nothing is fetched.
// fit.glb is built by blender/fit_kit.py from a Meshy model on Meshy's rig (Hips, Spine, LeftArm...): 12k triangles, no texture.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import glb from './fit.glb?url&inline'
import { handShape, limb, reshape } from './shape.js'

const V3 = THREE.Vector3, Q = THREE.Quaternion
const v = (x = 0, y = 0, z = 0) => new V3(x, y, z)
const TALL = 1.4 // metres: the model as it came, which every size here is measured on
const PALM = 0.05, HOLD = 0.026 // from the wrist to the middle of what a hand holds: along the hand, and out of its palm
const LINE = 0.0062 // the line round the body, metres
const SHOULDERS = 0.026 // how far in each shoulder is brought
const FRONT = v(0, 0, 1)

// Each muscle is a tapered capsule lying along the skin at rest: [from, to, radius at from, radius at to]. Skin within reach of it is
// the muscle, so every patch has round, even edges, and patches that meet flow into one. Metres, on the left side (+x); the shader
// mirrors them. on() lays one along a limb: how far down it starts and ends, and which way that side of the limb faces.
const LIMB = { // each limb's ends at rest
  Arm: [v(0.157, 0.881, -0.026), v(0.254, 0.751, -0.038)], ForeArm: [v(0.254, 0.751, -0.038), v(0.371, 0.652, 0)],
  UpLeg: [v(0.061, 0.586, -0.013), v(0.091, 0.341, 0.036)], Leg: [v(0.091, 0.341, 0.036), v(0.103, 0.117, -0.041)],
}
const on = (name, t0, t1, face, r0, r1) => {
  const [a, b] = LIMB[name], out = face.clone().projectOnPlane(b.clone().sub(a).normalize()).normalize()
  return [...[t0, t1].map(t => a.clone().lerp(b, t).addScaledVector(out, limb(name, t))), r0, r1]
}
const MUSCLES = {
  upperChest: [v(0.02, 0.872, 0.076), v(0.1, 0.876, 0.05), 0.025, 0.024],
  midChest: [v(0.028, 0.84, 0.092), v(0.112, 0.846, 0.058), 0.027, 0.026],
  lowerChest: [v(0.035, 0.81, 0.097), v(0.102, 0.816, 0.072), 0.023, 0.022],
  frontDelts: on('Arm', 0, 0.3, FRONT, 0.036, 0.022),
  sideDelts: on('Arm', 0, 0.34, v(0.8, 0.6, 0), 0.036, 0.022),
  rearDelts: on('Arm', 0, 0.3, v(0, 0, -1), 0.036, 0.022),
  biceps: on('Arm', 0.48, 0.84, v(0.1, -0.1, 1), 0.035, 0.03),
  tricepsLateral: on('Arm', 0.42, 0.84, v(0.6, 0.45, -0.65), 0.033, 0.028),
  tricepsLong: on('Arm', 0.42, 0.84, v(-0.6, -0.45, -0.65), 0.033, 0.028),
  forearmFlexors: on('ForeArm', 0.14, 0.62, v(-0.55, -0.6, 0.5), 0.032, 0.026), // the palm's side
  forearmExtensors: on('ForeArm', 0.14, 0.62, v(0.55, 0.6, -0.5), 0.032, 0.026),
  upperAbs: [v(0.014, 0.75, 0.092), v(0.018, 0.7, 0.087), 0.028, 0.026],
  lowerAbs: [v(0.018, 0.665, 0.082), v(0.01, 0.605, 0.068), 0.026, 0.018],
  obliques: [v(0.1, 0.625, 0.015), v(0.108, 0.705, 0.012), 0.032, 0.032],
  serratus: [v(0.125, 0.765, 0.04), v(0.137, 0.8, 0.03), 0.02, 0.02],
  upperTraps: [v(0.012, 0.922, -0.055), v(0.095, 0.905, -0.055), 0.026, 0.018],
  midTraps: [v(0, 0.875, -0.1), v(0.07, 0.878, -0.1), 0.026, 0.02],
  lowerTraps: [v(0, 0.835, -0.105), v(0, 0.755, -0.09), 0.034, 0.012],
  lats: [v(0.108, 0.8, -0.08), v(0.05, 0.7, -0.072), 0.046, 0.022],
  lowerBack: [v(0.02, 0.7, -0.072), v(0.022, 0.64, -0.06), 0.02, 0.026],
  gluteMax: [v(0.055, 0.585, -0.08), v(0.066, 0.545, -0.074), 0.045, 0.043],
  gluteMed: [v(0.092, 0.64, -0.045), v(0.11, 0.605, -0.03), 0.027, 0.027],
  rectusFemoris: on('UpLeg', 0.14, 0.82, FRONT, 0.036, 0.026), // the quad down the middle
  outerQuad: on('UpLeg', 0.16, 0.84, v(1, 0, 0.35), 0.038, 0.029), // vastus lateralis
  innerQuad: on('UpLeg', 0.5, 0.88, v(-0.6, 0, 0.8), 0.022, 0.029), // vastus medialis, the teardrop
  adductors: on('UpLeg', 0.1, 0.55, v(-1, 0, 0), 0.034, 0.022),
  hamstrings: on('UpLeg', 0.27, 0.86, v(0, 0, -1), 0.047, 0.035),
  calves: on('Leg', 0.08, 0.5, v(0, 0, -1), 0.037, 0.022),
  tibialis: on('Leg', 0.1, 0.6, v(0.3, 0, 1), 0.024, 0.016), // the shin
}
export const MUSCLE_NAMES = Object.keys(MUSCLES)
const COUNT = MUSCLE_NAMES.length
const RAMP = ['#7E5F58', '#E08564', '#FA8D64'] // how hard a muscle works, low to high

// Fill in the muscles that are on. `u.fill` is each one's colour, and whether it's on.
function drawn(shader, u, metre) {
  Object.assign(shader.uniforms, u)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = position / ${metre.toFixed(5)};`)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vRest;
      uniform vec4 capA[${COUNT}], capB[${COUNT}]; // from + radius there, to + radius there
      uniform vec4 fill[${COUNT}];
      uniform float solid; // whether the body has a colour of its own
      float mark;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 p = vec3(abs(vRest.x), vRest.yz), paint = vec3(0.);
      float reach = 0., share = 0.;
      for (int i = 0; i < ${COUNT}; i++) {
        vec3 a = capA[i].xyz, ab = capB[i].xyz - a;
        float t = clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.);
        float w = fill[i].a * exp(200. * (mix(capA[i].w, capB[i].w, t) - distance(p, a + ab * t)));
        reach += w; // the patches melt together where they meet
        share += w * w * w; paint += fill[i].rgb * w * w * w; // but each keeps its own colour
      }
      float edge = log(max(reach, 1e-30)), px = fwidth(edge) * .7;
      mark = smoothstep(-px, px, edge);
      paint /= max(share, 1e-30);
      diffuseColor.rgb = mix(solid > .5 ? diffuseColor.rgb : paint, paint, mark);`)
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb, 1.) * max(solid, mark);') // nothing drawn, but it hides what's behind
}

// Ready the model's surface, once: give it its build, then iron it smooth. -> bind-space units to a metre.
function survey(geometry, bones, joints) {
  geometry.computeBoundingBox()
  const metre = geometry.boundingBox.max.y / TALL
  const P = geometry.attributes.position, index = geometry.index.array
  reshape(geometry, bones, joints, metre)
  const ids = new Map(), of = new Uint32Array(P.count) // vertices split along a seam count as one
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`
    if (!ids.has(k)) ids.set(k, ids.size)
    of[i] = ids.get(k)
  }
  const count = ids.size, near = Array.from({ length: count }, () => [])
  let pos = new Float32Array(count * 3)
  for (let i = 0; i < P.count; i++) for (let c = 0; c < 3; c++) pos[of[i] * 3 + c] = P.array[i * 3 + c]
  for (let i = 0; i < index.length; i += 3) for (let e = 0; e < 3; e++) { // each edge is met from both its triangles, once each way
    const x = of[index[i + e]], y = of[index[i + (e + 1) % 3]]
    if (x !== y) near[x].push(y)
  }
  // Smooth it without thinning it: ease each vertex toward its neighbours, then back nearly as far.
  for (let pass = 0; pass < 60; pass++) {
    const from = pos, by = pass % 2 ? -0.53 : 0.5
    pos = from.slice()
    for (let i = 0; i < count; i++) for (let c = 0; c < 3 && near[i].length; c++) {
      let sum = 0
      for (const j of near[i]) sum += from[j * 3 + c]
      pos[i * 3 + c] += by * (sum / near[i].length - from[i * 3 + c])
    }
  }
  for (let i = 0; i < P.count; i++) for (let c = 0; c < 3; c++) P.array[i * 3 + c] = pos[of[i] * 3 + c]
  geometry.computeVertexNormals()
  const N = geometry.attributes.normal, nor = new Float32Array(count * 3), n = v() // one normal a place, so the outline has no splits
  for (let i = 0; i < P.count; i++) for (let c = 0; c < 3; c++) nor[of[i] * 3 + c] += N.array[i * 3 + c]
  for (let i = 0; i < P.count; i++) n.fromArray(nor, of[i] * 3).normalize().toArray(N.array, i * 3)
  return { geometry, metre }
}
let surveyed // shared by every figure

// The bytes of a file inlined as a data: URL.
export const unpack = url => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer

// One figure: { figure, joints, heat, mark, hands, pose, aim, reach, body, ribs }. Without opts.body it's see-through.
export async function loadFit(opts = {}) {
  // A new export of fit.glb must have Draco compression off: there is no decoder here.
  const figure = (await new GLTFLoader().parseAsync(unpack(glb), '')).scene
  let mesh
  figure.traverse(o => { if (o.isSkinnedMesh) mesh = o })
  figure.updateMatrixWorld(true)
  const bones = mesh.skeleton.bones, bone = name => bones.find(b => b.name === name)

  const { geometry, metre } = surveyed ??= survey(mesh.geometry, bones, Object.fromEntries(bones.map(b => [b.name, b.getWorldPosition(v())])))
  mesh.geometry = geometry
  for (const [name, s] of [['LeftArm', 1], ['RightArm', -1]]) { // the skin follows its bones in
    const b = bone(name), p = b.getWorldPosition(v())
    b.position.copy(b.parent.worldToLocal(p.setX(p.x - s * SHOULDERS)))
  }
  figure.updateMatrixWorld(true)

  const caps = Object.values(MUSCLES), fill = caps.map(() => new THREE.Vector4()), ramp = (opts.ramp ?? RAMP).map(c => new THREE.Color(c))
  const uniforms = {
    capA: { value: caps.map(([a, , r]) => new THREE.Vector4(...a, r)) }, capB: { value: caps.map(([, b, , r]) => new THREE.Vector4(...b, r)) },
    fill: { value: fill }, solid: { value: opts.body ? 1 : 0 },
  }
  mesh.material = new THREE.MeshBasicMaterial({ color: opts.body ?? '#000000', blending: THREE.NoBlending })
  mesh.material.onBeforeCompile = s => drawn(s, uniforms, metre)

  // The line round every limb: the body again, a little bigger, seen from inside.
  const ink = new THREE.MeshBasicMaterial({ color: opts.line ?? '#C9DDE0', side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 })
  const line = new THREE.SkinnedMesh(geometry, ink)
  ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${(LINE * (opts.weight ?? 1) * metre).toFixed(5)};`) }
  line.bind(mesh.skeleton, mesh.bindMatrix)
  line.frustumCulled = mesh.frustumCulled = false // their bounds are the bind pose's, and it lies down
  mesh.add(line)

  // The hands: a fist on each wrist, and a flat one for the floor. Placed as the arm rests, then carried by its bone.
  const skin = new THREE.MeshBasicMaterial(opts.body ? { color: opts.body } : { color: '#000000', opacity: 0, transparent: true, blending: THREE.NoBlending }), hands = { fist: [], open: [] }
  for (const [S, s] of [['Left', 1], ['Right', -1]]) {
    const wrist = bone(S + 'Hand').getWorldPosition(v()), x = wrist.clone().sub(bone(S + 'ForeArm').getWorldPosition(v())).normalize()
    const y = v(-s, -1, 0).projectOnPlane(x).normalize() // a palm faces in and down at rest, the thumb ahead
    const turn = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(wrist.clone().addScaledVector(x, PALM).addScaledVector(y, 0.016))
    for (const kind in hands) {
      const hand = new THREE.Mesh(handShape(kind), skin)
      hand.add(new THREE.Mesh(hand.geometry, ink))
      hand.applyMatrix4(bone(S + 'Hand').matrixWorld.clone().invert().multiply(turn).scale(v(1, 1, s)))
      bone(S + 'Hand').add(hand)
      hands[kind].push(hand)
    }
  }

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

  let heats = {}, marks = { untested: [], selected: [] }
  const ghost = new THREE.Color(opts.ghostColor ?? '#86A2AB'), plain = new THREE.Color(opts.body ?? '#10303B')
  const paint = () => MUSCLE_NAMES.forEach((name, i) => {
    const h = heats[name] ?? 0, none = marks.untested.includes(name), c = none ? ghost.clone() : h < 0.5 ? ramp[0].clone().lerp(ramp[1], h * 2) : ramp[1].clone().lerp(ramp[2], h * 2 - 1)
    if (marks.selected.length && !marks.selected.includes(name)) c.lerp(plain, 0.6)
    fill[i].set(c.r, c.g, c.b, none || h > 0.03 ? 1 : 0)
  })

  const fit = {
    figure, joints,
    // hands('open'): flat, for the floor; 'fist' for everything held.
    hands(kind) { for (const k in hands) for (const h of hands[k]) h.visible = k === kind },
    // heat({ midChest: 1, tricepsLong: 0.4 }): fill in those muscles, 0 to 1; the rest stay plain.
    heat(map = {}) { heats = map; paint() },
    // mark({ untested: ['gluteMax'], selected: ['lats'] }): grey out muscles with no data; fade all but the selected ones.
    mark({ untested = [], selected = [] } = {}) { marks = { untested, selected }; paint() },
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
  fit.hands('fist')
  return fit
}
