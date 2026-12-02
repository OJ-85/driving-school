import * as T from 'three'
import { turnRoads, junctionNetwork } from '../content/road-scenarios'
import { junctionSign } from './junction-sign'

const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
function tube(parent: T.Group, a: T.Vector3, b: T.Vector3, radius: number, color: number) {
  const delta = b.clone().sub(a)
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, delta.length(), 8), new T.MeshStandardMaterial({ color }))
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.quaternion.setFromUnitVectors(point(0, 1, 0), delta.normalize())
  mesh.castShadow = true
  parent.add(mesh)
}

function bicycle() {
  const bike = new T.Group()
  const blue = 0x377cab, dark = 0x283335
  const rear = point(0, 0.35, 0.56), front = point(0, 0.35, -0.56)
  const crank = point(0, 0.39, 0.03), seat = point(0, 0.95, 0.23), stem = point(0, 0.91, -0.43)
  for (const axle of [front, rear]) {
    const wheel = new T.Mesh(new T.TorusGeometry(0.32, 0.035, 6, 24), new T.MeshStandardMaterial({ color: dark }))
    wheel.position.copy(axle)
    wheel.rotation.y = Math.PI / 2
    bike.add(wheel)
    for (let i = 0; i < 4; i++) {
      const spoke = point(0, 0.30 * Math.cos(i * Math.PI / 4), 0.30 * Math.sin(i * Math.PI / 4))
      tube(bike, axle.clone().sub(spoke), axle.clone().add(spoke), 0.009, 0xa2acae)
    }
  }
  for (const [a,b] of [[rear,seat],[rear,crank],[crank,seat],[seat,stem],[crank,stem],[stem,front]]) tube(bike,a,b,0.034,blue)
  tube(bike, point(-0.25,1,-0.46), point(0.25,1,-0.46), 0.028, dark)
  tube(bike, seat, point(0,1.4,-0.01), 0.15, blue)
  for (const side of [-1, 1]) {
    tube(bike, point(side*0.12,1.38,-0.01), point(side*0.21,1,-0.46), 0.06, blue)
  }
  const head = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), new T.MeshStandardMaterial({ color: 0xbb9074 }))
  head.position.set(0,1.55,-0.06)
  const helmet = new T.Mesh(new T.SphereGeometry(0.155,12,8,0,Math.PI*2,0,Math.PI*0.55), new T.MeshStandardMaterial({ color: 0xe6b651 }))
  helmet.position.copy(head.position)
  bike.add(head, helmet)
  const legs = [-1, 1].map(side => {
    const leg = new T.Group()
    leg.position.set(side * 0.095, 0.96, 0.20)
    tube(leg,point(0,0,0),point(0,-0.24,-0.23),0.077,dark)
    tube(leg,point(0,-0.24,-0.23),point(0,-0.57,-0.06),0.06,dark)
    bike.add(leg)
    return { leg, side }
  })
  return { bike, legs }
}

function cyclePathSign() {
  const panel = document.createElement('canvas')
  panel.width = panel.height = 96
  const ctx = panel.getContext('2d')!
  ctx.fillStyle = '#175e9e'
  ctx.beginPath()
  ctx.arc(48, 48, 46, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 3
  for (const x of [27, 66]) {
    ctx.beginPath()
    ctx.arc(x, 58, 12, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(27,58)
  ctx.lineTo(39,37)
  ctx.lineTo(46,58)
  ctx.closePath()
  ctx.moveTo(46,58)
  ctx.lineTo(60,40)
  ctx.lineTo(39,40)
  ctx.moveTo(66,58)
  ctx.lineTo(58,32)
  ctx.lineTo(65,32)
  ctx.moveTo(33,35)
  ctx.lineTo(43,35)
  ctx.stroke()
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(0.65, 0.65), new T.MeshBasicMaterial({ map, transparent: true }))
}

export function createCycleway() {
  const group = new T.Group()
  const road = turnRoads['cycle-turn']
  const { trackX } = road
  function surface(color: number, x: number, y: number, z: number, w: number, d: number) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, 0.012, d), new T.MeshStandardMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  for (const strip of road.paths) surface(0x9d6754, strip.x, 0.123, strip.z, strip.width, strip.length)
  for (const side of [-1, 1]) {
    const x = trackX + 1.28, z = road.center.z + side * 30
    tube(group, point(x, 0, z), point(x, 2.55, z), 0.04, 0x879391)
    const sign = cyclePathSign()
    sign.position.set(x, 2.55, z + side * 0.05)
    if (side < 0) sign.rotation.y = Math.PI
    const backing = new T.Mesh(new T.CircleGeometry(0.315, 24), new T.MeshStandardMaterial({ color: 0x879391, side: T.DoubleSide }))
    backing.position.set(x, 2.55, z)
    group.add(backing, sign)
  }
  for (const mark of road.crossingMarks) surface(0xf4f0db, mark.x, 0.055, mark.z, mark.width, mark.length)
  // The side-street approach yields before crossing the cycle track (B5 and L4).
  const sideStreetSign = junctionSign('B5', false, road.exitSide + 0.55, road.exitSide)
  sideStreetSign.rotation.y = Math.PI / 2
  sideStreetSign.position.set(road.yieldLineX - junctionNetwork.lineZ, 0, road.center.z)
  group.add(sideStreetSign)
  const { bike, legs } = bicycle()
  group.add(bike)
  return {
    group,
    position(z: number) {
      bike.position.set(trackX, z < road.northEdge || z > road.southEdge ? 0.13 : 0.035, z)
      for (const { leg, side } of legs) leg.rotation.x = side * Math.sin(z * 2.5) * 0.36
    },
  }
}
