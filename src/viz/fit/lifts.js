// The animated lifts, copied from sportz (public/fit.html @ fit-kit 20ac741) and keyed by Peak's exercise ids. Peak's changes:
// which muscles light up comes from Peak's own attribution (liftHeat in muscleFigure.ts), so it always matches the list on
// the page; and a few views are closer, or turned to face the muscle being worked.
//
// All of this is in the room's frame: metres, y up, the figure facing +z with its left at +x. A lift stands pieces of the gym
// in the room and gives pose(k): what fit.body() needs to put the figure k of the way from the stretched end of a rep (0) to
// the squeezed end (1), moving the pieces' parts to match.
import * as THREE from 'three'

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion
const UP = v(0, 1), DOWN = v(0, -1), AHEAD = v(0, 0, 1), BEHIND = v(0, 0, -1), RAD = Math.PI / 180
const ease = t => t * t * (3 - 2 * t)
const tilt = deg => new Q().setFromAxisAngle(v(1), deg * RAD) // leant forward by so much (back, if negative): -90 lies on its back, head toward -z
const lerp = (a, b, k) => a + (b - a) * k
const both = f => [f(1), f(-1)] // the left side, then the right
const side = (p, s) => v(s * p.x, p.y, p.z) // a place on the left, or (s -1) its mirror on the right
const hold = (at, point, palm) => ({ at, point, palm }) // a hand: where it grips, the way it points, the way its palm faces
const GRIP = 0.25 // each hand on a barbell, out from its middle
const BACK = 0.087 // the hips joint, off a pad the back is on (by eye)

const node = (piece, name) => piece.getObjectByName(`${piece.name}__${name}`) // one of a piece's parts or marks
const spot = (piece, name) => node(piece, name).getWorldPosition(v()) // a mark, in the room
// A mark that rides one of its piece's moving parts: -> where it is now.
const rider = (piece, part, name) => { const o = node(piece, part), p = o.worldToLocal(spot(piece, name)); return () => o.localToWorld(p.clone()) }

// Lengths read off the figure, and `sit`, which needs them.
function measure(fit) {
  const J = fit.joints
  const HIP = J.Hips.y - J.LeftUpLeg.y // the hips joint, over the two the legs turn on
  const SIT = 0.06 + HIP // the hips joint, over a seat (by eye)
  return {
    fit, J, HIP, SIT,
    ANKLE: J.LeftFoot.y, // an ankle, over the floor it stands on
    ARM: J.LeftArm.distanceTo(J.LeftForeArm) + J.LeftForeArm.distanceTo(J.LeftHand),
    // Where the hips go, sat on a seat (its top at `seat`) with the back on a pad through `back` that leans `deg` back from upright.
    sit(seat, back, deg) {
      const up = UP.clone().applyQuaternion(tilt(-deg)), p = back.clone().add(v(0, 0, BACK).applyQuaternion(tilt(-deg)))
      return p.addScaledVector(up, (seat.y + SIT - p.y) / up.y)
    },
  }
}

// A barbell press lying on a bench whose back is `deg` up from flat, the hips at hips(bench). touch: where the bar meets the
// chest, as how far up the body and how far out the skin is there.
function press(put, { fit, J, ANKLE, ARM }, bench, deg, hips, touch) {
  const bar = put('barbell'), body = { hips: hips(put(bench)), pelvis: tilt(deg - 90), head: tilt(deg - 90 + 17 * Math.cos(deg * RAD)) } // chin tucked, eyes on the bar
  const point = v(0, 0.3, -1).normalize(), palm = v(0, 1, 0.3).normalize() // wrists back, so the bar sits on the palms
  const high = fit.ribs(body, J.LeftArm).setX(0).add(v(0, Math.sqrt((ARM * 0.97) ** 2 - (GRIP - J.LeftArm.x) ** 2))).addScaledVector(point, 0.05).addScaledVector(palm, 0.026)
  const low = fit.ribs(body, v(0, touch[0], touch[1] + 0.018))
  const feet = both(s => v(s * 0.15, ANKLE, body.hips.z + 0.33)), knees = both(s => v(s * 0.5, 1, 0.4)), elbows = both(s => v(s * 0.75, -1, 0.55))
  return k => {
    bar.position.lerpVectors(low, high, k)
    return { ...body, feet, knees, elbows, hands: both(s => hold(bar.position.clone().setX(s * GRIP), point, palm)) }
  }
}

// exercise id -> { view: [where from, looking at], hands: 'open' if they lie flat, build(put, measures) -> pose(k) }
export const LIFTS = {
  'barbell-bench-press': { view: [[2.05, 1.5, 2.25], [0, 0.4, 0.1]],
    build: (put, m) => press(put, m, 'bench_flat', 0, b => spot(b, 'seat').add(v(0, BACK, 0.15)), [m.J.LeftArm.y - 0.07, 0.122]) },
  'incline-bench-press': { view: [[2.2, 1.55, 2.4], [0, 0.5, 0.05]],
    build: (put, m) => press(put, m, 'bench_incline', 40, b => m.sit(spot(b, 'seat'), spot(b, 'back'), 50), [m.J.LeftArm.y - 0.018, 0.1]) },

  'barbell-back-squat': { view: [[2.3, 1.3, 3.6], [0, 0.75, -0.2]], build(put, { fit, J, ANKLE }) {
    put('power_rack', 0, 0, -0.75)
    const bar = put('barbell'), feet = both(s => v(s * 0.13, ANKLE, J.LeftFoot.z)), knees = both(s => v(s * 0.5, 0, 1)), elbows = both(s => v(s * 0.3, -1, -0.6))
    return k => {
      const body = { hips: v(0, lerp(0.43, J.Hips.y - 0.005, k), lerp(-0.1, J.Hips.z, k)), pelvis: tilt(lerp(35, 0, k)), chest: tilt(lerp(45, 0, k)), head: tilt(lerp(12, 0, k)), feet, knees, elbows }
      bar.position.copy(fit.ribs(body, v(0, 0.895, -0.12))) // across the shoulders, under the back of the head
      return { ...body, hands: both(s => hold(bar.position.clone().add(v(s * GRIP)), UP.clone().applyQuaternion(body.chest), AHEAD.clone().applyQuaternion(body.chest))) }
    }
  } },
  'romanian-deadlift': { view: [[2.9, 1.1, -2.1], [0, 0.6, 0]], build(put, { fit, J, ANKLE }) {
    const bar = put('barbell'), feet = both(s => v(s * 0.1, ANKLE, J.LeftFoot.z))
    return k => { // its arms are too short to take a bar off the floor, so it stops at the knees
      const body = { hips: v(0, lerp(0.6, J.Hips.y - 0.005, k), lerp(-0.15, J.Hips.z, k)), pelvis: tilt(lerp(62, 0, k)), chest: tilt(lerp(72, 0, k)), head: tilt(lerp(40, 0, k)), feet }
      bar.position.copy(fit.ribs(body, J.LeftArm)).setX(0).add(v(0, -0.31, lerp(0.02, 0.12, k))) // hanging from the shoulders, close to the legs
      return { ...body, hands: both(s => hold(bar.position.clone().add(v(s * GRIP)), DOWN, BEHIND)), elbows: both(s => v(s, 0, -0.3)) }
    }
  } },
  'dumbbell-curl': { view: [[1.7, 1.0, 2.8], [0, 0.7, 0]], build(put, { J, ARM }) {
    const bells = both(() => put('dumbbell')), elbows = both(s => v(s * 0.2, -0.3, -1))
    return k => {
      const a = lerp(0.2, 2.35, k), point = v(0, -Math.cos(a), Math.sin(a)), palm = v(0, Math.sin(a), Math.cos(a)) // the forearm swings up about the elbow, palm up
      const hands = both(s => hold(side(J.LeftArm, s).add(v(s * 0.07, -0.15, 0)).addScaledVector(point, ARM / 2 + 0.045).addScaledVector(palm, 0.026), point, palm))
      hands.forEach((h, i) => bells[i].position.copy(h.at))
      return { hands, elbows }
    }
  } },
  'dumbbell-shoulder-press': { view: [[1.5, 1.15, 3.0], [0, 0.62, 0]], build(put, { fit, J, ANKLE, sit }) {
    const bench = put('bench_upright'), bells = both(() => put('dumbbell'))
    const body = { hips: sit(spot(bench, 'seat'), spot(bench, 'back'), 10), pelvis: tilt(-10), head: tilt(0), knees: both(s => v(s * 0.3, 1, 0.5)), elbows: both(s => v(s, -1, 0.2)) }
    const sh = fit.ribs(body, J.LeftArm), feet = both(s => v(s * 0.13, ANKLE, body.hips.z + 0.3))
    return k => { // out wide: the weights have to clear its head
      const hands = both(s => hold(v(s * (sh.x + 0.17), sh.y + lerp(0.07, 0.3, k), sh.z + 0.05), UP, AHEAD))
      hands.forEach((h, i) => bells[i].position.copy(h.at))
      return { ...body, feet, hands }
    }
  } },
  pushup: { hands: 'open', view: [[2.5, 0.9, 2.0], [0, 0.26, 0.05]], build(put, { fit, J, ANKLE }) {
    put('mat')
    const toes = v(0, 0.185, -0.55), heel = v(0, ANKLE, J.LeftFoot.z) // the ankles: in the room, and on the figure
    const plank = deg => ({ hips: toes.clone().add(J.Hips.clone().sub(heel).applyQuaternion(tilt(deg))), pelvis: tilt(deg), head: tilt(deg - 35),
      feet: both(s => toes.clone().setX(s * 0.07)), soles: both(() => tilt(deg - 25)) })
    const hands = both(s => hold(v(s * 0.22, 0.012, fit.ribs(plank(78), J.LeftArm).z + 0.02), AHEAD, DOWN)), elbows = both(s => v(s, 0.2, -0.7))
    return k => ({ ...plank(lerp(90, 78, k)), hands, elbows })
  } },
  pullup: { view: [[2.2, 1.5, -4.2], [0, 1.0, 0.1]], build(put, { J }) {
    const grip = spot(put('pullup_bar'), 'grip'), hands = both(s => hold(side(grip, s), UP, AHEAD)), elbows = both(s => v(s, -0.6, -0.2))
    return k => ({ hips: v(0, grip.y - lerp(0.46, 0.33, k), J.Hips.z), chest: tilt(lerp(0, -12, k)), head: tilt(lerp(-12, -4, k)), hands, elbows })
  } },
  'lat-pulldown': { view: [[2.5, 1.4, -2.6], [0, 0.72, 0.15]], build(put, { ANKLE, SIT }) {
    const m = put('lat_pulldown'), bar = node(m, 'bar'), top = bar.position.y, grip = rider(m, 'bar', 'grip')
    const hips = spot(m, 'seat').add(v(0, SIT, -0.02)), feet = both(s => v(s * 0.1, ANKLE, 0.3)), knees = both(s => v(s * 0.2, 1, 0.5)), elbows = both(s => v(s, -1, -0.3))
    return k => {
      bar.position.y = top - 0.2 * k
      const g = grip()
      return { hips, pelvis: tilt(-6), chest: tilt(-6 - 8 * k), head: tilt(-10), feet, knees, elbows, hands: both(s => hold(side(g, s), UP, AHEAD)) }
    }
  } },
  'leg-press': { view: [[3.5, 1.2, -0.4], [0, 0.5, 0.35]], build(put, { J, HIP, ANKLE }) {
    const m = put('leg_press'), sled = node(m, 'sled'), home = sled.position.clone(), sole = rider(m, 'sled', 'feet')
    const lie = tilt(-45), foot = tilt(-135), heel = v(0, ANKLE, J.LeftFoot.z).applyQuaternion(foot) // lain back, soles on a plate that faces it
    const hips = spot(m, 'seat').add(v(0, 0.06)).add(v(0, HIP).applyQuaternion(lie)), hands = both(s => v(s * 0.23, 0.31, -0.02)), knees = both(s => v(s * 0.4, 1, 0.3))
    return k => {
      sled.position.copy(home).addScaledVector(v(0, 1, 1).normalize(), 0.16 * k)
      const p = sole()
      return { hips, pelvis: lie, head: tilt(-25), hands, knees, feet: both(s => side(p, s).add(heel)), soles: [foot, foot] }
    }
  } },
  'leg-extension': { view: [[2.3, 1.2, 2.8], [0.1, 0.55, 0.1]], build(put, { J, HIP }) {
    const m = put('leg_extension'), arm = node(m, 'arm'), knee = arm.position.clone(), hands = both(s => side(spot(m, 'grip'), s))
    const hips = v(0, knee.y + HIP, knee.z - J.LeftUpLeg.distanceTo(J.LeftLeg)), knees = both(() => v(0, 1, 0.3)) // the knees at the arm's pivot
    return k => {
      arm.rotation.x = -80 * k * RAD
      const swing = tilt(-80 * k)
      return { hips, pelvis: tilt(-8), head: tilt(0), hands, knees, feet: both(s => v(s * 0.1, -0.237, 0.02).applyQuaternion(swing).add(knee)), soles: [swing, swing] }
    }
  } },
  'machine-chest-press': { view: [[2.2, 1.3, 3.0], [0, 0.65, -0.05]], build(put, { ANKLE, sit }) {
    const m = put('chest_press'), arms = node(m, 'arms'), grip = rider(m, 'arms', 'grip')
    const hips = sit(spot(m, 'seat'), spot(m, 'back'), 0), feet = both(s => v(s * 0.13, ANKLE, hips.z + 0.3)), knees = both(s => v(s * 0.3, 1, 0.5)), elbows = both(s => v(s, -0.4, -0.6))
    return k => {
      arms.rotation.x = -14 * k * RAD
      const g = grip()
      return { hips, feet, knees, elbows, hands: both(s => hold(side(g, s), undefined, DOWN)) }
    }
  } },
  'machine-row': { view: [[2.4, 1.4, -2.5], [0, 0.68, 0.2]], build(put, { ANKLE, SIT }) {
    const m = put('seated_row'), arms = node(m, 'arms'), grip = rider(m, 'arms', 'grip')
    const hips = v(0, spot(m, 'seat').y + SIT, spot(m, 'chest').z - 0.135), feet = both(s => side(spot(m, 'feet'), s).add(v(0, ANKLE))) // chest on its pad, feet on the plate
    const knees = both(s => v(s * 0.3, 1, 0.3)), elbows = both(s => v(s * 0.5, -0.3, -1))
    return k => {
      arms.rotation.x = 21 * k * RAD
      const g = grip()
      return { hips, feet, knees, elbows, hands: both(s => hold(side(g, s), undefined, DOWN)) }
    }
  } },
}

export const hasLift = id => id in LIFTS

// Stand one lift up: its equipment goes into `room`; -> pose(k).
export function buildLift(id, fit, gym, room) {
  const put = (piece, x = 0, y = 0, z = 0) => { const o = gym.get(piece); o.position.set(x, y, z); room.add(o); return o }
  fit.hands(LIFTS[id].hands ?? 'fist')
  return LIFTS[id].build(put, measure(fit))
}

// A rep at a time in seconds: how far it is toward the squeezed end, and how hard the muscles are working just then (0 to 1).
export function rep(time) {
  const t = time % 3.4 // lowering 1.5s, a beat, lifting 1s, a beat
  const down = t < 1.5 ? ease(t / 1.5) : t < 1.7 ? 1 : t < 2.7 ? 1 - ease((t - 1.7) / 1) : 0
  return { k: 1 - down, effort: 0.82 + 0.18 * (t > 1.5 && t < 2.7 ? 1 : down * 0.5) }
}
