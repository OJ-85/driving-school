import { postedSign, signFace, speedFace } from './traffic-sign'
import * as T from 'three'
import { roadPose, route } from '../sim/exam-road'
import { lineZ } from '../sim/intersection'
import { depotOrigin, depotX } from '../sim/exam-route'
import { course } from '../sim/practice'
import { junctionSign } from './junction-sign'
import { roadLabel } from './road-label'

const chunkLength = 192
const block = new T.BoxGeometry()
const leaf = new T.IcosahedronGeometry(1, 0)
const roof = new T.ConeGeometry(1, 1, 4)
roof.rotateY(Math.PI / 4)
const surface = new T.MeshStandardMaterial({ flatShading: true })
const pose = new T.Object3D()

function chunk(start: number, end: number) {
  const group = new T.Group()
  const pieces = new Map<T.BufferGeometry, { matrix: T.Matrix4, color: number }[]>()
  function place(shape: T.BufferGeometry, at: number, offset: number, y: number,
    w: number, h: number, d: number, color: number) {
    const point = roadPose(at, offset)
    pose.position.set(point.x, y, point.z)
    pose.rotation.set(0, -point.heading, 0)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    if (!pieces.has(shape)) pieces.set(shape, [])
    pieces.get(shape)!.push({ matrix: pose.matrix.clone(), color })
  }
  const junctions = route.stopLines.map(line => line + lineZ)
  const vertices: number[] = [], colors: number[] = []
  function strip(a: number, b: number, left: number, right: number, y: number, color: number) {
    const rgb = new T.Color(color)
    for (const [at, lateral] of [[a,left],[a,right],[b,left],[a,right],[b,right],[b,left]]) {
      const p = roadPose(at, lateral)
      vertices.push(p.x, y, p.z)
      colors.push(rgb.r, rgb.g, rgb.b)
    }
  }
  const bounds = [start, end]
  for (let at = start + 6; at < end; at += 6) bounds.push(at)
  for (const at of junctions) for (const edge of [at - 4.1, at + 4.1])
    if (edge > start && edge < end) bounds.push(edge)
  bounds.sort((a,b) => a - b)
  for (let i = 1; i < bounds.length; i++) {
    const a = bounds[i-1], b = bounds[i], middle = (a+b)/2
    strip(a,b,-4.1,4.1,0,0x535e60)
    if (middle > 5400 && middle < 6210) {
      strip(a,b,-13,-7,0.015,0x9fad7d)
      strip(a,b,-58,-13,0.011,0x719ba4)
    }
    if (middle > 4090 && middle < 5040) strip(a,b,-15,-13,0.012,0xc0ad8e)
    if (!junctions.some(at => Math.abs(middle-at) < 4.1)) {
      strip(a,b,-6.5,-4.1,0.07,0xc0bcae)
      strip(a,b,4.1,6.5,0.07,0xc0bcae)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const road = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true }))
  road.receiveShadow = true
  group.add(road)

  for (let at = start + 4; at < end; at += 12) {
    if (at < depotOrigin - course.length/2 && ![...route.crosswalks, ...junctions].some(p => Math.abs(p - at) < 6))
      place(block, at, 0, 0.021, 0.12, 0.02, 3.2, 0xf3ecd5)
  }
  for (let at = start + 15; at < end; at += 32) {
    const n = Math.floor((at + 192) / 32)
    if (junctions.some(p => Math.abs(at - p) < 17) || Math.abs(at - route.finish) < 35) continue
    for (const side of [-1, 1]) {
      const park = at > 4020 && at < 5150
      const shore = side === -1 && at > 5400 && at < 6210
      if (shore && n % 3) {
        place(block, at, -7.5, 0.6, 0.12, 0.12, 24, 0x7d776a)
        for (const dz of [-9,0,9]) place(block, at+dz, -7.5, 0.35, 0.14, 0.7, 0.14, 0x797265)
        continue
      }
      const trees = side === -1 && park ? 3 : 1
      for (let i = 0; i < trees; i++) {
        const offset = side * (8.5 + i * 7 + n % 3)
        place(block, at + 7, offset, 1.8, 0.36, 3.6, 0.36, 0x826d54)
        place(leaf, at + 7, offset, 4.4, 2.2, 3 + n % 2, 2.4, n % 3 ? 0x769553 : 0x67855c)
      }
      if (park && side === -1 && n % 5 === 0) {
        place(block, at, -12, 0.43, 0.55, 0.15, 2.3, 0x925f3c)
        place(block, at, -11.77, 0.82, 0.12, 0.38, 2.3, 0x925f3c)
        for (const dz of [-0.74,0.74]) place(block, at+dz, -12, 0.2, 0.4, 0.4, 0.15, 0x4e5652)
      }
      if (shore || (park && side === -1) || (side === 1 && Math.abs(at - route.schoolGate) < 45)) continue
      const offset = side * (16 + n % 5), height = 3.7 + n % 2 * 1.6
      place(block, at, offset, height / 2, 8, height, 12, [0xb47761,0xdac393,0x8eaaa8,0xd0b497][(n + side + 4) % 4])
      place(roof, at, offset, height + 1.35, 6.4, 2.7, 9.5, 0x56574e)
      for (const dz of [-3.6,0,3.6]) place(block, at + dz, offset - side * 4.03, height * 0.62, 0.1, 1.5, 1.6, 0x577d87)
    }
  }
  for (const [shape, parts] of pieces) {
    const mesh = new T.InstancedMesh(shape, surface, parts.length)
    parts.forEach(({ matrix, color }, i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, new T.Color(color)) })
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}

export function examScenery(crosswalk: () => T.Group, yard: () => T.Group) {
  const group = new T.Group()
  const ground = new T.Mesh(new T.PlaneGeometry(23000, 23000), new T.MeshStandardMaterial({ color: 0x94aa79 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.07
  ground.receiveShadow = true
  group.add(ground)

  function anchor(at: number) {
    const point = roadPose(at)
    const object = new T.Group()
    object.position.set(point.x, 0, point.z)
    object.rotation.y = -point.heading
    group.add(object)
    return object
  }
  function box(parent: T.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    const mesh = new T.Mesh(block, new T.MeshStandardMaterial({ color }))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
  }
  for (const at of route.crosswalks) {
    anchor(at).add(crosswalk())
  }
  for (const line of route.stopLines) {
    const junction = anchor(line + lineZ)
    junction.add(junctionSign('B6', false))
    box(junction, 0, -0.043, 0, 94, 0.08, 8.2, 0x535e60)
  }
  for (const { at, name, limit } of route.streets) {
    const sign = anchor(at || 6)
    box(sign, 4.8, 1.55, 0, 0.08, 3.1, 0.08, 0x758281)
    const speed = speedFace(limit,0.82)
    speed.position.set(4.8,2.35,0.08)
    sign.add(speed)
    roadLabel(sign, name, 4.8, 3.13, 0.08, 2.05, 0.58)
  }
  const warning = postedSign(signFace('A17',0.9,0.79))
  warning.position.x = 4.8
  anchor(route.schoolGate-50).add(warning)
  const school = anchor(route.schoolGate)
  box(school, 18, 3, 0, 16, 6, 31, 0xbe7755)
  box(school, 18, 6.1, 0, 17, 0.3, 32, 0x505c60)
  for (let z = -12; z <= 12; z += 4) box(school, 9.94, 3.4, z, 0.15, 2.8, 2.6, 0x82a8af)
  roadLabel(school, 'KOULU', 15, 3.3, 15.55, 4.8, 1.5)
  const depot = anchor(depotOrigin)
  const markings = yard()
  markings.position.x = depotX
  depot.add(markings)
  box(depot, depotX, -0.035, 0, course.width, 0.08, course.length, 0x505d60)
  for (const side of [-1, 1]) {
    box(depot, depotX + side * course.width/2, 0.35, 0, 0.18, 0.7, course.length, 0xb9c4bb)
    box(depot, depotX + side * 9.5, 0.35, course.length/2, 11, 0.7, 0.18, 0xb9c4bb)
  }
  box(depot, depotX, 0.35, -course.length/2, course.width, 0.7, 0.18, 0xb9c4bb)
  box(depot, 7.5, 1.5, 22, 0.12, 3, 0.12, 0x758281)
  roadLabel(depot, 'VARIKKO', 7.5, 3.1, 22.09, 3.2, 1)

  // Build nearby blocks on demand. A replay seek can jump directly to any block.
  const chunks = new Map<number, T.Group>()
  let displayed = -Infinity
  function update(distance: number) {
    const current = Math.floor(distance / chunkLength)
    if (displayed === current) return
    displayed = current
    for (const [index, section] of chunks) section.visible = Math.abs(index-current) <= 2
    const roadEnd = depotOrigin - course.length / 2
    for (let index = Math.max(-1,current-2); index <= Math.min(Math.floor(roadEnd/chunkLength),current+2); index++) {
      if (chunks.has(index)) continue
      const section = chunk(index*chunkLength, Math.min(roadEnd, (index+1)*chunkLength))
      chunks.set(index, section)
      group.add(section)
    }
  }
  return { group, update }
}
