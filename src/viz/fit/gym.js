// The equipment the lifts are done on, copied from sportz (public/gym.js @ fit-kit 20ac741). Peak's changes: gym.glb holds
// only the pieces lifts.js uses (scripts/gym.mjs), uncompressed and inlined; and it's painted in flat quiet teals, so the figure leads.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { unpack } from './fit.js'
import glb from './gym.glb?url&inline'

const PAINT = { frame: '#234A57', pad: '#1D414E', steel: '#4A7582', plate: '#2C5A68', rubber: '#234A57' }

// -> { get(name) }: a fresh copy of a piece, in metres, y up, whoever uses it facing +z. A piece's moving parts are its
// children named `<piece>__<part>`, and so are its marks: empty nodes saying where the body goes.
export async function loadGym() {
  const { scene } = await new GLTFLoader().parseAsync(unpack(glb), '')
  const paint = {}
  scene.traverse(o => {
    if (!o.isMesh) return
    o.material = paint[o.material.name] ??= new THREE.MeshBasicMaterial({ color: PAINT[o.material.name] ?? PAINT.frame })
  })
  const pieces = Object.fromEntries(scene.children.map(o => [o.name, o]))
  return { get: name => pieces[name].clone() }
}
