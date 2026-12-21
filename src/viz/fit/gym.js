// The equipment the lifts are done on, copied from sportz (public/gym.js @ fit-kit 20ac741). Peak's changes: gym.glb holds
// only the pieces lifts.js uses (scripts/gym.mjs), uncompressed and inlined; and the metal is pale teal, to show on the panel.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { TONES, unpack } from './fit.js'
import glb from './gym.glb?url&inline'

const PAINT = { frame: '#5F8390', pad: '#2C5A68', steel: '#A9C2C8', plate: '#3F6370', rubber: '#28505E' }

// -> { get(name) }: a fresh copy of a piece, in metres, y up, whoever uses it facing +z. A piece's moving parts are its
// children named `<piece>__<part>`, and so are its marks: empty nodes saying where the body goes.
export async function loadGym() {
  const { scene } = await new GLTFLoader().parseAsync(unpack(glb), '')
  const toon = {}
  scene.traverse(o => {
    if (!o.isMesh) return
    o.material = toon[o.material.name] ??= new THREE.MeshToonMaterial({ color: PAINT[o.material.name] ?? PAINT.frame, gradientMap: TONES })
    o.castShadow = o.receiveShadow = true
  })
  const pieces = Object.fromEntries(scene.children.map(o => [o.name, o]))
  return { get: name => pieces[name].clone() }
}
