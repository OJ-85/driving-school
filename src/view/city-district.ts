import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pitched, pitchedRoof, type RoofTags } from './city-roofs'
import { stackedGround, surfaceDetail } from './surfaces'
import { litWindows, swaying } from './night'
import { buildingHeight, groundLevels, partitionDistrict, tilesAround, type DistrictTile, type TileKey } from '../content/city-tiles'

// Builds an imported OSM district (Kamppi) as 3D tiles around a point (backlog B-68, B-83).
// Each tile merges its streets, tram rails and buildings into a handful of meshes, and tiles
// far from the camera are disposed again, keeping a few recent ones for quick returns.

type Side = {lanes: number} | null
export interface DistrictMap {
  nodes: Record<string, number[]>
  roads: {id: number, nodes: number[], forward: Side, backward: Side, cars?: boolean, bridge?: boolean}[]
  tram: {id: number, nodes: number[]}[]
  /** `base` lifts a building:part off the ground (parts extract); `colour` is OSM building:colour. */
  buildings: {id: string, outer: number[][][], inner: number[][][], height?: number, levels?: number, roof?: RoofTags,
    base?: number, colour?: string, host?: string}[]
  stops?: {id: number, kind: string, point: number[]}[]
  /** Landscape extract (kamppi-landscape-v1.json): trees, green and water areas, shoreline. */
  trees?: {point: number[], needle?: boolean, height?: number}[]
  areas?: {id: string, kind: string, outer: number[][][], inner: number[][][]}[]
  coast?: {id: number, points: number[][]}[]
  /** Details extract (kamppi-details-v1.json): footpaths, pedestrian squares and benches. */
  paths?: {id: number, kind: string, points: number[][], sidewalk?: boolean, width?: number}[]
  squares?: {id: string, outer: number[][][], inner: number[][][]}[]
  benches?: {point: number[], heading?: number, backrest?: boolean}[]
}

const laneWidth = 3.2
// Plaster and stone colours typical of the inner city: ochre, pale yellow, grey, brick and pink.
const facades = [0xd8c08f, 0xe3d6a8, 0xb9b4a9, 0xc98d6b, 0xd9b3a3, 0xc7c2b4, 0xa79a86, 0xe0cfb8].map(c => new T.Color(c))
const roofColour = new T.Color(0x4d5354)
// Ground cover by OSM kind; parks are a paler base under the lawns and beds inside them.
const groundColours: Record<string, number> = {park: 0x93a873, garden: 0x86a062, grass: 0x7da35a, scrub: 0x6a8a4b,
  wood: 0x587a42, flowerbed: 0x9b7b58, playground: 0xc8b48a}
// Birches, lindens and maples in summer green, with a few darker spruces.
const leafColours = [0x5f8a3e, 0x6b9445, 0x557f3a, 0x739a4c].map(c => new T.Color(c))
const needleColour = new T.Color(0x34563a)
// Paving: granite-grey sidewalks and squares, darker asphalt cycle tracks, stone steps.
const pavingColours: Record<string, number> = {footway: 0xa9a59c, sidewalk: 0xb3aea4, pedestrian: 0xb8ab97,
  cycleway: 0x6e6a66, steps: 0x9a958c, path: 0xb09a7a}
const pathWidths: Record<string, number> = {footway: 2, path: 1.5, pedestrian: 4, steps: 2, cycleway: 2.2}
// Unknown roof colours: dark sheet metal on pitched roofs, as on most older inner-city houses.
const pitchedColour = new T.Color(0x4a4f50)
const quayColour = new T.Color(0x8a8780)
const stoneGrey = new T.Color(0xa8a49c)
function painted(geometry: T.BufferGeometry, colour: T.Color) {
  const count = geometry.getAttribute('position').count
  geometry.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count * 3}, (_, i) => [colour.r, colour.g, colour.b][i % 3]), 3))
  return geometry
}
function tagColour(value: string | undefined, fallback: T.Color) {
  if (!value) return fallback
  const colour = new T.Color()
  // OSM uses CSS colour names or #rrggbb; anything else keeps the default.
  if (/^#[0-9a-f]{6}$/i.test(value)) return colour.set(value)
  const name = value.toLowerCase().replace(/[\s_-]/g, '')
  return name in T.Color.NAMES ? colour.set(name as keyof typeof T.Color.NAMES) : fallback
}

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** A repeating window pattern: one window per 3 m of wall and one row per storey. */
function windowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#4a5a63'
  ctx.fillRect(18, 14, 28, 34)
  ctx.fillStyle = '#e8e4da'
  ctx.fillRect(31, 14, 2, 34)
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

/** A ground-floor shop bay: a sign band over a wide display window and a door. */
function shopTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#3b3f3d'
  ctx.fillRect(0, 4, 64, 9)
  ctx.fillStyle = '#2f4650'
  ctx.fillRect(5, 18, 38, 40)
  ctx.fillStyle = '#4c5a5e'
  ctx.fillRect(47, 22, 12, 42)
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = T.RepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

// Inner-city ground floors are a little taller than the storeys above and mostly shops.
const groundFloor = 4.2

/** Signed area of a ring in the X–Z plane; its sign tells which way the wall faces outward. */
function ringArea(ring: number[][]) {
  let area = 0
  for (let i = 0; i < ring.length - 1; i++) area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
  return area / 2
}

function ribbon(points: number[][], width: number, y: number) {
  const positions: number[] = [], index: number[] = []
  points.forEach(([x, z], i) => {
    const [ax, az] = points[Math.max(i - 1, 0)], [bx, bz] = points[Math.min(i + 1, points.length - 1)]
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz) || 1
    const nx = -dz / length * width / 2, nz = dx / length * width / 2
    positions.push(x + nx, y, z + nz, x - nx, y, z - nz)
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/**
 * A quay along a shoreline: a 1.6 m granite coping on the land side (left of travel) at 0.5 m,
 * and a wall face down to the water on the sea side.
 */
function quayEdge(points: number[][], width = 1.6, top = 0.5) {
  const land = points.map(([x, z], i) => {
    const [ax, az] = points[Math.max(i - 1, 0)], [bx, bz] = points[Math.min(i + 1, points.length - 1)]
    const length = Math.hypot(bx - ax, bz - az) || 1
    return [x + (bz - az) / length * width / 2, z - (bx - ax) / length * width / 2]
  })
  const coping = ribbon(land, width, top)
  const positions: number[] = [], index: number[] = []
  points.forEach(([x, z], i) => {
    positions.push(x, top, z, x, 0, z)
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
  })
  const wall = new T.BufferGeometry()
  wall.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  wall.setIndex(index)
  wall.computeVertexNormals()
  return mergeGeometries([coping, wall])
}

/** Two thin walls along the edges of a bridge deck `width` metres wide, from below the water up to 1 m. */
function parapets(points: number[][], width: number) {
  return [-1, 1].map(side => {
    const positions: number[] = [], index: number[] = []
    points.forEach(([x, z], i) => {
      const [ax, az] = points[Math.max(i - 1, 0)], [bx, bz] = points[Math.min(i + 1, points.length - 1)]
      const length = Math.hypot(bx - ax, bz - az) || 1
      const ex = x - (bz - az) / length * width / 2 * side, ez = z + (bx - ax) / length * width / 2 * side
      positions.push(ex, 1, ez, ex, -0.3, ez)
      if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
    })
    const wall = new T.BufferGeometry()
    wall.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    wall.setIndex(index)
    wall.computeVertexNormals()
    return wall
  })
}

/** Direction (radians, as for rotation.y) of the nearest polyline segment to a point. */
function nearestHeading(lines: number[][][], x: number, z: number) {
  let best = Infinity, heading = 0
  for (const points of lines) for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i]
    const dx = bx - ax, dz = bz - az, length2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / length2))
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z)
    if (d < best) { best = d; heading = Math.atan2(dx, dz) }
  }
  return heading
}

/** Catenary poles on both sides of the track every 35 m, with the contact wire 5.8 m up. Poles that would
 * stand on a street in `onStreet` move out to its edge. */
function catenary(points: number[][], onStreet: (x: number, z: number) => boolean = () => false) {
  const parts: T.BufferGeometry[] = []
  let carried = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i]
    const length = Math.hypot(bx - ax, bz - az)
    if (!length) continue
    const ux = (bx - ax) / length, uz = (bz - az) / length
    for (let at = (35 - carried) % 35; at < length; at += 35) {
      const [left, right] = [-1, 1].map(side => {
        const place = (d: number) => [ax + ux * at - uz * side * d, az + uz * at + ux * side * d] as const
        let reach = 3.4
        while (reach < 20 && onStreet(...place(reach))) reach += 0.4
        const [x, z] = place(reach)
        const pole = new T.CylinderGeometry(0.09, 0.12, 6.4, 6)
        pole.translate(x, 3.2, z)
        parts.push(pole)
        return reach
      })
      // The span wire across the track between the two poles.
      const span = new T.BoxGeometry(left + right, 0.04, 0.04)
      span.rotateY(-Math.atan2(uz, ux) + Math.PI / 2)
      const shift = (right - left) / 2
      span.translate(ax + ux * at - uz * shift, 6.2, az + uz * at + ux * shift)
      parts.push(span)
    }
    carried = (carried + length) % 35
    const wire = new T.BoxGeometry(0.03, 0.03, length)
    wire.rotateY(Math.atan2(ux, uz))
    wire.translate((ax + bx) / 2, 5.8, (az + bz) / 2)
    parts.push(wire)
  }
  return parts.map(part => part.toNonIndexed())
}

/** A glass stop shelter with a roof, set back from the kerb along the street. */
function shelter(x: number, z: number, heading: number, tram: boolean) {
  const glass = new T.BoxGeometry(tram ? 6 : 4, 2.3, 0.06)
  glass.translate(0, 1.15, 1.1)
  const roof = new T.BoxGeometry(tram ? 6.4 : 4.4, 0.12, 1.6)
  roof.translate(0, 2.4, 0.4)
  const parts = [glass, roof]
  if (tram) {
    // A raised island platform beside the track.
    const platform = new T.BoxGeometry(30, 0.25, 2.6)
    platform.translate(0, 0.12, 0.3)
    parts.push(platform)
  }
  return parts.map(part => {
    part.rotateY(heading + Math.PI / 2)
    part.translate(x, 0, z)
    return part.toNonIndexed()
  })
}

/** A flat polygon with holes at height y, coloured per vertex. */
function flatArea(area: {outer: number[][][], inner: number[][][]}, y: number, colour: T.Color) {
  const toVector = (ring: number[][]) => ring.map(([x, z]) => new T.Vector2(x, -z))
  return area.outer.map(ring => {
    const shape = new T.Shape(toVector(ring))
    shape.holes = area.inner.map(hole => new T.Path(toVector(hole)))
    const geometry = new T.ShapeGeometry(shape)
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(0, y, 0)
    geometry.deleteAttribute('uv')
    const count = geometry.getAttribute('position').count
    geometry.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count * 3}, (_, i) => [colour.r, colour.g, colour.b][i % 3]), 3))
    return geometry.toNonIndexed()
  })
}

/** One instance per tree: trunks and crowns share a geometry across all tiles. */
function treeInstances(trees: NonNullable<DistrictMap['trees']>, trunk: T.BufferGeometry, crown: T.BufferGeometry,
  cone: T.BufferGeometry, bark: T.Material, leaves: T.Material) {
  const trunks = new T.InstancedMesh(trunk, bark, trees.length)
  const broad = trees.filter(t => !t.needle), needle = trees.filter(t => t.needle)
  const crowns = new T.InstancedMesh(crown, leaves, Math.max(broad.length, 1))
  const cones = new T.InstancedMesh(cone, leaves, Math.max(needle.length, 1))
  crowns.count = broad.length; cones.count = needle.length
  const matrix = new T.Matrix4(), rotation = new T.Quaternion(), position = new T.Vector3(), scale = new T.Vector3()
  const counters = new Map([[crowns, 0], [cones, 0]])
  trees.forEach((tree, i) => {
    const [x, z] = tree.point
    const seed = hash(x.toFixed(2) + ',' + z.toFixed(2))
    // Untagged street trees are 7–12 m; the crown starts at about a third of the height.
    const height = tree.height ?? 7 + (seed % 500) / 100
    rotation.setFromAxisAngle(new T.Vector3(0, 1, 0), (seed % 628) / 100)
    trunks.setMatrixAt(i, matrix.compose(position.set(x, 0, z), rotation, scale.set(1, height * 0.45, 1)))
    const target = tree.needle ? cones : crowns, j = counters.get(target)!
    counters.set(target, j + 1)
    const width = tree.needle ? height * 0.28 : height * (0.3 + (seed >> 9) % 10 / 100)
    target.setMatrixAt(j, matrix.compose(position.set(x, height * (tree.needle ? 0.2 : 0.62), z), rotation,
      scale.set(width, tree.needle ? height * 0.85 : height * 0.42, width)))
    target.setColorAt(j, tree.needle ? needleColour : leafColours[seed % leafColours.length])
  })
  const meshes = [trunks, crowns, cones].filter(m => m.count)
  for (const mesh of meshes) {
    mesh.castShadow = true
    mesh.userData.shared = true
    mesh.computeBoundingSphere()
  }
  return meshes
}

function buildingGeometry(building: DistrictMap['buildings'][number]) {
  // A pitched roof sits on the walls: OSM height includes it, building:levels does not.
  const sloped = pitched(building.roof) && !building.inner.length ? pitchedRoof(building.outer[0], building.roof!) : undefined
  // A raised building part (a bridge storey, an upper setback) starts at its base.
  const lift = building.base ?? 0
  const height = Math.max(sloped && building.height && building.height > 0 ? Math.max(building.height - sloped.rise, 3) : buildingHeight(building), lift + 3)
  // A tagged building:colour is softened toward stone grey, so black glass or red brick keeps its windows readable.
  const colour = building.colour ? tagColour(building.colour, facades[hash(building.id) % facades.length]).clone().lerp(stoneGrey, 0.35)
    : facades[hash(building.id) % facades.length]
  const ledge = colour.clone().multiplyScalar(0.78)
  const positions: number[] = [], uvs: number[] = [], colours: number[] = []
  const shop: number[] = [], shopUvs: number[] = []
  // Buildings of three storeys or more get a shop ground floor on the street side and a cornice.
  const city = height - lift >= 9
  const base = city && !lift ? groundFloor : lift
  const quad = (out: number[], uv: number[], a: number[], b: number[], y0: number, y1: number, u0: number, u1: number, v0: number, v1: number) => {
    out.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1])
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)
  }
  const paint = (c: T.Color, n: number) => { for (let k = 0; k < n; k++) colours.push(c.r, c.g, c.b) }
  // Walls: u counts 3 m bays along the wall and v counts storeys, so windows line up.
  for (const [n, ring] of [...building.outer, ...building.inner].entries()) {
    const outer = n < building.outer.length
    // (-dz, dx) points into a ring with positive shoelace area in X–Z, so flip it there to face outward.
    const side = ringArea(ring) > 0 ? -1 : 1
    let along = 0
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1]
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      const u0 = along / 3, u1 = (along + length) / 3
      // Courtyard walls keep plain windows down to the ground.
      const shopFloor = city && outer && !lift
      const bottom = shopFloor ? base : lift
      quad(positions, uvs, a, b, bottom, height, u0, u1, 0, (height - bottom) / 3.2)
      paint(colour, 6)
      if (shopFloor) {
        const s0 = along / 5, s1 = (along + length) / 5
        quad(shop, shopUvs, a, b, 0, base, s0, s1, 0, 1)
      }
      if (city && outer && length > 0.5) {
        // A cornice: a 0.35 m ledge just under the roof edge.
        const nx = -(b[1] - a[1]) / length * 0.35 * side, nz = (b[0] - a[0]) / length * 0.35 * side
        const oa = [a[0] + nx, a[1] + nz], ob = [b[0] + nx, b[1] + nz]
        quad(positions, uvs, oa, ob, height - 0.7, height - 0.2, 0.02, 0.02, 0.02, 0.02)
        positions.push(a[0], height - 0.2, a[1], b[0], height - 0.2, b[1], ob[0], height - 0.2, ob[1],
          a[0], height - 0.2, a[1], ob[0], height - 0.2, ob[1], oa[0], height - 0.2, oa[1])
        positions.push(a[0], height - 0.7, a[1], ob[0], height - 0.7, ob[1], b[0], height - 0.7, b[1],
          a[0], height - 0.7, a[1], oa[0], height - 0.7, oa[1], ob[0], height - 0.7, ob[1])
        for (let k = 0; k < 12; k++) uvs.push(0.02, 0.02)
        paint(ledge, 18)
      }
      along += length
    }
  }
  if (sloped) {
    // Gable ends continue the wall up to the roof line, in plain plaster without windows.
    for (let i = 0; i < sloped.gables.length; i += 3) {
      positions.push(sloped.gables[i], sloped.gables[i + 1] + height, sloped.gables[i + 2])
      uvs.push(0.02, 0.02)
    }
    paint(colour, sloped.gables.length / 3)
  }
  const walls = new T.BufferGeometry()
  walls.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  walls.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  walls.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  walls.computeVertexNormals()
  // OSM names roof colours plainly ("red", "black"); soften them toward the usual roof, like the walls above.
  const plainRoof = sloped ? pitchedColour : roofColour
  const roofPaint = tagColour(building.roof?.colour, plainRoof).clone().lerp(plainRoof, 0.5)
  let roof: T.BufferGeometry
  if (sloped) {
    roof = new T.BufferGeometry()
    roof.setAttribute('position', new T.Float32BufferAttribute(sloped.roofs, 3))
    roof.translate(0, height, 0)
  } else {
    // Roof: the footprint with its courtyards cut out, at the top of the walls.
    const toVector = (ring: number[][]) => ring.map(([x, z]) => new T.Vector2(x, -z))
    const shape = new T.Shape(toVector(building.outer[0]))
    shape.holes = building.inner.map(ring => new T.Path(toVector(ring)))
    roof = new T.ShapeGeometry(shape)
    roof.rotateX(-Math.PI / 2)
    roof.translate(0, height, 0)
  }
  const count = roof.getAttribute('position').count
  roof.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count * 3}, (_, i) => [roofPaint.r, roofPaint.g, roofPaint.b][i % 3]), 3))
  roof.setAttribute('uv', new T.Float32BufferAttribute(new Array(count * 2).fill(0.02), 2))
  roof.deleteAttribute('normal')
  roof.computeVertexNormals()
  let front: T.BufferGeometry | undefined
  if (shop.length) {
    front = new T.BufferGeometry()
    front.setAttribute('position', new T.Float32BufferAttribute(shop, 3))
    front.setAttribute('uv', new T.Float32BufferAttribute(shopUvs, 2))
    front.computeVertexNormals()
  }
  const body = [walls.toNonIndexed(), roof.toNonIndexed()]
  if (lift) {
    // The underside of a raised part, in the cornice colour.
    const toVector = (ring: number[][]) => ring.map(([x, z]) => new T.Vector2(x, -z))
    const shape = new T.Shape(toVector(building.outer[0]))
    shape.holes = building.inner.map(ring => new T.Path(toVector(ring)))
    const under = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, lift, 0)
    const n = under.getAttribute('position').count
    under.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: n * 3}, (_, i) => [ledge.r, ledge.g, ledge.b][i % 3]), 3))
    under.setAttribute('uv', new T.Float32BufferAttribute(new Array(n * 2).fill(0.02), 2))
    body.push(under.toNonIndexed())
  }
  return {body, front}
}

/**
 * `exclude` leaves out roads and buildings that a drive already models in detail, and `streetY`
 * lowers the district's streets beneath a drive's own carriageway and pavements. `onStreet` tells where a
 * drive needs a clear carriageway, so tram poles stand beside it.
 */
export function createCityDistrict(map: DistrictMap, options: {radius?: number, keep?: number,
  exclude?: {roads?: ReadonlySet<number>, buildings?: ReadonlySet<string>}, streetY?: number, onStreet?: (x: number, z: number) => boolean} = {}) {
  const radius = options.radius ?? 420, keep = options.keep ?? 12, streetY = options.streetY ?? 0.05
  const skipRoads = options.exclude?.roads, skipBuildings = options.exclude?.buildings
  const tiles = partitionDistrict({...map,
    roads: skipRoads ? map.roads.filter(r => !skipRoads.has(r.id)) : map.roads,
    // A building part goes with the building that holds it.
    buildings: skipBuildings ? map.buildings.filter(b => !skipBuildings.has(b.host ?? b.id)) : map.buildings})
  const levels = groundLevels((map.areas ?? []).filter(a => a.kind !== 'water'))
  const group = new T.Group()
  const point = (id: number) => map.nodes[id]
  // Flat layers pull forward in depth so they never fight with the ground seen from far away.
  const asphalt = surfaceDetail(new T.MeshStandardMaterial({color: 0x3d4244, roughness: 0.95, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}), 'asphalt')
  const rails = new T.MeshStandardMaterial({color: 0x8e9696, metalness: 0.4, roughness: 0.5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8})
  // OSM rings run either way round, so walls are two-sided; their shadows use the back faces to avoid acne.
  const metal = new T.MeshStandardMaterial({color: 0x59625f, metalness: 0.5, roughness: 0.6})
  const shelterGlass = new T.MeshStandardMaterial({color: 0x9fb8c0, transparent: true, opacity: 0.55, roughness: 0.2})
  const facade = litWindows(new T.MeshStandardMaterial({vertexColors: true, map: windowTexture(), roughness: 0.9, side: T.DoubleSide, shadowSide: T.BackSide}), 'texture')
  const shopfront = new T.MeshStandardMaterial({color: 0xcfc8ba, map: shopTexture(), roughness: 0.7, side: T.DoubleSide})
  // Ground cover lies under the streets: a smaller depth pull than asphalt.
  const turf = stackedGround(new T.MeshStandardMaterial({vertexColors: true, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2}))
  const water = new T.MeshStandardMaterial({color: 0x4b7a8f, roughness: 0.15, metalness: 0.1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2})
  const bark = new T.MeshStandardMaterial({color: 0x5a4a3a, roughness: 1})
  const leaves = swaying(new T.MeshStandardMaterial({roughness: 0.9, flatShading: true}))
  // Unit shapes scaled per tree: a 1 m trunk, a round crown and a spruce cone.
  const trunk = new T.CylinderGeometry(0.12, 0.18, 1, 6).translate(0, 0.5, 0)
  // A crown of three lobes reads as a linden or maple rather than one ball (B-93).
  const crown = mergeGeometries([[0, 0, 0, 1], [0.45, 0.3, 0.2, 0.7], [-0.4, 0.25, -0.25, 0.72]].map(([x, y, z, r]) =>
    new T.IcosahedronGeometry(1, 1).scale(r, r, r).translate(x, y, z)))
  const cone = new T.ConeGeometry(1, 1, 7).translate(0, 0.5, 0)
  // A park bench 1.8 m long: seat, backrest and two leg frames, facing +Z.
  const wood = new T.MeshStandardMaterial({color: 0x6b4f36, roughness: 0.9})
  const bench = mergeGeometries([
    new T.BoxGeometry(1.8, 0.06, 0.45).translate(0, 0.45, 0),
    new T.BoxGeometry(1.8, 0.35, 0.05).translate(0, 0.72, -0.22),
    new T.BoxGeometry(0.06, 0.45, 0.45).translate(-0.8, 0.22, 0),
    new T.BoxGeometry(0.06, 0.45, 0.45).translate(0.8, 0.22, 0),
  ])
  const built = new Map<TileKey, {mesh: T.Group, scenery?: T.Group, used: number}>()
  let frame = 0

  function buildScenery(tile: DistrictTile<DistrictMap>) {
    const mesh = new T.Group()
    if (tile.trees.length) mesh.add(...treeInstances(tile.trees, trunk, crown, cone, bark, leaves))
    if (tile.benches.length) {
      const streets = tile.paths.map(p => p.points)
      const benches = new T.InstancedMesh(bench, wood, tile.benches.length)
      const matrix = new T.Matrix4()
      tile.benches.forEach((b, i) => {
        // Untagged benches face across the nearest footpath.
        const heading = b.heading ?? nearestHeading(streets, b.point[0], b.point[1]) + Math.PI / 2
        benches.setMatrixAt(i, matrix.makeRotationY(heading).setPosition(b.point[0], 0, b.point[1]))
      })
      benches.userData.shared = true
      benches.computeBoundingSphere()
      mesh.add(benches)
    }
    return mesh
  }

  function build(tile: DistrictTile<DistrictMap>) {
    const mesh = new T.Group()
    // Ground cover from large to small, overlapping ones 5 mm apart, so a lawn shows over its park
    // without flicker. All stay under the paving at 42 mm.
    const ground = tile.areas.filter(a => a.kind !== 'water').flatMap(area =>
      flatArea(area, 0.01 + Math.min(levels.get(area) ?? 0, 6) * 0.005, new T.Color(groundColours[area.kind] ?? groundColours.grass)))
    // Squares and footpaths are paved over the lawns, in the same merged mesh (no extra draw call).
    ground.push(...tile.squares.flatMap(square => flatArea(square, 0.042, new T.Color(pavingColours.pedestrian))))
    for (const path of tile.paths) {
      const paving = new T.Color(pavingColours[path.sidewalk ? 'sidewalk' : path.kind] ?? pavingColours.footway)
      const strip = ribbon(path.points, path.width ?? pathWidths[path.kind] ?? 2, path.kind === 'cycleway' ? 0.046 : 0.044).toNonIndexed()
      const count = strip.getAttribute('position').count
      strip.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count * 3}, (_, i) => [paving.r, paving.g, paving.b][i % 3]), 3))
      ground.push(strip)
    }
    // A granite quay along the mapped shoreline (the land lies on its left), and a concrete deck edge
    // with a 1 m parapet on both sides of each bridge: painted into the ground mesh, no extra draw call.
    const stone = [...tile.coast.map(line => quayEdge(line.points))]
    for (const road of tile.roads) if (road.bridge) {
      const lanes = (road.forward?.lanes ?? 0) + (road.backward?.lanes ?? 0)
      stone.push(...parapets(road.nodes.map(point), Math.max(lanes, 1) * laneWidth + 1))
    }
    ground.push(...stone.map(geometry => painted(geometry.index ? geometry.toNonIndexed() : geometry, quayColour)))
    if (ground.length) {
      const lawns = new T.Mesh(mergeGeometries(ground), turf)
      lawns.receiveShadow = true
      mesh.add(lawns)
    }
    const pools = tile.areas.filter(a => a.kind === 'water').flatMap(area => flatArea(area, 0.045, new T.Color(0xffffff)))
    if (pools.length) mesh.add(new T.Mesh(mergeGeometries(pools), water))
    const roads = tile.roads.map(road => {
      const lanes = (road.forward?.lanes ?? 0) + (road.backward?.lanes ?? 0)
      return ribbon(road.nodes.map(point), Math.max(lanes, 1) * laneWidth + 1, streetY)
    })
    if (roads.length) mesh.add(new T.Mesh(mergeGeometries(roads), asphalt))
    // Helsinki trams run on metre gauge: two rails 1 m apart.
    const tracks = tile.tram.flatMap(line => {
      const points = line.nodes.map(point)
      return [-0.5, 0.5].map(offset => {
        const shifted = points.map(([x, z], i) => {
          const [ax, az] = points[Math.max(i - 1, 0)], [bx, bz] = points[Math.min(i + 1, points.length - 1)]
          const length = Math.hypot(bx - ax, bz - az) || 1
          return [x - (bz - az) / length * offset, z + (bx - ax) / length * offset]
        })
        return ribbon(shifted, 0.09, streetY + 0.03)
      })
    })
    if (tracks.length) mesh.add(new T.Mesh(mergeGeometries(tracks), rails))
    const wires = tile.tram.flatMap(line => catenary(line.nodes.map(point), options.onStreet))
    if (wires.length) mesh.add(new T.Mesh(mergeGeometries(wires.map(w => { w.deleteAttribute('uv'); return w })), metal))
    const streets = [...tile.roads, ...tile.tram].map(way => way.nodes.map(point))
    const shelters = tile.stops.flatMap(stop =>
      shelter(stop.point[0], stop.point[1], nearestHeading(streets, stop.point[0], stop.point[1]), stop.kind === 'tram'))
    if (shelters.length) mesh.add(new T.Mesh(mergeGeometries(shelters.map(w => { w.deleteAttribute('uv'); return w })), shelterGlass))
    const parts: T.BufferGeometry[] = [], fronts: T.BufferGeometry[] = []
    for (const b of tile.buildings) {
      try {
        const built = buildingGeometry(b)
        parts.push(...built.body)
        if (built.front) fronts.push(built.front)
      } catch { /* A broken outline is skipped. */ }
    }
    if (parts.length) {
      const buildings = new T.Mesh(mergeGeometries(parts), facade)
      buildings.castShadow = buildings.receiveShadow = true
      mesh.add(buildings)
    }
    if (fronts.length) {
      const shops = new T.Mesh(mergeGeometries(fronts), shopfront)
      shops.receiveShadow = true
      mesh.add(shops)
    }
    mesh.name = 'tile ' + tile.key
    return mesh
  }

  function dispose(mesh: T.Group) {
    mesh.traverse(child => {
      if (child instanceof T.InstancedMesh) child.dispose()
      else if (child instanceof T.Mesh && !child.userData.shared) child.geometry.dispose()
    })
    group.remove(mesh)
  }

  return {
    group,
    tileCount: tiles.size,
    /** Shows the tiles within the radius of (x, z), building missing ones, and drops the oldest unused ones. */
    update(x: number, z: number, low = false) {
      frame++
      const wanted = new Set(tilesAround(x, z, radius))
      for (const key of wanted) {
        const tile = tiles.get(key)
        if (!tile) continue
        let entry = built.get(key)
        if (!entry) {
          entry = {mesh: build(tile), used: frame}
          built.set(key, entry)
          group.add(entry.mesh)
        }
        entry.used = frame
        entry.mesh.visible = true
        // Auto quality can drop mid-drive. Keep the street and building
        // meshes and create the optional instances only when first needed.
        if (!low && !entry.scenery && (tile.trees.length || tile.benches.length)) {
          entry.scenery = buildScenery(tile)
          entry.mesh.add(entry.scenery)
        }
        if (entry.scenery) entry.scenery.visible = !low
      }
      for (const [key, entry] of built) if (!wanted.has(key)) entry.mesh.visible = false
      const idle = [...built].filter(([key]) => !wanted.has(key)).sort((a, b) => a[1].used - b[1].used)
      while (built.size > Math.max(keep, wanted.size) && idle.length) {
        const [key, entry] = idle.shift()!
        dispose(entry.mesh)
        built.delete(key)
      }
      return {shown: [...wanted].filter(key => built.has(key)).length, built: built.size}
    },
    dispose() {
      for (const {mesh} of built.values()) dispose(mesh)
      built.clear()
      asphalt.dispose(); rails.dispose(); turf.dispose(); water.dispose(); bark.dispose(); leaves.dispose()
      trunk.dispose(); crown.dispose(); cone.dispose(); bench.dispose(); wood.dispose()
       metal.dispose(); shelterGlass.dispose(); facade.map?.dispose(); facade.dispose(); shopfront.map?.dispose(); shopfront.dispose()
    },
  }
}
