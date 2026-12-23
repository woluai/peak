// The figure's build: the scanned model redrawn as a slim, plain body with no muscles showing. Its joints stay put, so every
// pose and piece of equipment still fits. Metres, in the figure's own frame at rest: x its left, y up, z ahead.
import * as THREE from 'three'

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const { smoothstep, clamp, lerp } = THREE.MathUtils

// How thick each limb is: at the joint it starts from, halfway, and at the one it ends on.
const LIMBS = { Arm: ['ForeArm', 0.045, 0.037, 0.031], ForeArm: ['Hand', 0.031, 0.031, 0.022], UpLeg: ['Leg', 0.066, 0.056, 0.044], Leg: ['Foot', 0.043, 0.041, 0.027] }
export const limb = (name, t) => { const [, a, b, c] = LIMBS[name]; return t < 0.5 ? lerp(a, b, clamp(t, 0, 1) * 2) : lerp(b, c, clamp(t, 0, 1) * 2 - 1) }
// How wide and how deep the trunk is, of what the model has, by height.
const WIDE = [[0.5, 0.92], [0.6, 0.88], [0.675, 1.02], [0.73, 0.96], [0.81, 0.86], [0.9, 0.86], [0.935, 0.84], [0.96, 0.7], [1, 0.66]]
const DEEP = [[0.5, 0.86], [0.6, 0.86], [0.7, 0.88], [0.8, 0.8], [0.9, 0.82], [1, 0.75]]
const FOOT = v(0.74, 0.84, 0.84) // of the model's
const HEAD = { mid: 1.0925, half: v(0.079, 0.1075, 0.092) }
const HAND = 0.66

const along = (table, x) => {
  const i = table.findIndex(([at]) => at >= x)
  if (i < 1) return (i ? table.at(-1) : table[0])[1]
  const [a, p] = table[i - 1], [b, q] = table[i]
  return lerp(p, q, smoothstep(x, a, b))
}

// Move the mesh's vertices. Each bone says where a vertex would go and its skin weights settle it, so joints stay smooth.
export function reshape(geometry, bones, joints, metre) {
  const P = geometry.attributes.position, S = geometry.attributes.skinIndex, W = geometry.attributes.skinWeight
  const go = bones.map(({ name }) => {
    const side = /^(Left|Right)(.+)$/.exec(name), J = n => joints[side[1] + n]
    if (side && LIMBS[side[2]]) {
      const from = J(side[2]), way = J(LIMBS[side[2]][0]).clone().sub(from), long = way.lengthSq()
      return p => {
        const t = clamp(p.clone().sub(from).dot(way) / long, 0, 1), on = from.clone().addScaledVector(way, t), r = p.distanceTo(on)
        return p.sub(on).multiplyScalar(lerp(r, limb(side[2], t), 0.85) / (r || 1)).add(on)
      }
    }
    if (side?.[2] === 'Hand') return p => p // see tuck
    if (/Foot|Toe/.test(name)) {
      const ankle = J('Foot')
      return p => p.set(ankle.x + (p.x - ankle.x) * FOOT.x, p.y * lerp(FOOT.y, 1, smoothstep(p.y, 0.07, 0.13)), ankle.z + (p.z - ankle.z) * FOOT.z)
    }
    if (/^[Hh]ead/.test(name)) return p => p.setY(p.y - 1.19).divide(v(0.197, 0.21, 0.208)).normalize().multiply(HEAD.half).setY(p.y + HEAD.mid) // an egg, as the model's is
    return p => p.set(p.x * along(WIDE, p.y), p.y, p.z * along(DEEP, p.y))
  })
  // The scanned hands are tucked away inside the ones that take their place.
  const arms = ['Left', 'Right'].map(S => { const wrist = joints[S + 'Hand'], way = wrist.clone().sub(joints[S + 'ForeArm']).normalize(); return { wrist, way, core: wrist.clone().addScaledVector(way, 0.025) } })
  const tuck = (p, was) => {
    const { wrist, way, core } = arms[was.x > 0 ? 0 : 1]
    if (Math.abs(was.x) > 0.3) p.lerp(core, 0.92 * smoothstep(was.clone().sub(wrist).dot(way), -0.012, 0.03))
    return p
  }
  const p = v(), to = v()
  for (let i = 0; i < P.count; i++) {
    to.set(0, 0, 0)
    for (let k = 0; k < 4; k++) {
      const w = W.getComponent(i, k)
      if (w) to.addScaledVector(go[S.getComponent(i, k)](p.fromBufferAttribute(P, i).divideScalar(metre)), w)
    }
    P.setXYZ(i, ...tuck(to, p.fromBufferAttribute(P, i).divideScalar(metre)).multiplyScalar(metre))
  }
}

// ── hands ──
// Each is one smooth shape: a sphere pulled in along its rays until it meets the skin. In the hand's own frame: x the way it
// points, y out of its palm, z toward its thumb, from the middle of the fist.
const bar = (p, a, b, r) => { const ab = b.clone().sub(a); return p.distanceTo(a.clone().addScaledVector(ab, clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1))) - r }
const box = (p, x, y, z, r) => { const q = v(Math.abs(p.x) - x + r, Math.abs(p.y) - y + r, Math.abs(p.z) - z + r); return v(Math.max(q.x, 0), Math.max(q.y, 0), Math.max(q.z, 0)).length() + Math.min(Math.max(q.x, q.y, q.z), 0) - r }
const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
const HANDS = {
  fist: p => melt(melt(box(p, 0.051, 0.046, 0.054, 0.034), bar(p, v(-0.085, -0.018, 0), v(-0.03, -0.01, 0), 0.034), 0.024),
    bar(p, v(-0.026, 0.012, 0.046), v(0.014, 0.041, 0.014), 0.019), 0.007),
  open: p => melt(melt(box(p, 0.068, 0.018, 0.054, 0.0175), bar(p, v(-0.085, -0.014, 0), v(-0.03, -0.004, 0), 0.033), 0.03),
    bar(p, v(-0.03, 0, 0.034), v(0.014, 0, 0.078), 0.0175), 0.016),
}
const shapes = {}
export function handShape(kind) {
  if (shapes[kind]) return shapes[kind]
  const g = new THREE.SphereGeometry(1, 48, 32), P = g.attributes.position, N = g.attributes.normal, skin = HANDS[kind], d = v(), p = v()
  const slope = (q, axis) => { const e = v().setComponent(axis, 5e-4); return skin(q.clone().add(e)) - skin(q.clone().sub(e)) }
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i).normalize()
    let t = 0.13
    for (let k = 0; k < 40; k++) t -= skin(p.copy(d).multiplyScalar(t)) * 0.8
    P.setXYZ(i, ...p.copy(d).multiplyScalar(t))
    N.setXYZ(i, ...v(slope(p, 0), slope(p, 1), slope(p, 2)).normalize())
  }
  return shapes[kind] = g.scale(HAND, HAND, HAND)
}
