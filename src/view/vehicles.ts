import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { axlePositions, halfWheelTrack, indicatorBeat, type DriveFrame, type Gear } from '../sim/vehicle'
import { reflectSky } from './sky'
import { glowPoints } from './night'

// Shaped car models (backlog B-89): an extruded side profile with wheel arches and rounded
// edges, a glass greenhouse, bumpers, mirrors, plates and wheels that roll and steer.
// Every type keeps the sim's footprint (1.8 m × 4.4 m) so contacts and sight lines still match.

export type BodyType = 'hatchback' | 'sedan' | 'estate' | 'suv'
export const bodyTypes: BodyType[] = ['hatchback', 'sedan', 'estate', 'suv']

const width = 1.8, wheelRadius = 0.33, archRadius = 0.41

/** Side profiles as [z, y] points, front (−z) first. `cabin` is the window line from cowl to boot. */
const profiles: Record<BodyType, {lift: number, body: number[][], cabin: number[][]}> = {
  hatchback: {lift: 0, body: [[-2.2, 0.3], [-2.24, 0.55], [-2.16, 0.74], [-1.25, 0.9], [-0.92, 0.96], [1.95, 1.0], [2.18, 0.96], [2.22, 0.55], [2.18, 0.3]],
    cabin: [[-0.92, 0.96], [-0.18, 1.44], [1.18, 1.45], [1.95, 1.0]]},
  sedan: {lift: 0, body: [[-2.2, 0.3], [-2.24, 0.55], [-2.16, 0.74], [-1.3, 0.88], [-0.95, 0.94], [1.5, 1.0], [2.12, 0.98], [2.22, 0.58], [2.18, 0.3]],
    cabin: [[-0.95, 0.94], [-0.15, 1.42], [0.8, 1.43], [1.5, 1.0]]},
  estate: {lift: 0.02, body: [[-2.2, 0.3], [-2.24, 0.55], [-2.16, 0.74], [-1.28, 0.9], [-0.94, 0.96], [2.0, 1.0], [2.2, 0.97], [2.22, 0.55], [2.18, 0.3]],
    cabin: [[-0.94, 0.96], [-0.18, 1.44], [1.85, 1.43], [2.02, 1.0]]},
  suv: {lift: 0.1, body: [[-2.2, 0.32], [-2.24, 0.62], [-2.17, 0.86], [-1.2, 1.0], [-0.9, 1.06], [2.0, 1.1], [2.2, 1.06], [2.22, 0.6], [2.18, 0.32]],
    cabin: [[-0.9, 1.06], [-0.22, 1.58], [1.62, 1.58], [2.02, 1.12]]},
}

/** Maps a shape drawn in (z, y) and extruded along its depth onto the car's x axis. */
function sideways(geometry: T.BufferGeometry, depth: number) {
  geometry.rotateY(-Math.PI / 2)
  geometry.translate(depth / 2, 0, 0)
  return geometry
}

function bodyGeometry(type: BodyType) {
  const {lift, body} = profiles[type]
  const shape = new T.Shape()
  shape.moveTo(body[0][0], body[0][1] + lift)
  for (const [z, y] of body.slice(1)) shape.lineTo(z, y + lift)
  // Along the bottom from the rear back to the front, cutting the two wheel arches.
  const [rearAxle, frontAxle] = [axlePositions[1], axlePositions[0]]
  const sill = body[0][1] + lift
  for (const axle of [rearAxle, frontAxle]) {
    shape.lineTo(axle + archRadius, sill)
    shape.absarc(axle, wheelRadius + lift * 0.5, archRadius, 0, Math.PI, false)
    shape.lineTo(axle - archRadius, sill)
  }
  shape.closePath()
  const bevel = 0.07, depth = width - 2 * bevel
  const geometry = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.05, bevelSegments: 2, curveSegments: 8})
  geometry.translate(0, 0, bevel)
  return sideways(geometry, width)
}

function cabinShape(points: number[][], lift: number) {
  const shape = new T.Shape()
  shape.moveTo(points[0][0], points[0][1] + lift - 0.02)
  for (const [z, y] of points.slice(1)) shape.lineTo(z, y + lift)
  shape.lineTo(points[points.length - 1][0], points[0][1] + lift - 0.02)
  shape.closePath()
  return shape
}

function glassGeometry(type: BodyType) {
  const {lift, cabin} = profiles[type]
  const depth = 1.5
  const geometry = new T.ExtrudeGeometry(cabinShape(cabin, lift), {depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1})
  return sideways(geometry, depth)
}

/** Roof skin, pillars and window frames in body colour. */
function roofGeometry(type: BodyType) {
  const {lift, cabin} = profiles[type]
  const [front, top0, top1, rear] = cabin
  const parts: T.BufferGeometry[] = []
  const roof = new T.BoxGeometry(1.54, 0.06, top1[0] - top0[0] + 0.12)
  roof.translate(0, (top0[1] + top1[1]) / 2 + lift + 0.01, (top0[0] + top1[0]) / 2)
  parts.push(roof)
  // A- and C-pillars along the glass edges, B-pillar in the middle.
  for (const side of [-1, 1]) {
    for (const [a, b] of [[front, top0], [top1, rear]]) {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      const pillar = new T.BoxGeometry(0.07, 0.07, length)
      pillar.rotateX(-Math.atan2(b[1] - a[1], b[0] - a[0]))
      pillar.translate(side * 0.75, (a[1] + b[1]) / 2 + lift, (a[0] + b[0]) / 2)
      parts.push(pillar)
    }
    const middle = (top0[0] + top1[0]) / 2 - 0.15
    const height = top0[1] - front[1]
    const post = new T.BoxGeometry(0.06, height, 0.1)
    post.translate(side * 0.76, front[1] + lift + height / 2, middle)
    parts.push(post)
  }
  return mergeGeometries(parts.map(part => part.toNonIndexed()))
}

/** Bumpers, sills, grille and mirrors in dark plastic. */
function trimGeometry(type: BodyType) {
  const {lift, body, cabin} = profiles[type]
  const parts: T.BufferGeometry[] = []
  const add = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const box = new T.BoxGeometry(w, h, d)
    box.translate(x, y + lift, z)
    parts.push(box.toNonIndexed())
  }
  add(1.78, 0.2, 0.12, 0, 0.38, body[0][0] - 0.05)
  add(1.78, 0.2, 0.12, 0, 0.38, body[body.length - 1][0] + 0.06)
  add(0.8, 0.12, 0.04, 0, 0.6, body[1][0] + 0.02)
  for (const side of [-1, 1]) {
    add(0.04, 0.08, 2.0, side * 0.9, 0.36, 0)
    // Door mirrors just behind the A-pillar foot.
    add(0.2, 0.12, 0.08, side * 0.98, cabin[0][1] + 0.08, cabin[0][0] + 0.22)
  }
  return mergeGeometries(parts)
}

// Anchor each lit face just outside the 5 cm bevel of the body. The backs
// extend into the housing so there is no gap when viewed from the side.
const lampX = 0.57
// Give the rear cluster enough height to cover more than one row of
// samples at the following distance in the Peltotie brake-light exercise.
const tailHeight = 0.26
export function lampAnchors(type: BodyType) {
  const {lift, body} = profiles[type]
  return {y:0.72 + lift, front:body[1][0] - 0.055, rear:body[body.length - 2][0] + 0.055}
}

function lampShapes(type: BodyType) {
  const {front,rear,y} = lampAnchors(type)
  const {lift,cabin,body} = profiles[type]
  const sides = [-1,1]
  const pair = (z:number, height:number, depth:number) => sides.map(side =>
    new T.BoxGeometry(0.36,height,depth).translate(side*lampX,y,z))
  // Wrap the rear lenses onto the boot lip. A face pointing straight back
  // can disappear between pixels when the replay camera is directly above.
  const [lipZ,lipY] = body[body.length-3]
  const caps = (x:number,w:number) => sides.map(side =>
    new T.BoxGeometry(w,0.07,0.18).translate(side*x,lipY+lift+0.04,lipZ-0.045))
  const indicator = (side:number) => mergeGeometries([
    new T.BoxGeometry(0.16,0.15,0.25).translate(side*0.83,y,front+0.125),
    new T.BoxGeometry(0.16,0.15,0.25).translate(side*0.83,y,rear-0.125),
  ])
  // Follow the rear window slope, which differs most between the estate and sedan.
  const [roofZ,roofY] = cabin[2], [baseZ,baseY] = cabin[3]
  const tilt = Math.atan2(baseZ-roofZ,roofY-baseY)
  const high = new T.BoxGeometry(0.55,0.09,0.035).rotateX(-tilt)
  high.translate(0,baseY+lift+(roofY-baseY)*0.78+0.04*Math.sin(tilt),
    baseZ+(roofZ-baseZ)*0.78+0.04*Math.cos(tilt))
  return {
    head:mergeGeometries(pair(front+0.09,0.14,0.18)),
    tail:mergeGeometries(pair(rear-0.09,tailHeight,0.18)),
    brakes:mergeGeometries([...pair(rear,tailHeight,0.024),...caps(lampX,0.36),high]),
    reverse:mergeGeometries([...caps(0.28,0.19),...sides.map(side =>
      new T.BoxGeometry(0.19,0.14,0.14).translate(side*0.28,y+0.06,rear-0.06))]),
    left:indicator(-1),right:indicator(1),
  }
}

function plateGeometry(type: BodyType) {
  const {lift, body} = profiles[type]
  const parts: T.BufferGeometry[] = []
  for (const front of [true, false]) {
    const plate = new T.PlaneGeometry(0.52, 0.12)
    if (front) plate.rotateY(Math.PI)
    plate.translate(0, 0.5 + lift, front ? body[1][0] - 0.04 : body[body.length - 2][0] + 0.07)
    parts.push(plate)
  }
  return mergeGeometries(parts)
}

let plateMaterial: T.MeshStandardMaterial | undefined
/** A generic Finnish-style plate: white with a blue EU band and a made-up number. */
function plate() {
  if (plateMaterial) return plateMaterial
  plateMaterial = new T.MeshStandardMaterial({color: 0xffffff, roughness: 0.5})
  if (typeof document === 'undefined') return plateMaterial
  const canvas = document.createElement('canvas')
  canvas.width = 208
  canvas.height = 48
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#f4f4f0'
  ctx.fillRect(0, 0, 208, 48)
  ctx.fillStyle = '#1d4fa3'
  ctx.fillRect(0, 0, 22, 48)
  ctx.strokeStyle = '#111'
  ctx.lineWidth = 3
  ctx.strokeRect(1.5, 1.5, 205, 45)
  ctx.fillStyle = '#111'
  ctx.font = 'bold 36px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ABC-123', 116, 26)
  plateMaterial.map = new T.CanvasTexture(canvas)
  plateMaterial.map.colorSpace = T.SRGBColorSpace
  return plateMaterial
}

const shapes = new Map<BodyType, ReturnType<typeof buildShapes>>()
function buildShapes(type: BodyType) {
  return {body: bodyGeometry(type), roof: roofGeometry(type), glass: glassGeometry(type), trim: trimGeometry(type),
    ...lampShapes(type), plates: plateGeometry(type)}
}

// One tyre-and-rim shape with vertex colours, shared by every wheel of every car.
const wheelShape = (() => {
  const tyre = new T.CylinderGeometry(wheelRadius, wheelRadius, 0.21, 18).toNonIndexed()
  const rim = new T.CylinderGeometry(0.2, 0.2, 0.215, 10).toNonIndexed()
  const hub = new T.CylinderGeometry(0.06, 0.06, 0.22, 6).toNonIndexed()
  const paint = (geometry: T.BufferGeometry, hex: number) => {
    const colour = new T.Color(hex), count = geometry.getAttribute('position').count
    geometry.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count}, () => [colour.r, colour.g, colour.b]).flat(), 3))
    return geometry
  }
  const merged = mergeGeometries([paint(tyre, 0x1c1f21), paint(rim, 0x9aa1a5), paint(hub, 0x55595c)])
  merged.rotateZ(Math.PI / 2)
  return merged
})()
const wheelMaterial = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.6, metalness: 0.2})
const trimMaterial = new T.MeshStandardMaterial({color: 0x24292c, roughness: 0.7})
export const glassMaterial = reflectSky(new T.MeshStandardMaterial({color: 0x1d2a31, roughness: 0.06, metalness: 0.2}))
const paints = new Map<number, T.MeshStandardMaterial>()
export function paintMaterial(color: number) {
  if (!paints.has(color)) paints.set(color, reflectSky(new T.MeshStandardMaterial({color, roughness: 0.32, metalness: 0.25})))
  return paints.get(color)!
}

const amberLens = new T.MeshBasicMaterial({color:0xffae24})
// Keep the illuminated red distinct from the housing under filmic tone mapping.
const redLens = new T.MeshBasicMaterial({color:0xff3020, toneMapped:false})
const whiteLens = new T.MeshBasicMaterial({color:0xfffdf4})

export function carModel(color: number, type: BodyType, headLamp: T.Material, tailLamp: T.Material) {
  if (!shapes.has(type)) shapes.set(type, buildShapes(type))
  const shape = shapes.get(type)!
  const group = new T.Group()
  const mesh = (geometry: T.BufferGeometry, material: T.Material, cast = true) => {
    const part = new T.Mesh(geometry, material)
    part.castShadow = cast
    part.receiveShadow = true
    group.add(part)
    return part
  }
  const body = mesh(shape.body, paintMaterial(color))
  mesh(shape.roof, paintMaterial(color))
  mesh(shape.glass, glassMaterial)
  mesh(shape.trim, trimMaterial)
  mesh(shape.head, headLamp, false)
  mesh(shape.tail, tailLamp, false)
  const brakes = mesh(shape.brakes, redLens, false)
  const reverse = mesh(shape.reverse, whiteLens, false)
  const left = mesh(shape.left, amberLens, false), right = mesh(shape.right, amberLens, false)
  brakes.visible = reverse.visible = left.visible = right.visible = false
  mesh(shape.plates, plate(), false)
  // Lamp glows after dark (B-91): dipped headlights in front, tail lights behind.
  const {front,rear,y} = lampAnchors(type)
  group.add(glowPoints([-1, 1].flatMap(side => [
    {x: side*lampX, y, z: front-0.02, color: 0xfff1d0},
    {x: side*lampX, y, z: rear+0.02, color: 0x8a0c06},
  ]), 0.8))
  const wheels = axlePositions.flatMap(z => [-1, 1].map(side => {
    const pivot = new T.Group()
    pivot.position.set(side * (halfWheelTrack + 0.02), wheelRadius + profiles[type].lift * 0.5, z)
    const wheel = new T.Mesh(wheelShape, wheelMaterial)
    wheel.castShadow = true
    pivot.add(wheel)
    group.add(pivot)
    return {pivot, wheel, front: z < 0}
  }))
  // Wheels follow how the model moved since it was last drawn: roll with the distance and
  // steer with the turn rate (closes the wheels part of B-63). Mirrors redraw with no motion.
  const last = new T.Vector3(), now = new T.Vector3(), forward = new T.Vector3()
  let lastYaw = 0, primed = false, steer = 0
  body.onBeforeRender = () => {
    now.setFromMatrixPosition(group.matrixWorld)
    const yaw = group.rotation.y
    if (primed) {
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw))
      const moved = now.clone().sub(last)
      const distance = moved.dot(forward)
      if (moved.lengthSq() > 25) steer = 0
      else if (Math.abs(distance) > 0.002) {
        const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw))
        steer = T.MathUtils.clamp(Math.atan(2.67 * turn / distance), -0.6, 0.6)
        for (const {wheel} of wheels) wheel.rotation.x -= distance / wheelRadius
      }
      for (const {pivot, front} of wheels) pivot.rotation.y = front ? steer : 0
    }
    last.copy(now)
    lastYaw = yaw
    primed = true
  }
  return Object.assign(group,{brakes,reverse,left,right})
}

type LightFrame = Pick<DriveFrame,'tick'|'signal'|'hazardsSince'> & {brake:number,gear?:Gear}

// Use only the requested frame. Seeking backwards and opening an older
// recording must work without having rendered the preceding pedal inputs.
export function updateLearnerLights(car:ReturnType<typeof carModel>, frame:LightFrame) {
  const blink = indicatorBeat(frame) % 2 === 0
  car.left.visible = blink && (frame.hazardsSince != null || frame.signal === 'left')
  car.right.visible = blink && (frame.hazardsSince != null || frame.signal === 'right')
  // Smoothed pedal pressure tails off toward zero after a release.
  car.brakes.visible = frame.brake > 0.05
  car.reverse.visible = frame.gear === 'R'
}

/**
 * The driver's own car seen from the seat (B-94): bonnet, A-pillars, roof header and dashboard
 * top, built around the driver's eye (origin, looking along −z) on the left of the car.
 */
export function cabinFrame(color: number) {
  const frame = new T.Group()
  const interior = new T.MeshStandardMaterial({color: 0x2a2e31, roughness: 0.8})
  const dash = new T.MeshStandardMaterial({color: 0x1c1f21, roughness: 0.9})
  const toCentre = 0.34
  const base = {y: -0.5, z: -0.95}, top = {y: 0.24, z: -0.3}
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const part = new T.Mesh(geometry, material)
    frame.add(part)
    return part
  }
  for (const side of [-1, 1]) {
    const x = toCentre + side * 0.74
    const length = Math.hypot(top.y - base.y, top.z - base.z)
    const pillar = new T.BoxGeometry(0.07, 0.05, length)
    pillar.rotateX(Math.atan2(top.y - base.y, -(top.z - base.z)))
    pillar.translate(x, (base.y + top.y) / 2, (base.z + top.z) / 2)
    add(pillar, interior)
  }
  const header = new T.BoxGeometry(1.6, 0.1, 0.5)
  header.translate(toCentre, top.y + 0.04, top.z + 0.18)
  add(header, interior)
  const dashTop = new T.BoxGeometry(1.6, 0.05, 0.55)
  dashTop.translate(toCentre, base.y - 0.04, base.z + 0.3)
  add(dashTop, dash)
  // The bonnet falls gently away from the windscreen; its edge shows the car's front corners.
  const bonnet = new T.Shape()
  bonnet.moveTo(-0.8, 0)
  bonnet.lineTo(0.8, 0)
  bonnet.lineTo(0.74, 0.92)
  bonnet.quadraticCurveTo(0, 1.0, -0.74, 0.92)
  bonnet.closePath()
  const panel = new T.ShapeGeometry(bonnet, 6)
  panel.rotateX(-Math.PI / 2 - 0.2)
  panel.translate(toCentre, base.y - 0.03, base.z - 0.02)
  add(panel, paintMaterial(color))
  frame.traverse(part => { part.castShadow = false })
  return frame
}
