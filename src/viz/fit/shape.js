// The figure's build: the scanned model reshaped into a bolder toy. Its joints never move, so every pose and piece of
// equipment still fits; the body changes around them. Metres, in the figure's own frame at rest: x its left, y up, z ahead.
import * as THREE from 'three'

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const { smoothstep, clamp, lerp } = THREE.MathUtils

// How thick each limb is, of what the model has: at the joint it starts from, halfway, and at the one it ends on.
const LIMBS = { Arm: ['ForeArm', 1.46, 1.4, 1.24], ForeArm: ['Hand', 1.25, 1.5, 1.2], UpLeg: ['Leg', 1.1, 1.2, 1.12], Leg: ['Foot', 1.14, 1.36, 1.16] }
// How wide the trunk is, by height: hips, a narrow waist, broad lats and chest, a thick neck.
const TRUNK = [[0.5, 1], [0.6, 1], [0.675, 0.9], [0.73, 0.96], [0.81, 1.2], [0.9, 1.2], [0.935, 1.24], [0.96, 1.3], [1, 1.3]]
export const FEET = { wide: 1.24, long: 1.2, tall: 1.16 }
export const HEAD = { chin: 0.985, wide: 0.178, tall: 0.315, deep: 0.172, square: 2.8 } // half as wide and deep; square: 2 is an egg, more is boxier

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
      const [end, a, b, c] = LIMBS[side[2]], from = J(side[2]), way = J(end).clone().sub(from), long = way.lengthSq()
      return p => {
        const t = clamp(p.clone().sub(from).dot(way) / long, 0, 1), on = from.clone().addScaledVector(way, t)
        return p.sub(on).multiplyScalar(t < 0.5 ? lerp(a, b, smoothstep(t, 0, 0.5)) : lerp(b, c, smoothstep(t, 0.5, 1))).add(on)
      }
    }
    if (side?.[2] === 'Hand') return p => p // see tuck
    if (/Foot|Toe/.test(name)) {
      const ankle = J('Foot')
      return p => p.set(ankle.x + (p.x - ankle.x) * FEET.wide, p.y * lerp(FEET.tall, 1, smoothstep(p.y, 0.07, 0.13)), ankle.z + (p.z - ankle.z) * FEET.long)
    }
    if (/^[Hh]ead/.test(name)) return p => {
      const mid = HEAD.chin + HEAD.tall / 2, d = p.clone().setY(p.y - 1.19).divide(v(0.197, 0.21, 0.208)).normalize() // where on the old egg
      const r = (Math.abs(d.x) ** HEAD.square + Math.abs(d.y) ** HEAD.square + Math.abs(d.z) ** HEAD.square) ** (-1 / HEAD.square)
      return p.set(d.x * r * HEAD.wide, mid + d.y * r * HEAD.tall / 2, d.z * r * HEAD.deep)
    }
    return p => p.set(p.x * along(TRUNK, p.y), p.y, p.z * (p.z > 0 ? 1 + 0.06 * smoothstep(p.y, 0.76, 0.84) : 1) * (p.y > 0.93 ? along(TRUNK, p.y) : 1))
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
  return shapes[kind] = g
}
