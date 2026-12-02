import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { junctions } from '../sim/intersection'
import { junctionNetwork } from '../content/road-scenarios'
import type { RoadStrip } from '../content/road-network'
import { junctionSign } from './junction-sign'
import { leftTurn } from '../sim/left-turn'
import { narrowStreet } from '../sim/narrow-street'
import { schoolZone, childrenAt } from '../sim/school-zone'
import { roundabout, circulatingPose, armWidth } from '../sim/roundabout-road'
import { roundaboutSigns } from './roundabout-signs'
import { createCycleway } from './cycleway'
import { course, gateCones } from '../sim/practice'
import { departure } from '../sim/departure'
import { crossings } from '../sim/crossing'
import { bodyPoint } from '../sim/vehicle'
import type { Session } from '../sim/replay'
import { createMirrors } from './mirrors'
import { roadLabel } from './road-label'
import { examScenery } from './exam-road'
import { examVariants } from '../content/exam-scenarios'
import { visibleOncoming } from '../sim/exam-route'
import { roadPose, route } from '../sim/exam-road'

type View = 'overview' | 'driver' | 'above'
const paint = new Map<number, T.MeshStandardMaterial>()
function material(color: number) {
  if (!paint.has(color)) paint.set(color, new T.MeshStandardMaterial({ color, flatShading: true }))
  return paint.get(color)!
}
const cube = new T.BoxGeometry()
const crown = new T.IcosahedronGeometry(1, 0)
function part(parent: T.Object3D, geometry: T.BufferGeometry, color: number,
  x: number, y: number, z: number, width: number, height: number, depth: number) {
  const mesh = new T.Mesh(geometry, material(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(width, height, depth)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
function box(parent: T.Object3D, color: number, x: number, y: number, z: number,
  w: number, h: number, d: number) {
  return part(parent, cube, color, x, y, z, w, h, d)
}

function car(color: number) {
  const group = new T.Group()
  box(group, 0x253337, 0, 0.39, 0, 1.7, 0.18, 4.2)
  box(group, color, 0, 0.68, 0, 1.8, 0.52, 4.4)
  box(group, 0x456372, 0, 1.1, 0.18, 1.47, 0.64, 2.45)
  box(group, color, 0, 1.44, 0.2, 1.5, 0.11, 2.35)
  for (const side of [-1, 1]) {
    box(group, color, side * 0.742, 1.08, 0.2, 0.04, 0.58, 0.12)
    box(group, 0xffe6ae, side * 0.62, 0.76, -2.21, 0.4, 0.17, 0.04)
    box(group, 0xbc4538, side * 0.65, 0.76, 2.21, 0.35, 0.16, 0.04)
    for (const z of [-1.32, 1.35]) {
      const wheel = new T.CylinderGeometry(0.35, 0.35, 0.19, 10)
      part(group, wheel, 0x253037, side * 0.86, 0.35, z, 1, 1, 1).rotation.z = Math.PI / 2
    }
  }
  return group
}

const roofShape = new T.Shape()
roofShape.moveTo(-0.5, 0)
roofShape.lineTo(0, 1)
roofShape.lineTo(0.5, 0)
roofShape.closePath()
const roof = new T.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false })
roof.translate(0, 0, -0.5)

function house(world: T.Group, x: number, z: number, color: number, angle: number) {
  const home = new T.Group()
  home.position.set(x, 0, z)
  home.rotation.y = angle
  world.add(home)
  box(home, 0xc3b9a2, 0, 0.22, 0, 7.8, 0.45, 10.1)
  box(home, color, 0, 2.1, 0, 7.6, 3.5, 10)
  part(home, roof, 0x545851, 0, 3.85, 0, 8.6, 2.6, 10.9)
  box(home, 0x845d4e, 1.6, 5.42, 2.8, 0.75, 2.2, 0.85)
  for (const side of [-1, 1]) {
    for (const wz of [-3.1, 0.2, 3.15]) {
      box(home, 0xffedce, side * 3.82, 2.2, wz, 0.12, 1.65, 1.65)
      box(home, 0x54737a, side * 3.90, 2.2, wz, 0.055, 1.37, 1.38)
      box(home, 0xffedce, side * 3.94, 2.2, wz, 0.04, 1.4, 0.08)
    }
    box(home, 0xebddc0, side * 2.2, 2.2, 5.02, 1.45, 1.55, 0.1)
    box(home, 0x54737a, side * 2.2, 2.2, 5.1, 1.22, 1.32, 0.06)
  }
  box(home, 0x58685d, 0, 1.4, 5.04, 1.05, 2.2, 0.12)
}

function tree(world: T.Group, x: number, z: number, size: number, pine: boolean) {
  box(world, pine ? 0x786952 : 0xe7dfc5, x, 1.9 * size, z, 0.38, 3.8 * size, 0.38)
  if (pine) {
    for (let i = 0; i < 3; i++) {
      part(world, new T.ConeGeometry(1, 1, 7), [0x476c55, 0x597c57, 0x668b60][i],
        x, (3.4 + i * 1.6) * size, z, (2.1 - i * 0.42) * size, 4 * size, (2.1 - i * 0.42) * size)
    }
  } else {
    part(world, crown, 0x7d9d59, x, 4.65 * size, z, 2.45 * size, 3.1 * size, 2.35 * size)
    part(world, crown, 0x96ad63, x + size, 5.3 * size, z + 0.3, 1.6 * size, 2.4 * size, 1.7 * size)
  }
}

function makeWorld(parkingBay = false, passingLane = false, network?: typeof junctionNetwork) {
  const world = new T.Group()
  box(world, 0x92a775, 0, -0.34, 0, 360, 0.5, 360)
  const asphalt = 0x555f60
  if (network) {
    function draw(strip: RoadStrip, color: number, y: number, height: number) {
      box(world, color, strip.x, y, strip.z, strip.width, height, strip.length).rotation.y = -strip.heading
    }
    for (const surface of network.surfaces) draw(surface, asphalt, -0.05, 0.1)
    for (const walk of network.pavements) draw(walk, 0xbeb9a6, 0.045, 0.13)
    for (const mark of network.markings) draw(mark, 0xeee9cd, 0.022, 0.018)
  } else {
    box(world, asphalt, 0, -0.05, 0, 8.2, 0.1, 245)
    box(world, asphalt, 0, -0.04, 0, 245, 0.1, 8.2)
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (parkingBay && sx === 1 && sz === 1) {
      const { nearZ, farZ, roadEdge, outerEdge } = departure.map.bay
      for (const [from, to, edge] of [[4.2, nearZ, roadEdge], [nearZ, farZ, outerEdge], [farZ, 104.2, roadEdge]]) {
        box(world, 0xbeb9a6, edge + 1.15, 0.045, (from + to) / 2, 2.3, 0.13, to - from)
      }
      box(world, asphalt, (roadEdge + outerEdge) / 2, -0.05, (nearZ + farZ) / 2, outerEdge - roadEdge, 0.1, farZ - nearZ)
      for (let z = nearZ + 1; z < farZ; z += 3) box(world, 0xeee9cd, roadEdge, 0.025, z, 0.1, 0.02, 1)
    } else if (passingLane && sx === 1 && sz === 1) {
      box(world, asphalt, 5.9, -0.05, 54.2, 3.6, 0.1, 100)
      box(world, 0xbeb9a6, 8.85, 0.045, 54.2, 2.3, 0.13, 100)
      for (let z = 10; z < 104; z += 9) {
        if (Math.abs(z - crossings.map.centerZ) > 3) box(world, 0xeee9cd, 4.1, 0.022, z, 0.11, 0.018, 2.8)
      }
    } else if (!network) box(world, 0xbeb9a6, sx * 5.25, 0.045, sz * 54.2, 2.3, 0.13, 100)
    if (!network) box(world, 0xbeb9a6, sx * 55.4, 0.045, sz * 5.25, 98, 0.13, 2.3)
    for (let i = 0; i < 6; i++) {
      const distance = 15 + i * 16
      const colors = [0xc28065, 0xe6cc99, 0x9caeaa, 0xb0957f]
      house(world, sx * (15 + (i % 2) * 2), sz * distance, colors[(i + (sx > 0 ? 1 : 0)) % 4], sx * Math.PI / 2)
      if (i > 0) house(world, sx * distance, sz * 16, colors[(i + 2) % 4], sz > 0 ? Math.PI : 0)
      const vergeShift = passingLane && sx === 1 && sz === 1 ? 3.6 : 0
      tree(world, sx * (9 + i % 2) + vergeShift, sz * (distance + 6), 0.9 + (i % 3) * 0.14, i % 3 === 1)
      tree(world, sx * (distance + 4), sz * 9.5, 0.88, i % 2 === 0)
      tree(world, sx * (26 + i * 3), sz * distance, 1.25, true)
      if (!(parkingBay && sx === 1 && sz === 1 && distance < departure.map.bay.farZ)) {
        box(world, 0x6a885e, sx * 8.1 + vergeShift, 0.65, sz * (distance + 0.5), 1.2, 1.35, 7)
      }
    }
  }
  for (const sign of [-1, 1]) {
    if (!network) for (let distance = 10; distance < 115; distance += 9) {
      box(world, 0xeee9cd, 0, 0.022, sign * distance, 0.11, 0.018, 2.8)
      box(world, 0xeee9cd, sign * distance, 0.026, 0, 2.8, 0.018, 0.11)
    }
    for (let i = 0; i < 4; i++) {
      const z = sign * (10 + i * 24)
      const offset = passingLane && sign === 1 ? 3.6 : 0
      box(world, 0x889898, sign * 6.6 + offset, 3.45, z, 0.16, 6.9, 0.16)
      box(world, 0x889898, sign * 5.5 + offset, 6.85, z, 2.3, 0.13, 0.14)
      box(world, 0x425057, sign * 4.4 + offset, 6.78, z, 0.75, 0.16, 0.34)
    }
  }
  return batchWorld(world)
}

function crossingFurniture(screened: boolean) {
  const group = new T.Group()
  const { centerZ, depth, vanX, vanZ, vanLength } = crossings.map
  const roadEdge = screened ? 7.7 : 4.1
  // The longitudinal white stripes run across every lane up to the kerbs.
  for (let x = -3.75; x < roadEdge - 0.2; x += 0.9) {
    box(group, 0xf6f3e5, x, 0.043, centerZ, 0.46, 0.024, depth)
  }
  for (const [x, direction] of [[roadEdge + 0.45, 1], [-4.55, -1]]) {
    const z = centerZ + direction * depth / 2
    box(group, 0x899493, x, 1.2, z, 0.08, 2.4, 0.08)
    box(group, 0x155696, x, 2.55, z, 0.72, 0.72, 0.06)
    const panel = document.createElement('canvas')
    panel.width = panel.height = 96
    const ctx = panel.getContext('2d')!
    ctx.fillStyle = '#155696'
    ctx.fillRect(0, 0, 96, 96)
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(48, 7); ctx.lineTo(91, 83); ctx.lineTo(5, 83); ctx.fill()
    ctx.strokeStyle = ctx.fillStyle = '#202b30'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(49, 37, 4, 0, 2 * Math.PI); ctx.fill()
    for (const [a,b,c,d] of [[48,43,44,55],[46,46,57,51],[47,45,38,51],[44,54,55,66],[44,54,36,66]]) {
      ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d); ctx.stroke()
    }
    for (let i = 0; i < 5; i++) ctx.fillRect(19 + i * 12, 72, 7, 4)
    const map = new T.CanvasTexture(panel)
    map.colorSpace = T.SRGBColorSpace
    const face = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), new T.MeshBasicMaterial({ map }))
    face.position.set(x, 2.55, z + direction * 0.032)
    if (direction < 0) face.rotation.y = Math.PI
    group.add(face)
  }
  if (screened) {
    const van = car(0x407b9c)
    const scale = vanLength / 4.4
    van.scale.set(1.15, 1, scale)
    box(van, 0x407b9c, 0, 1.45, 0.55, 1.79, 1.55, 3.15)
    for (const side of [-1, 1]) box(van, 0xdb5142, side * 0.76, 0.98, 2.14, 0.18, 0.45, 0.1)
    van.position.set(vanX, 0, vanZ)
    group.add(van)
  }
  return group
}

function pedestrian(coat = 0xab5a32, sleeve = 0xa45b38) {
  const person = new T.Group()
  box(person, coat, 0, 1.12, 0, 0.35, 0.57, 0.24)
  part(person, crown, 0xc49976, 0, 1.57, 0, 0.14, 0.18, 0.13)
  box(person, 0x42464a, 0, 1.7, 0, 0.26, 0.08, 0.24)
  const limbs = [-1, 1].map(side => {
    const hip = new T.Group(), shoulder = new T.Group()
    hip.position.set(side * 0.096, 0.88, 0)
    shoulder.position.set(side * 0.21, 1.35, 0)
    box(hip, 0x354858, 0, -0.415, 0, 0.15, 0.83, 0.15)
    box(hip, 0x272c31, 0, -0.81, -0.045, 0.16, 0.11, 0.23)
    box(shoulder, sleeve, 0, -0.24, 0, 0.115, 0.5, 0.15)
    person.add(hip, shoulder)
    return { hip, shoulder, side }
  })
  person.rotation.y = Math.PI / 2
  return { person, limbs }
}

function schoolGround() {
  const ground = new T.Group()
  const edge = schoolZone.map.roadHalfWidth
  box(ground, 0x94ab78, 0, -0.34, 0, 320, 0.5, 320)
  box(ground, 0x555f60, 0, -0.05, 0, edge * 2, 0.1, 200)
  for (const side of [-1, 1]) {
    box(ground, 0xbeb9a6, side * (edge + schoolZone.map.pavementWidth / 2), 0.045, 0, schoolZone.map.pavementWidth, 0.13, 195)
    for (let z = -76; z < 90; z += 19) {
      if (side > 0 && Math.abs(z) < 30) continue
      house(ground, side * 16, z, 0xd7c9a7, side * Math.PI / 2)
      tree(ground, side * 9, z - 7, 1.05, false)
    }
  }
  for (let z = -90; z <= 90; z += 9) box(ground, 0xe9e5d7, 0, 0.009, z, 0.1, 0.018, 3)
  const gate = schoolZone.map.gateZ
  box(ground, 0xbc7256, 18, 3, gate, 13, 6, 29)
  box(ground, 0x516367, 18, 6.1, gate, 13.5, 0.3, 29.5)
  for (let i = -3; i <= 3; i++) {
    for (const y of [1.65, 4.35]) box(ground, 0x7fabb6, 11.46, y, gate + 3.8 * i, 0.12, 1.5, 2.4)
  }
  box(ground, 0x39716c, 11.4, 1.2, gate, 0.3, 2.4, 2.3)
  box(ground, 0xe1b24f, 10.9, 2.75, gate, 1.8, 0.2, 3.4)
  for (const side of [-1, 1]) {
    const z = gate + side * 10
    for (const y of [0.55, 1]) box(ground, 0x62735c, 7.1, y, z, 0.12, 0.11, 16)
    for (let offset = -8; offset <= 8; offset += 2) box(ground, 0x62735c, 7.1, 0.55, z + offset, 0.13, 1.1, 0.14)
  }

  const scenery = batchWorld(ground)
  roadLabel(scenery, 'KOULU', false, 14, 4.35, gate + 14.55, 4.8, 1.5)
  for (const [z, limit] of [[schoolZone.spawn.z - 8, schoolZone.map.outerLimit], [schoolZone.map.entryZ, schoolZone.map.schoolLimit], [schoolZone.map.exitZ, schoolZone.map.outerLimit]]) {
    box(scenery, 0x788385, edge + 0.55, 1.23, z, 0.09, 2.46, 0.09)
    roadLabel(scenery, String(limit), true, edge + 0.55, 2.55, z + 0.06, 0.82, 0.82)
  }
  const children: ReturnType<typeof pedestrian>[] = []
  function childAt(index: number) {
    if (children[index]) return children[index]
    const coat = index % 2 ? 0x458fa2 : 0xe8a33a
    const child = pedestrian(coat, coat)
    child.person.scale.setScalar(index ? 0.76 : 0.8)
    box(child.person, index ? 0xb95445 : 0x384f83, 0, 1.15, 0.18, 0.32, 0.37, 0.18)
    scenery.add(child.person)
    children.push(child)
    return child
  }
  return { scenery, children, childAt }
}

function narrowStreetGround() {
  const world = new T.Group()
  const edge = narrowStreet.map.roadHalfWidth
  box(world, 0x92a775, 0, -0.34, 0, 360, 0.5, 360)
  box(world, 0x555f60, 0, -0.05, 0, 2 * edge, 0.1, 200)
  for (const side of [-1, 1]) {
    box(world, 0xbeb9a6, side * (edge + 0.92), 0.045, 0, 1.84, 0.13, 195)
    for (let i = 0; i < 10; i++) {
      const z = -84 + 18 * i + (side > 0 ? 4 : 0)
      house(world, side * 13, z, [0xe6cc99, 0xc28065, 0x9caeaa][i % 3], side * Math.PI / 2)
      box(world, 0xbcb8a8, side * 6.8, 0.04, z + 1, 3.8, 0.1, 2.4)
      tree(world, side * 7.4, z + 7, 0.9 + 0.12 * (i % 2), i % 3 === 0)
      box(world, 0x6a885e, side * 5.8, 0.52, z - 4.5, 0.9, 1.1, 5)
    }
  }
  narrowStreet.map.parkedZ.forEach((z, i) => {
    const parked = car([0xa65e4e, 0xdcd2ba, 0x658071][i])
    parked.position.set(narrowStreet.map.parkedX, 0, z)
    world.add(parked)
  })
  return batchWorld(world)
}

function roundaboutGround() {
  const world = new T.Group()
  box(world, 0x92a775, 0,-0.34,0,360,0.5,360)
  const asphalt = 0x555f60
  const cylinder = (r: number) => new T.CylinderGeometry(r,r,1,80)
  part(world,cylinder(roundabout.map.outerRadius),asphalt,0,-0.045,0,1,0.1,1)
  part(world,cylinder(roundabout.map.islandRadius),0xbeb9a6,0,0.08,0,1,0.16,1)
  part(world,cylinder(roundabout.map.islandRadius-0.25),0x92a775,0,0.15,0,1,0.08,1)
  tree(world,-1,0,0.85,false)
  for (let i = 0; i < 4; i++) {
    const arm = new T.Group()
    arm.rotation.y = i*Math.PI/2
    world.add(arm)
    const shape = new T.Shape()
    for (const [j, z] of [6,12,18,120].entries()) {
      if (!j) shape.moveTo(-armWidth(z),-z)
      else shape.lineTo(-armWidth(z),-z)
    }
    for (const z of [120,18,12,6]) shape.lineTo(armWidth(z),-z)
    shape.closePath()
    const road = new T.Mesh(new T.ShapeGeometry(shape),material(asphalt))
    road.rotation.x = -Math.PI/2
    road.receiveShadow = true
    arm.add(road)
    for (let z=20; z<110; z+=9) box(arm,0xeee9cd,0,0.023,z,0.11,0.018,2.8)
    for (const side of [-1,1]) box(arm,0xbeb9a6,side*5.25,0.045,64,2.3,0.13,92)
    for (let j=0; j<5; j++) {
      house(arm,14,24+j*16,[0xe6cc99,0x9caeaa,0xc28065][j%3],Math.PI/2)
      tree(arm,-9,24+j*14,0.9+j%2*0.2,j%2===0)
    }
  }
  const ground = batchWorld(world)
  ground.add(roundaboutSigns())
  return ground
}

function courseMarkings(steering: boolean) {
  const world = new T.Group()
  const zones: [typeof course.stopBay, number][] = steering ? [[course.steeringBay, 0xf3be46]] :
    [[course.stopBay, 0xf3be46], [course.reverseBay, 0x71b9e8]]
  for (const [zone, color] of zones) {
    for (const side of [-1, 1]) {
      box(world, color, zone.x + side * zone.width / 2, 0.018, zone.z, 0.16, 0.028, zone.length)
      box(world, color, zone.x, 0.02, zone.z + side * zone.length / 2, zone.width, 0.03, 0.16)
    }
    box(world, color, zone.x, 0.024, zone.z, 1.4, 0.035, 0.15)
  }
  const cone = new T.ConeGeometry(0.24, 0.65, 10)
  for (const [x, z] of steering ? gateCones : course.cones) {
    box(world, 0x353934, x, 0.04, z, 0.48, 0.08, 0.48)
    part(world, cone, 0xe17a32, x, 0.37, z, 1, 1, 1)
    part(world, new T.CylinderGeometry(0.115, 0.15, 0.09, 10), 0xfff0ce, x, 0.34, z, 1, 1, 1)
  }
  return world
}

function practiceGround(steering: boolean) {
  const world = new T.Group()
  box(world, 0x92a775, 0, -0.33, 0, 360, 0.5, 360)
  box(world, 0x555f60, 0, -0.05, 0, course.width, 0.1, course.length)
  world.add(courseMarkings(steering))
  for (const s of [-1, 1]) {
    box(world, 0xb9c4bb, s * (course.width / 2 + 0.1), 0.45, 0, 0.2, 0.7, course.length)
    box(world, 0xb9c4bb, 0, 0.45, s * (course.length / 2 + 0.1), course.width, 0.7, 0.2)
    for (let i = -4; i <= 4; i++) tree(world, s * (20 + Math.abs(i % 3)), i * 7, 1.1 + (i % 3) * 0.1, i % 2 === 0)
    house(world, s * 10, s * 35, 0xac8972, 0)
  }
  return batchWorld(world)
}

function batchWorld(world: T.Group) {
  world.updateMatrixWorld(true)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  world.traverse(item => {
    if (!(item instanceof T.Mesh)) return
    const shape = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone()
    shape.applyMatrix4(item.matrixWorld)
    if (!batches.has(item.material)) batches.set(item.material, [])
    batches.get(item.material)!.push(shape)
  })
  const scenery = new T.Group()
  for (const [mat, shapes] of batches) {
    const mesh = new T.Mesh(mergeGeometries(shapes), mat)
    mesh.castShadow = mesh.receiveShadow = true
    scenery.add(mesh)
    shapes.forEach(shape => shape.dispose())
  }
  return scenery
}

export function createStreet(canvas: HTMLCanvasElement, lowQuality: () => boolean) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = !lowQuality()
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0xbdd9df)
  scene.fog = new T.FogExp2(0xc8deda, 0.009)
  scene.add(new T.HemisphereLight(0xfffaf0, 0xa2afa2, 2.0))
  const sun = new T.DirectionalLight(0xffe8c7, 2.1)
  sun.position.set(-35, 60, -26)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, far: 155 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0004
  const street = makeWorld(false, false, junctionNetwork)
  let otherStreet: T.Group | undefined
  let curbStreet: T.Group | undefined
  const practiceLayouts = new Map<boolean, T.Group>()
  let wideStreet: T.Group | undefined
  let roundGround: T.Group | undefined
  let narrowGround: T.Group | undefined
  let school: ReturnType<typeof schoolGround> | undefined
  let cycleway: ReturnType<typeof createCycleway> | undefined
  let examRoad: ReturnType<typeof examScenery> | undefined
  const pupils: ReturnType<typeof pedestrian>[] = []
  const walkers: ReturnType<typeof pedestrian>[] = []
  function examPerson(pool: typeof pupils, index: number, x: number, z: number, rotation: number, stride: number) {
    let model = pool[index]
    const child = pool === pupils
    if (!model) {
      const coat = index % 2 ? 0x458fa2 : 0xe8a33a
      model = child ? pedestrian(coat, coat) : pedestrian()
      if (child) model.person.scale.setScalar(0.78)
      pool[index] = model
      examRoad!.group.add(model.person)
    }
    model.person.visible = true
    model.person.position.set(x, child ? 0.09 : 0, z)
    model.person.rotation.y = rotation
    for (const { hip, shoulder, side } of model.limbs) {
      hip.rotation.x = side * stride * 0.38
      shoulder.rotation.x = -side * stride * 0.34
    }
  }
  const crossingProps = new Map<string, T.Group>()
  const { person, limbs } = pedestrian()
  scene.add(person)
  scene.add(sun, sun.target, street)
  const player = car(0xdf9a36)
  const lamps = [-1, 1].map(side => {
    const pair = new T.Group()
    for (const end of [-1, 1]) box(pair, 0xffaf25, side * 0.82, 0.77, end * 2.23, 0.14, 0.15, 0.04)
    player.add(pair)
    return pair
  })
  const other = car(0x407b9c)
  const trafficModels = [other]
  function showCar(i: number, x: number, z: number, rotation: number) {
    if (!trafficModels[i]) {
      trafficModels[i] = car([0x407b9c, 0xa95d4c, 0x698068, 0xe9dbbc][i % 4])
      scene.add(trafficModels[i])
    }
    const model = trafficModels[i]
    model.visible = true
    model.rotation.y = rotation
    model.position.set(x, 0, z)
  }
  const signs = new Map<string, T.Group>()
  scene.add(player, other)
  const camera = new T.PerspectiveCamera(67, 1, 0.1, 350)
  const mirrors = createMirrors(renderer, scene)
  let width = 0
  let height = 0
  return (state: Session, view: View, replay = false) => {
    const low = lowQuality()
    const ratio = low ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5)
    renderer.shadowMap.enabled = !low
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      width = Math.max(canvas.clientWidth, 1)
      height = Math.max(canvas.clientHeight, 1)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
    }
    street.visible = state.world === 'street'
    const usesOtherStreet = state.world === 'cycle-turn' || state.world === 'left-turn' || (state.world === 'crossing' && state.crossing === 'walking')
    if (usesOtherStreet && !otherStreet) {
      otherStreet = makeWorld()
      scene.add(otherStreet)
    }
    if (otherStreet) otherStreet.visible = usesOtherStreet
    if (examRoad) examRoad.group.visible = state.world === 'exam-road'
    if (state.world === 'exam-road') {
      sun.target.position.set(state.x, 0, state.z)
      sun.position.set(state.x - 35, 60, state.z - 26)
    } else {
      sun.target.position.set(0, 0, 0)
      sun.position.set(-35, 60, -26)
    }
    if (roundGround) roundGround.visible = state.world === 'roundabout'
    if (narrowGround) narrowGround.visible = state.world === 'narrow-street'
    if (school) school.scenery.visible = state.world === 'school'
    if (cycleway) cycleway.group.visible = state.world === 'cycle-turn'
    person.visible = state.world === 'crossing'
    for (const props of crossingProps.values()) props.visible = false
    if (wideStreet) wideStreet.visible = false
    for (const model of trafficModels) model.visible = false
    for (const sign of signs.values()) sign.visible = false
    if (state.world === 'exam-road') {
      if (!examRoad) {
        examRoad = examScenery(() => crossingFurniture(false), () => batchWorld(courseMarkings(false)))
        scene.add(examRoad.group)
      }
      examRoad.update(state.distance)
      for (const model of pupils) model.person.visible = false
      for (const model of walkers) model.person.visible = false
      const gate = roadPose(route.schoolGate)
      childrenAt(state.schoolTicks, examVariants[state.variant].traffic.children).forEach(({x, z, stride}, i) => {
        const position = bodyPoint(gate, x, z)
        examPerson(pupils, i, position.x, position.z, Math.PI / 2 - gate.heading, stride)
      })
      let visibleWalkers = 0
      for (const walker of state.walkers) {
        if (Math.abs(walker.at - state.distance) >= 150) continue
        const point = roadPose(walker.at, walker.x)
        examPerson(walkers, visibleWalkers++, point.x, point.z, Math.PI / 2 - point.heading, Math.sin((walker.startX - walker.x) * 5.8))
      }
      visibleOncoming(state).forEach((point, i) => showCar(i, point.x, point.z, Math.PI - point.heading))
    } else if (state.world === 'street') {
      for (const [i, actor] of state.traffic.entries()) {
        showCar(i, actor.x, actor.z, -actor.direction * Math.PI / 2)
      }
      const { control, obstructed } = junctions[state.junction]
      if (control !== 'equal') {
        let sign = signs.get(state.junction)
        if (!sign) {
          const width = junctionNetwork.player.street.width/2
          sign = junctionSign(control, obstructed, width + 0.55, width)
          sign.position.x = junctionNetwork.player.to.x
          signs.set(state.junction, sign)
          scene.add(sign)
        }
        sign.visible = true
      }
    } else if (state.world === 'school') {
      if (!school) {
        school = schoolGround()
        scene.add(school.scenery)
      }
      const ground = school
      const positions = childrenAt(state.walkingTicks, state.children)
      ground.children.forEach(({ person }, i) => { person.visible = i < positions.length })
      positions.forEach(({ x, z, stride }, i) => {
        const { person, limbs } = ground.childAt(i)
        person.position.set(x, 0.12, z)
        for (const { hip, shoulder, side } of limbs) {
          hip.rotation.x = side * stride * 0.38
          shoulder.rotation.x = -side * stride * 0.34
        }
      })
    } else if (state.world === 'narrow-street') {
      if (!narrowGround) {
        narrowGround = narrowStreetGround()
        scene.add(narrowGround)
      }
      showCar(0, state.oncomingX, state.oncomingZ, Math.PI)
    } else if (state.world === 'roundabout') {
      if (!roundGround) {
        roundGround = roundaboutGround()
        scene.add(roundGround)
      }
      const actor = circulatingPose(state.trafficDistance)
      showCar(0,actor.x,actor.z,-actor.heading)
    } else if (state.world === 'left-turn') {
      state.traffic.forEach((actor, i) => showCar(i, leftTurn.map.laneX, actor.z, Math.PI))
    } else if (state.world === 'cycle-turn') {
      if (!cycleway) {
        cycleway = createCycleway()
        scene.add(cycleway.group)
      }
      cycleway.position(state.cyclistZ)
    } else if (state.world === 'crossing') {
      const screened = crossings.scenarios[state.crossing].stoppedVan
      if (screened) {
        if (!wideStreet) { wideStreet = makeWorld(false, true); scene.add(wideStreet) }
        wideStreet.visible = true
      }
      let props = crossingProps.get(state.crossing)
      if (!props) {
        props = crossingFurniture(screened)
        crossingProps.set(state.crossing, props)
        scene.add(props)
      }
      props.visible = true
      person.rotation.y = Math.PI / 2
      person.position.set(state.walkerX, 0, crossings.map.centerZ)
      const stride = Math.sin((crossings.scenarios[state.crossing].traffic[0].x - state.walkerX) * 5.8)
      for (const { hip, shoulder, side } of limbs) {
        hip.rotation.x = side * stride * 0.38
        shoulder.rotation.x = -side * stride * 0.34
      }
    } else if (state.world === 'departure') {
      if (!curbStreet) {
        curbStreet = makeWorld(true)
        scene.add(curbStreet)
      }
      other.rotation.y = 0
      other.visible = true
      other.position.set(state.trafficX, 0, state.trafficZ)
    } else if (state.world === 'course') {
      const steering = state.drill === 'steering'
      if (!practiceLayouts.has(steering)) {
        const ground = practiceGround(steering)
        practiceLayouts.set(steering, ground)
        scene.add(ground)
      }
    }
    for (const [steering, ground] of practiceLayouts) ground.visible = state.world === 'course' && steering === (state.drill === 'steering')
    if (curbStreet) curbStreet.visible = state.world === 'departure'
    const blink = state.tick % 40 < 20
    lamps[0].visible = blink && state.signal === 'left'
    lamps[1].visible = blink && state.signal === 'right'
    player.position.set(state.x, 0, state.z)
    player.rotation.y = -state.heading
    player.visible = view !== 'driver'
    camera.up.set(0, 1, 0)
    if (view === 'driver') {
      camera.fov = 69
      const eye = bodyPoint(state, -0.34, -0.45)
      const seat = state.world === 'course' ? state.cabin.seat : null
      const eyeHeight = seat === 'seat-low' ? 1.23 : seat === 'seat-high' ? 1.53 : 1.38
      camera.position.set(eye.x, eyeHeight, eye.z)
      const yaw = state.heading + Math.PI * ({
        forward: 0, left: -0.42, right: 0.42, 'shoulder-left': -0.77, 'shoulder-right': 0.77,
        'mirror-left': 0, 'mirror-center': 0, 'mirror-right': 0,
      }[state.gaze])
      camera.lookAt(camera.position.x + Math.sin(yaw), eyeHeight - 0.07, camera.position.z - Math.cos(yaw))
    } else if (view === 'above') {
      camera.fov = 51
      camera.up.set(0, 0, -1)
      const centerZ = state.world === 'school' ? state.z - 7 : state.world === 'narrow-street' ? 1 : state.world === 'crossing' ? 24 : state.world === 'departure' ? 30 : 4
      const point = state.world === 'exam-road' ? state : { x: 3, z: centerZ }
      camera.position.set(point.x, Math.max(state.world === 'narrow-street' ? 80 : 70, 76 / camera.aspect), point.z)
      camera.lookAt(point.x, 0, point.z)
    } else {
      camera.fov = 44
      const distance = Math.max(1, 1.45 / camera.aspect)
      const centerZ = state.world === 'crossing' ? 24 : state.world === 'departure' ? 34 : 7
      camera.position.set(6 + 30 * distance, 34 * distance, centerZ + 37 * distance)
      camera.lookAt(6, 0.6, centerZ)
    }
    camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    if (view === 'driver') mirrors.draw(state, replay)
    else mirrors.hide()
  }
}
