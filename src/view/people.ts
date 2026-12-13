import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Rounded pedestrians with varied clothes, skin tones and hair (backlog B-90). The rig keeps the
// old box figure's joints (hips at 0.88 m, shoulders at 1.35 m) and its `limbs` handles, so every
// scene animates them as before; knees and elbows now follow the swing (walk part of B-63).

const skins = [0xf1c7a5, 0xe0ac87, 0xc68e6a, 0x9c6748, 0x6e4631, 0xf5d3bc]
const hairs = [0x2a1f19, 0x5a3b24, 0x8a6a42, 0xc9a66b, 0x1b1b1d, 0x9a9a98]
// Finnish streets: dark and muted coats, a few brighter jackets.
const coats = [0x2c3138, 0x3f4a5a, 0x5b4636, 0x6b6f72, 0x24403a, 0x8a2f2b, 0x2d5b86, 0xb7a68a]
const trousers = [0x2b3a52, 0x1f2124, 0x4a4d52, 0x3a3226, 0x55606e]
const hats = [0x8c2b2b, 0x23384f, 0x3c3c3c, 0xd0c7b4]
const shoe = 0x1f1d1c

const material = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.85})
let made = 0

function coloured(geometry: T.BufferGeometry, hex: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const shape = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).scale(sx, sy, sz).translate(x, y, z)
  const colour = new T.Color(hex), count = shape.getAttribute('position').count
  shape.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count}, () => [colour.r, colour.g, colour.b]).flat(), 3))
  shape.deleteAttribute('uv')
  return shape
}

const torsoShape = new T.CapsuleGeometry(0.16, 0.36, 4, 10)
const headShape = new T.SphereGeometry(0.105, 12, 8)
const thighShape = new T.CapsuleGeometry(0.075, 0.3, 3, 8)
const shinShape = new T.CapsuleGeometry(0.06, 0.3, 3, 8)
const armShape = new T.CapsuleGeometry(0.052, 0.22, 3, 8)
const handShape = new T.SphereGeometry(0.048, 8, 6)
const shoeShape = new T.BoxGeometry(0.1, 0.08, 0.24)

function mesh(parent: T.Object3D, parts: T.BufferGeometry[]) {
  const part = new T.Mesh(mergeGeometries(parts), material)
  part.castShadow = true
  part.receiveShadow = true
  parent.add(part)
  return part
}

/**
 * A pedestrian facing −z. A given coat colour is kept as it is (high-visibility vests, the dark
 * night walker in the visibility lessons, children's coats); without one the clothes vary.
 */
export function personModel(coat?: number, sleeve?: number) {
  const n = made++
  const varied = coat === undefined
  const body = coat ?? coats[n % coats.length]
  const arms = sleeve ?? body
  const skin = skins[(n * 5 + 2) % skins.length]
  const legs = varied ? trousers[(n * 3 + 1) % trousers.length] : 0x354858
  const person = new T.Group()
  const top: T.BufferGeometry[] = [
    coloured(torsoShape, body, 0, 1.17, 0, 1.12, 1, 0.72),
    coloured(headShape, skin, 0, 1.6, 0, 1, 1.12, 1),
  ]
  // Every third varied walker wears a beanie; the rest show their hair.
  if (varied && n % 3 === 1) top.push(coloured(headShape, hats[n % hats.length], 0, 1.665, 0.005, 1.06, 0.62, 1.06))
  else top.push(coloured(headShape, varied ? hairs[(n * 7) % hairs.length] : 0x42464a, 0, 1.64, 0.02, 1.05, 0.75, 1.05))
  const torso = mesh(person, top)
  const limbs = [-1, 1].map(side => {
    const hip = new T.Group(), shoulder = new T.Group(), knee = new T.Group(), elbow = new T.Group()
    hip.position.set(side * 0.095, 0.88, 0)
    shoulder.position.set(side * 0.215, 1.35, 0)
    mesh(hip, [coloured(thighShape, legs, 0, -0.2, 0)])
    knee.position.y = -0.42
    mesh(knee, [coloured(shinShape, legs, 0, -0.19, 0), coloured(shoeShape, shoe, 0, -0.4, -0.045)])
    hip.add(knee)
    mesh(shoulder, [coloured(armShape, arms, 0, -0.14, 0)])
    elbow.position.y = -0.29
    mesh(elbow, [coloured(armShape, arms, 0, -0.12, 0, 0.92, 0.95, 0.92), coloured(handShape, skin, 0, -0.27, 0)])
    shoulder.add(elbow)
    person.add(hip, shoulder)
    return {hip, shoulder, side, knee, elbow}
  })
  // Knees bend while a leg swings back and elbows stay slightly bent, whatever drives the hips.
  torso.onBeforeRender = () => {
    for (const {hip, shoulder, knee, elbow} of limbs) {
      knee.rotation.x = -Math.max(0, -hip.rotation.x) * 1.4 - 0.04
      elbow.rotation.x = 0.18 + Math.max(0, shoulder.rotation.x) * 0.6
    }
  }
  return {person, limbs: limbs.map(({hip, shoulder, side}) => ({hip, shoulder, side}))}
}
