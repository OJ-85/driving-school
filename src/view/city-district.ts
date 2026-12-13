import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildingHeight, partitionDistrict, tilesAround, type DistrictTile, type TileKey } from '../content/city-tiles'

// Builds an imported OSM district (Kamppi) as 3D tiles around a point (backlog B-68, B-83).
// Each tile merges its streets, tram rails and buildings into a handful of meshes, and tiles
// far from the camera are disposed again, keeping a few recent ones for quick returns.

type Side = {lanes: number} | null
export interface DistrictMap {
  nodes: Record<string, number[]>
  roads: {id: number, nodes: number[], forward: Side, backward: Side, cars?: boolean}[]
  tram: {id: number, nodes: number[]}[]
  buildings: {id: string, outer: number[][][], inner: number[][][], height?: number, levels?: number}[]
  stops?: {id: number, kind: string, point: number[]}[]
}

const laneWidth = 3.2
// Plaster and stone colours typical of the inner city: ochre, pale yellow, grey, brick and pink.
const facades = [0xd8c08f, 0xe3d6a8, 0xb9b4a9, 0xc98d6b, 0xd9b3a3, 0xc7c2b4, 0xa79a86, 0xe0cfb8].map(c => new T.Color(c))
const roofColour = new T.Color(0x4d5354)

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

/** Catenary poles on both sides of the track every 35 m, with the contact wire 5.8 m up. */
function catenary(points: number[][]) {
  const parts: T.BufferGeometry[] = []
  let carried = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i]
    const length = Math.hypot(bx - ax, bz - az)
    if (!length) continue
    const ux = (bx - ax) / length, uz = (bz - az) / length
    for (let at = (35 - carried) % 35; at < length; at += 35) {
      for (const side of [-1, 1]) {
        const pole = new T.CylinderGeometry(0.09, 0.12, 6.4, 6)
        pole.translate(ax + ux * at - uz * side * 3.4, 3.2, az + uz * at + ux * side * 3.4)
        parts.push(pole)
      }
      // The span wire across the track between the two poles.
      const span = new T.BoxGeometry(6.8, 0.04, 0.04)
      span.rotateY(-Math.atan2(uz, ux) + Math.PI / 2)
      span.translate(ax + ux * at, 6.2, az + uz * at)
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

function buildingGeometry(building: DistrictMap['buildings'][number]) {
  const height = buildingHeight(building)
  const colour = facades[hash(building.id) % facades.length]
  const positions: number[] = [], uvs: number[] = [], colours: number[] = []
  // Walls: u counts 3 m bays along the wall and v counts storeys, so windows line up.
  for (const ring of [...building.outer, ...building.inner]) {
    let along = 0
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[i + 1]
      const length = Math.hypot(bx - ax, bz - az)
      const u0 = along / 3, u1 = (along + length) / 3, v = height / 3.2
      positions.push(ax, 0, az, bx, 0, bz, bx, height, bz, ax, 0, az, bx, height, bz, ax, height, az)
      uvs.push(u0, 0, u1, 0, u1, v, u0, 0, u1, v, u0, v)
      for (let k = 0; k < 6; k++) colours.push(colour.r, colour.g, colour.b)
      along += length
    }
  }
  const walls = new T.BufferGeometry()
  walls.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  walls.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  walls.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  walls.computeVertexNormals()
  // Roof: the footprint with its courtyards cut out, at the top of the walls.
  const toVector = (ring: number[][]) => ring.map(([x, z]) => new T.Vector2(x, -z))
  const shape = new T.Shape(toVector(building.outer[0]))
  shape.holes = building.inner.map(ring => new T.Path(toVector(ring)))
  const roof = new T.ShapeGeometry(shape)
  roof.rotateX(-Math.PI / 2)
  roof.translate(0, height, 0)
  const count = roof.getAttribute('position').count
  roof.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: count * 3}, (_, i) => [roofColour.r, roofColour.g, roofColour.b][i % 3]), 3))
  roof.setAttribute('uv', new T.Float32BufferAttribute(new Array(count * 2).fill(0.02), 2))
  roof.deleteAttribute('normal')
  roof.computeVertexNormals()
  return [walls.toNonIndexed(), roof.toNonIndexed()]
}

export function createCityDistrict(map: DistrictMap, options: {radius?: number, keep?: number} = {}) {
  const radius = options.radius ?? 420, keep = options.keep ?? 12
  const tiles = partitionDistrict(map)
  const group = new T.Group()
  const point = (id: number) => map.nodes[id]
  // Flat layers pull forward in depth so they never fight with the ground seen from far away.
  const asphalt = new T.MeshStandardMaterial({color: 0x3d4244, roughness: 0.95, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4})
  const rails = new T.MeshStandardMaterial({color: 0x8e9696, metalness: 0.4, roughness: 0.5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8})
  // OSM rings run either way round, so walls are two-sided; their shadows use the back faces to avoid acne.
  const metal = new T.MeshStandardMaterial({color: 0x59625f, metalness: 0.5, roughness: 0.6})
  const shelterGlass = new T.MeshStandardMaterial({color: 0x9fb8c0, transparent: true, opacity: 0.55, roughness: 0.2})
  const facade = new T.MeshStandardMaterial({vertexColors: true, map: windowTexture(), roughness: 0.9, side: T.DoubleSide, shadowSide: T.BackSide})
  const built = new Map<TileKey, {mesh: T.Group, used: number}>()
  let frame = 0

  function build(tile: DistrictTile<DistrictMap>) {
    const mesh = new T.Group()
    const roads = tile.roads.map(road => {
      const lanes = (road.forward?.lanes ?? 0) + (road.backward?.lanes ?? 0)
      return ribbon(road.nodes.map(point), Math.max(lanes, 1) * laneWidth + 1, 0.05)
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
        return ribbon(shifted, 0.09, 0.08)
      })
    })
    if (tracks.length) mesh.add(new T.Mesh(mergeGeometries(tracks), rails))
    const wires = tile.tram.flatMap(line => catenary(line.nodes.map(point)))
    if (wires.length) mesh.add(new T.Mesh(mergeGeometries(wires.map(w => { w.deleteAttribute('uv'); return w })), metal))
    const streets = [...tile.roads, ...tile.tram].map(way => way.nodes.map(point))
    const shelters = tile.stops.flatMap(stop =>
      shelter(stop.point[0], stop.point[1], nearestHeading(streets, stop.point[0], stop.point[1]), stop.kind === 'tram'))
    if (shelters.length) mesh.add(new T.Mesh(mergeGeometries(shelters.map(w => { w.deleteAttribute('uv'); return w })), shelterGlass))
    const parts = tile.buildings.flatMap(b => {
      try { return buildingGeometry(b) } catch { return [] }
    })
    if (parts.length) {
      const buildings = new T.Mesh(mergeGeometries(parts), facade)
      buildings.castShadow = buildings.receiveShadow = true
      mesh.add(buildings)
    }
    mesh.name = 'tile ' + tile.key
    return mesh
  }

  function dispose(mesh: T.Group) {
    mesh.traverse(child => { if (child instanceof T.Mesh) child.geometry.dispose() })
    group.remove(mesh)
  }

  return {
    group,
    tileCount: tiles.size,
    /** Shows the tiles within the radius of (x, z), building missing ones, and drops the oldest unused ones. */
    update(x: number, z: number) {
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
      asphalt.dispose(); rails.dispose(); metal.dispose(); shelterGlass.dispose(); facade.map?.dispose(); facade.dispose()
    },
  }
}
