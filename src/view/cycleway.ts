import { postedSign, signFace } from './traffic-sign'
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

function addHelmetedHead(group: T.Group, height: number, z: number, color: number) {
  const head = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), new T.MeshStandardMaterial({ color: 0xbb9074 }))
  head.position.set(0,height,z)
  const helmet = new T.Mesh(new T.SphereGeometry(0.155,12,8,0,Math.PI*2,0,Math.PI*0.55), new T.MeshStandardMaterial({color}))
  helmet.position.copy(head.position)
  group.add(head, helmet)
}

function electricScooter() {
  const group = new T.Group()
  const dark = 0x283335, frame = 0x47a99b, jacket = 0xe89939
  for (const z of [-0.46, 0.46]) {
    const wheel = new T.Mesh(new T.CylinderGeometry(0.13,0.13,0.075,14), new T.MeshStandardMaterial({color:dark}))
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(0,0.13,z)
    group.add(wheel)
  }
  const deck = new T.Mesh(new T.BoxGeometry(0.18,0.08,0.92), new T.MeshStandardMaterial({color:frame}))
  deck.position.y = 0.16
  group.add(deck)
  tube(group,point(0,0.13,-0.46),point(0,1.22,-0.34),0.035,frame)
  tube(group,point(-0.27,1.22,-0.34),point(0.27,1.22,-0.34),0.027,dark)
  for (const side of [-1,1]) {
    tube(group,point(side*0.07,0.21,side*0.16),point(side*0.10,1.04,0.06),0.071,dark)
    tube(group,point(side*0.13,1.48,0.02),point(side*0.22,1.22,-0.34),0.056,jacket)
  }
  tube(group,point(0,0.99,0.06),point(0,1.49,0.02),0.16,jacket)
  addHelmetedHead(group,1.67,0.01,0xe5ede9)
  return group
}

export function bicycle() {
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
  addHelmetedHead(bike,1.55,-0.06,0xe6b651)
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
    const x = trackX + side*(road.trackWidth/2+0.2), z = road.center.z + side*30
    const sign = postedSign(signFace('D5',0.65))
    const twoWay = signFace('H23.2',0.57,0.44)
    twoWay.position.set(0,1.96,0.055)
    sign.add(twoWay)
    sign.position.set(x,0,z)
    if (side < 0) sign.rotation.y = Math.PI
    group.add(sign)
  }
  for (const mark of road.crossingMarks) surface(0xf4f0db, mark.x, 0.055, mark.z, mark.width, mark.length)
  // The side-street approach yields before crossing the cycle track (B5 and L4).
  const sideStreetSign = junctionSign('B5', false, road.exitSide + 0.55, road.exitSide)
  const crossing = signFace('H23.1',0.65,0.43)
  crossing.position.set(road.exitSide+0.55,1.76,junctionNetwork.lineZ+0.055)
  sideStreetSign.add(crossing)
  sideStreetSign.rotation.y = Math.PI / 2
  sideStreetSign.position.set(road.yieldLineX - junctionNetwork.lineZ, 0, road.center.z)
  group.add(sideStreetSign)
  const { bike, legs } = bicycle()
  const scooter = electricScooter()
  group.add(bike, scooter)
  return {
    group,
    position(z: number, kind: 'bicycle' | 'scooter') {
      bike.visible = kind === 'bicycle'
      scooter.visible = kind === 'scooter'
      const rider = bike.visible ? bike : scooter
      rider.position.set(trackX, z < road.northEdge || z > road.southEdge ? 0.13 : 0.035, z)
      if (bike.visible) for (const { leg, side } of legs) leg.rotation.x = side * Math.sin(z * 2.5) * 0.36
    },
  }
}
