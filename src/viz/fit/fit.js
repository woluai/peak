// The Fit figure: a plain white body for showing exercises, with a heat map over the muscles being worked.
// Copied from sportz (public/fit.js @ 96583a7) for Peak, then restyled here: muscles are clean-edged plates, the light falls in
// drawn steps, a thin line rounds the limbs, and it has eyes and trainers. shape.js gives it its build and hands. loadFit(opts) takes the colours;
// mark() adds a grey "not tested" state and a selection that dims the other muscles. The GLB is uncompressed and inlined, so
// nothing is fetched.
// fit.glb is built by blender/fit_kit.py from a Meshy model on Meshy's rig (Hips, Spine, LeftArm...): 12k triangles, no texture.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import glb from './fit.glb?url&inline'
import { FEET, HEAD, handShape, reshape } from './shape.js'

const V3 = THREE.Vector3, Q = THREE.Quaternion
const v = (x = 0, y = 0, z = 0) => new V3(x, y, z)
const TALL = 1.4 // metres; the sizes below are for a figure this tall
const PALM = 0.05, HOLD = 0.026 // from the wrist to the middle of what a hand holds: along the hand, and out of its palm
const LINE = 0.0045 // the line round the body, metres
const FRONT = v(0, 0, 1), BACK = v(0, 0, -1)

// Each muscle is one or more tapered capsules lying just under the skin of the bind pose: [from, to, radius at from, radius
// at to, facing, cut, cell]. Only skin facing `facing` lights up, so the biceps and triceps can share a bone; `cut` is how
// squarely it has to face it (0: anything on that side, 0.5: within about 60 degrees). Where two muscles meet, the skin goes
// to the one it lies deeper in, with a thin gap between; capsules of one muscle run together unless `cell` tells them apart
// (the rows of the abs). Metres, measured off this model and placed by eye; they're given for the left side (+x) and the
// shader mirrors them. They're places on the model as it came, before shape.js.
const at = (p, x, y, z) => v(p.x + x, p.y + y, p.z + z), mix = (a, b, t) => a.clone().lerp(b, t)
const ARM = v(0.157, 0.881, -0.026), ELBOW = v(0.254, 0.751, -0.038), WRIST = v(0.371, 0.652, 0) // the left arm's joints
const MUSCLES = {
  Chest: {
    upperChest: [[v(0.02, 0.868, 0.085), v(0.125, 0.872, 0.06), 0.026, 0.026, FRONT, 0.1]], // the clavicular head: collarbone to armpit
    midChest: [[v(0.03, 0.832, 0.1), v(0.13, 0.844, 0.06), 0.034, 0.028, FRONT, 0]], // the sternal head
    lowerChest: [[v(0.04, 0.796, 0.1), v(0.115, 0.812, 0.075), 0.034, 0.03, v(0, -0.35, 1), 0]],
  },
  Shoulders: {
    frontDelts: [[at(ARM, 0, 0.015, 0.03), at(ARM, 0.05, -0.055, 0.02), 0.066, 0.036, v(0.2, 0.25, 1), 0.1]],
    sideDelts: [[at(ARM, 0.02, 0.02, 0), at(ARM, 0.062, -0.05, 0), 0.066, 0.036, v(1, 0.6, 0), 0.2]],
    rearDelts: [[at(ARM, 0, 0.015, -0.03), at(ARM, 0.05, -0.055, -0.02), 0.066, 0.036, v(0.2, 0.25, -1), 0.1]],
  },
  Arms: {
    biceps: [[at(mix(ARM, ELBOW, 0.45), 0, 0, 0.02), at(mix(ARM, ELBOW, 0.85), 0, 0, 0.02), 0.055, 0.042, v(0.1, -0.1, 1), 0.1]],
    tricepsLateral: [[at(mix(ARM, ELBOW, 0.45), 0.02, 0.015, -0.02), at(mix(ARM, ELBOW, 0.85), 0.02, 0.015, -0.02), 0.055, 0.04, v(0.75, 0.55, -0.5), 0.15]],
    tricepsLong: [[at(mix(ARM, ELBOW, 0.4), -0.02, -0.015, -0.02), at(mix(ARM, ELBOW, 0.85), -0.02, -0.015, -0.02), 0.055, 0.04, v(-0.5, -0.4, -0.8), 0.1]],
    forearmFlexors: [[mix(ELBOW, WRIST, 0.2), mix(ELBOW, WRIST, 0.6), 0.062, 0.056, v(-0.55, -0.6, 0.5), 0.1]], // the palm's side
    forearmExtensors: [[mix(ELBOW, WRIST, 0.2), mix(ELBOW, WRIST, 0.6), 0.062, 0.056, v(0.55, 0.6, -0.5), 0.1]],
  },
  Core: {
    upperAbs: [[v(0.02, 0.742, 0.1), v(0.03, 0.742, 0.1), 0.026, 0.024, FRONT, 0.2, 1], [v(0.02, 0.7, 0.095), v(0.03, 0.7, 0.095), 0.026, 0.024, FRONT, 0.2, 2]],
    lowerAbs: [[v(0.02, 0.658, 0.09), v(0.03, 0.658, 0.09), 0.026, 0.024, FRONT, 0.2, 1], [v(0.018, 0.618, 0.085), v(0.014, 0.575, 0.08), 0.028, 0.014, FRONT, 0.2, 2]],
    obliques: [[v(0.085, 0.61, 0.045), v(0.1, 0.71, 0.04), 0.038, 0.038, v(1, 0, 0.6), 0.15]],
    serratus: [[v(0.115, 0.76, 0.05), v(0.135, 0.795, 0.04), 0.026, 0.024, v(1, 0, 0.55), 0.3]],
  },
  Back: {
    upperTraps: [[v(0, 0.935, -0.06), v(0.1, 0.915, -0.06), 0.04, 0.02, v(0, 0.4, -1), 0.1]],
    midTraps: [[v(0, 0.878, -0.11), v(0.085, 0.885, -0.11), 0.032, 0.018, BACK, 0.1]],
    lowerTraps: [[v(0, 0.835, -0.115), v(0, 0.745, -0.1), 0.046, 0.012, BACK, 0.1]],
    lats: [[v(0.115, 0.81, -0.095), v(0.055, 0.69, -0.07), 0.058, 0.026, v(0.4, 0, -1), 0.05]],
    lowerBack: [[v(0.018, 0.705, -0.08), v(0.022, 0.635, -0.08), 0.02, 0.03, BACK, 0.1]],
  },
  Legs: {
    gluteMax: [[v(0.055, 0.585, -0.1), v(0.062, 0.545, -0.1), 0.05, 0.05, BACK, 0]],
    gluteMed: [[v(0.1, 0.635, -0.045), v(0.12, 0.605, -0.03), 0.034, 0.03, v(0.8, 0.2, -0.6), 0.25]],
    rectusFemoris: [[v(0.08, 0.54, 0.065), v(0.085, 0.405, 0.055), 0.042, 0.028, FRONT, 0.2]], // the quad down the middle
    outerQuad: [[v(0.13, 0.53, 0.02), v(0.12, 0.395, 0.03), 0.052, 0.036, v(1, 0, 0.3), 0.1]], // vastus lateralis
    innerQuad: [[v(0.045, 0.47, 0.045), v(0.053, 0.385, 0.05), 0.018, 0.034, v(-0.6, 0, 0.8), 0.15]], // vastus medialis, the teardrop
    adductors: [[v(0.03, 0.55, 0.01), v(0.035, 0.46, 0), 0.044, 0.026, v(-1, 0, 0.3), 0.15]],
    hamstrings: [[v(0.08, 0.495, -0.065), v(0.085, 0.385, -0.06), 0.06, 0.046, BACK, 0.15]],
    calves: [[v(0.095, 0.29, -0.085), v(0.095, 0.19, -0.08), 0.058, 0.03, BACK, 0.05]],
    tibialis: [[v(0.1, 0.29, 0.005), v(0.105, 0.18, -0.01), 0.04, 0.024, v(0.3, 0, 1), 0.2]], // the shin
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

// Drawn shading: a lit side, a shaded side and a short soft step between, on the figure and its equipment alike. LIGHT and
// SHADE are the scene's sun and ambient light: the shade is cool, so a white body reads against the teal.
const tone = t => 0.76 * THREE.MathUtils.smoothstep(t, 0.4, 0.56) + 0.24 * THREE.MathUtils.smoothstep(t, 0.6, 0.98) // t: how squarely it faces the light, 0.5 edge on
export const LIGHT = ['#FFF8F1', 1.6], SHADE = ['#CFE6EA', 1.55]
export const TONES = new THREE.DataTexture(Uint8Array.from({ length: 64 }, (_, i) => 255 * tone(i / 63)), 64, 1, THREE.RedFormat)
TONES.magFilter = TONES.minFilter = THREE.LinearFilter
TONES.needsUpdate = true

const GAP = 0.0045 // between two muscles, metres
const EYE = { x: 0.056, y: HEAD.chin + HEAD.tall * 0.42, tall: 0.022, r: 0.021 } // two upright pills: out from the middle, up, half the straight part, radius
const SHOE = 0.122, SOLE = 0.026 * FEET.tall // the height of a trainer's collar and of its sole
function drawn(shader, u, count, metre) {
  Object.assign(shader.uniforms, u)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 broad, was; attribute float crease; varying vec3 vRest, vWas, vBroad; varying float vCrease;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = position / ${metre.toFixed(5)}; vWas = was; vBroad = broad; vCrease = crease;`)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vRest, vWas, vBroad;
      varying float vCrease;
      uniform vec4 capA[${count}], capB[${count}]; // from + radius there, to + radius there
      uniform vec4 capN[${count}]; // facing + cut
      uniform vec2 capM[${count}]; // which muscle, which cell
      uniform vec3 level[${MUSCLE_NAMES.length}]; // heat, not tested, selected
      uniform vec3 ramp[3], ghostColor, plate, shade, shoe, sole, eye;
      uniform float selOn;
      // The muscle under this bit of skin -> (which, how far inside its edge in metres). Edges stay clean because a muscle
      // is one shape cut by its neighbours, never a blend of two.
      vec2 muscleAt(vec3 p, vec3 n) {
        float best = -1., next = -1.; vec2 id = vec2(-1.);
        for (int i = 0; i < ${count}; i++) {
          vec3 a = capA[i].xyz, ab = capB[i].xyz - a;
          float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0., 1.);
          float w = min(mix(capA[i].w, capB[i].w, t) - distance(p, a + ab * t), (dot(n, capN[i].xyz) - capN[i].w) * .05);
          if (w > best) { if (capM[i] != id) next = best; best = w; id = capM[i]; }
          else if (capM[i] != id) next = max(next, w);
        }
        return vec2(id.x, min(min(best, (best - next) * .5 - ${(GAP / 2).toFixed(5)}), p.x - ${(GAP / 2).toFixed(5)}));
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float side = sign(vRest.x), px = length(fwidth(vRest)) * .7;
      vec3 rp = vec3(abs(vRest.x), vRest.yz), rn = normalize(vBroad) * vec3(side, 1., 1.);
      vec2 mus = muscleAt(vec3(abs(vWas.x), vWas.yz), rn); // muscles were measured on the model as it came
      float inside = smoothstep(-px, px, mus.y);
      vec3 lv = mus.x < 0. ? vec3(0.) : level[int(mus.x + .5)];
      vec3 hot = lv.x < .5 ? mix(ramp[0], ramp[1], lv.x * 2.) : mix(ramp[1], ramp[2], lv.x * 2. - 1.);
      float lit = smoothstep(0., .06, lv.x) * (selOn > .5 ? mix(.35, 1., lv.z) : 1.); // with a selection, the rest fade toward the body
      vec3 paint = mix(mix(plate, hot, lit), ghostColor, lv.y * (selOn > .5 && lv.z < .5 ? .45 : .9));
      diffuseColor.rgb = mix(diffuseColor.rgb, paint, inside);
      // trainers: up to the ankle, on a pale sole
      float collar = ${SHOE.toFixed(3)} + .05 * smoothstep(0., .04, rp.z); // the whole foot, whatever its height ahead of the shin
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(sole, shoe, smoothstep(-px, px, rp.y - ${SOLE.toFixed(3)})), smoothstep(px, -px, rp.y - collar));
      // eyes
      vec2 e = vec2(rp.x - ${EYE.x.toFixed(4)}, max(abs(rp.y - ${EYE.y.toFixed(4)}) - ${EYE.tall.toFixed(4)}, 0.));
      diffuseColor.rgb = mix(diffuseColor.rgb, eye, smoothstep(px, -px, length(e) - ${EYE.r.toFixed(4)}) * step(0., rp.z) * step(.3, rn.z));
      // the folds between muscles, in the shade's own colour
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * shade, smoothstep(.02, .32, vCrease));`)
    // worked muscles keep some of their colour in the shade
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hot * lit * inside * (1. - lv.y) * .1;')
}

// Ready the model's surface, once: give it its build (shape.js), light the shape rather than the scan's dents, and note two things for
// the shader: `broad`, which way the body faces there with the bumps ironed out (muscle edges follow it, so they run
// smooth), and `crease`, how deep a fold it sits in. -> bind-space units to a metre.
function survey(geometry, bones, joints) {
  geometry.computeBoundingBox()
  const metre = geometry.boundingBox.max.y / TALL, chin = HEAD.chin * metre
  const P = geometry.attributes.position, index = geometry.index.array
  geometry.setAttribute('was', new THREE.BufferAttribute(Float32Array.from(P.array, x => x / metre), 3))
  reshape(geometry, bones, joints, metre)
  const N = geometry.attributes.normal, ids = new Map(), of = new Uint32Array(P.count) // vertices split along a seam count as one
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`
    if (!ids.has(k)) ids.set(k, ids.size)
    of[i] = ids.get(k)
  }
  const count = ids.size, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), near = Array.from({ length: count }, () => [])
  for (let i = 0; i < P.count; i++) for (let c = 0; c < 3; c++) pos[of[i] * 3 + c] = P.array[i * 3 + c]
  for (let i = 0; i < index.length; i += 3) for (let e = 0; e < 3; e++) { // each edge is met from both its triangles, once each way
    const x = of[index[i + e]], y = of[index[i + (e + 1) % 3]]
    if (x !== y) near[x].push(y)
  }
  // Take the kinks out of the outline without thinning it: ease each vertex toward its neighbours, then back nearly as far.
  // Where it was goes through the same, so the muscles' edges stay clean.
  const old = new Float32Array(count * 3), was = geometry.attributes.was
  for (let i = 0; i < P.count; i++) old.set(was.array.subarray(i * 3, i * 3 + 3), of[i] * 3)
  for (const list of [pos, old]) for (let pass = 0; pass < 12; pass++) {
    const from = list.slice(), by = pass % 2 ? -0.53 : 0.5
    for (let i = 0; i < count; i++) for (let c = 0; c < 3 && near[i].length; c++) {
      let sum = 0
      for (const j of near[i]) sum += from[j * 3 + c]
      list[i * 3 + c] += by * (sum / near[i].length - from[i * 3 + c])
    }
  }
  for (let i = 0; i < P.count; i++) for (let c = 0; c < 3; c++) { P.array[i * 3 + c] = pos[of[i] * 3 + c]; was.array[i * 3 + c] = old[of[i] * 3 + c] }
  geometry.computeVertexNormals()
  for (let i = 0; i < P.count; i++) for (let c = 0; c < 3; c++) nor[of[i] * 3 + c] += N.array[i * 3 + c]
  // Average every vertex with its neighbours, so many times over; `size` numbers each, as directions if it's 3.
  const spread = (from, size, times) => {
    let list = from.slice()
    for (; times--;) {
      const out = list.slice()
      for (let i = 0; i < count; i++) {
        for (const j of near[i]) for (let c = 0; c < size; c++) out[i * size + c] += list[j * size + c]
        const o = i * size, by = size === 3 ? Math.hypot(out[o], out[o + 1], out[o + 2]) || 1 : near[i].length + 1
        for (let c = 0; c < size; c++) out[o + c] /= by
      }
      list = out
    }
    return list
  }
  const skin = spread(nor, 3, 2), broad = spread(nor, 3, 24), fold = new Float32Array(count), head = new THREE.Box3()
  for (let i = 0; i < count; i++) {
    const p = v().fromArray(pos, i * 3), mid = v(), q = v(), n = near[i].length || 1
    let reach = 0
    for (const j of near[i]) { q.fromArray(pos, j * 3); mid.add(q); reach += p.distanceTo(q) }
    fold[i] = mid.divideScalar(n).sub(p).dot(q.fromArray(skin, i * 3)) / (reach / n || 1)
    if (p.y > chin) head.expandByPoint(p)
  }
  const crease = spread(fold, 1, 2), mid = head.getCenter(v()), half = head.getSize(v()).divideScalar(2), n = v()
  const wide = new Float32Array(P.count * 3), deep = new Float32Array(P.count)
  for (let i = 0; i < P.count; i++) {
    const o = of[i] * 3
    if (pos[o + 1] > chin) n.fromArray(pos, o).sub(mid).divide(half).divide(half).normalize() // the head is lit as an egg
    else n.fromArray(skin, o)
    n.toArray(N.array, i * 3)
    wide.set(broad.subarray(o, o + 3), i * 3)
    deep[i] = crease[of[i]]
  }
  geometry.setAttribute('broad', new THREE.BufferAttribute(wide, 3))
  geometry.setAttribute('crease', new THREE.BufferAttribute(deep, 1))
  return { geometry, metre }
}
let surveyed // shared by every figure

// The bytes of a file inlined as a data: URL.
export const unpack = url => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer

// One figure: { figure, joints, heat, pose, aim, reach, body, ribs }.
export async function loadFit(opts = {}) {
  // A new export of fit.glb must have Draco compression off: there is no decoder here.
  const figure = (await new GLTFLoader().parseAsync(unpack(glb), '')).scene
  let mesh
  figure.traverse(o => { if (o.isSkinnedMesh) mesh = o })
  figure.updateMatrixWorld(true)
  const bones = mesh.skeleton.bones

  const { geometry, metre } = surveyed ??= survey(mesh.geometry, bones, Object.fromEntries(bones.map(b => [b.name, b.getWorldPosition(v())])))
  mesh.geometry = geometry

  const caps = Object.values(MUSCLES).flatMap(Object.values).flatMap((list, muscle) => list.map(([a, b, ra, rb, n, cut, cell = 0]) => ({ a, b, ra, rb, n: n.clone().normalize(), cut, muscle, cell })))
  const level = MUSCLE_NAMES.map(() => v()), color = c => ({ value: new THREE.Color(c) }), selOn = { value: 0 }
  const uniforms = {
    capA: { value: caps.map(c => new THREE.Vector4(...c.a, c.ra)) }, capB: { value: caps.map(c => new THREE.Vector4(...c.b, c.rb)) },
    capN: { value: caps.map(c => new THREE.Vector4(...c.n, c.cut)) }, capM: { value: caps.map(c => new THREE.Vector2(c.muscle, c.cell)) },
    level: { value: level }, selOn, ramp: { value: (opts.ramp ?? RAMP).map(c => new THREE.Color(c)) }, ghostColor: color(opts.ghostColor ?? '#bdb8b0'),
    plate: color(opts.plate ?? '#ffffff'), shade: color(opts.shade ?? '#8FB4BE'), shoe: color(opts.shoe ?? '#3F7080'), sole: color(opts.sole ?? '#C9DBDE'), eye: color(opts.line ?? '#15323D'),
  }
  mesh.material = new THREE.MeshToonMaterial({ color: opts.body ?? '#ffffff', gradientMap: TONES })
  mesh.material.onBeforeCompile = s => drawn(s, uniforms, caps.length, metre)

  // A thin line round every limb, so white on white still reads: the body again, a little bigger, seen from inside.
  const ink = new THREE.MeshBasicMaterial({ color: opts.line ?? '#15323D', side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 })
  const line = new THREE.SkinnedMesh(geometry, ink)
  ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${(LINE * metre).toFixed(5)};`) }
  line.bind(mesh.skeleton, mesh.bindMatrix)
  line.frustumCulled = false
  mesh.add(line)

  // The hands: a fist on each wrist, and a flat one for the floor. Placed as the arm rests, then carried by its bone.
  const skin = new THREE.MeshToonMaterial({ color: opts.body ?? '#ffffff', gradientMap: TONES }), hands = { fist: [], open: [] }
  for (const [S, s] of [['Left', 1], ['Right', -1]]) {
    const bone = figure.getObjectByName(S + 'Hand'), wrist = bone.getWorldPosition(v())
    const x = wrist.clone().sub(figure.getObjectByName(S + 'ForeArm').getWorldPosition(v())).normalize()
    const y = v(-s, -1, 0).projectOnPlane(x).normalize(), z = x.clone().cross(y).multiplyScalar(s) // a palm faces in and down at rest, the thumb ahead
    const turn = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(wrist.clone().addScaledVector(x, PALM).addScaledVector(y, z && 0.016))
    for (const kind in hands) {
      const hand = new THREE.Mesh(handShape(kind), skin), edge = new THREE.Mesh(hand.geometry, ink)
      hand.castShadow = true
      hand.add(edge)
      hand.applyMatrix4(bone.matrixWorld.clone().invert().multiply(turn).scale(v(1, 1, s)))
      bone.add(hand)
      hands[kind].push(hand)
    }
  }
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
    // hands('open'): flat, for the floor; 'fist' for everything held.
    hands(kind) { for (const k in hands) for (const h of hands[k]) h.visible = k === kind },
    // heat({ midChest: 1, tricepsLong: 0.4 }): light those muscles, 0 to 1; the rest go white.
    heat(map = {}) { MUSCLE_NAMES.forEach((n, i) => level[i].x = map[n] ?? 0) },
    // mark({ untested: ['gluteMax'], selected: ['lats'] }): grey out muscles with no data; fade all but the selected ones.
    mark({ untested = [], selected = [] } = {}) {
      MUSCLE_NAMES.forEach((n, i) => { level[i].y = untested.includes(n) ? 1 : 0; level[i].z = selected.includes(n) ? 1 : 0 })
      selOn.value = selected.length ? 1 : 0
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
  fit.hands('fist')
  return fit
}
