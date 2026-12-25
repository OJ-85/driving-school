// Splits an imported city district into square tiles so a view can build and drop
// geometry around the car instead of loading the whole district at once (backlog B-83).
// Coordinates are metres from the extract centre, X east and Z south.

export const tileSize = 250
export type TileKey = `${number},${number}`

export interface DistrictSource {
  nodes: Record<string, number[]>
  roads: {id: number, nodes: number[]}[]
  tram: {id: number, nodes: number[]}[]
  buildings: {id: string, outer: number[][][]}[]
  stops?: {id: number, kind: string, point: number[]}[]
  /** Landscape layer: trees, green and water areas, shoreline (points in metres, not node ids). */
  trees?: {point: number[]}[]
  areas?: {id: string, outer: number[][][]}[]
  coast?: {id: number, points: number[][]}[]
  /** Details layer: footpaths (points in metres), pedestrian squares and benches. */
  paths?: {id: number, points: number[][]}[]
  squares?: {id: string, outer: number[][][]}[]
  benches?: {point: number[]}[]
}

export interface DistrictTile<D extends DistrictSource> {
  key: TileKey
  col: number
  row: number
  roads: D['roads'][number][]
  tram: D['tram'][number][]
  buildings: D['buildings'][number][]
  stops: NonNullable<D['stops']>[number][]
  trees: NonNullable<D['trees']>[number][]
  areas: NonNullable<D['areas']>[number][]
  coast: NonNullable<D['coast']>[number][]
  paths: NonNullable<D['paths']>[number][]
  squares: NonNullable<D['squares']>[number][]
  benches: NonNullable<D['benches']>[number][]
}

export const tileOf = (x: number, z: number, size = tileSize) => [Math.floor(x / size), Math.floor(z / size)] as const
export const keyOf = (col: number, row: number): TileKey => `${col},${row}`

/** Every tile a polyline's bounding box touches, so a long road is drawn wherever it is seen. */
function tilesOfPoints(points: number[][], size: number) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity
  for (const [x, z] of points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x)
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z)
  }
  const [c0, r0] = tileOf(minX, minZ, size), [c1, r1] = tileOf(maxX, maxZ, size)
  const keys: [number, number][] = []
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) keys.push([c, r])
  return keys
}

/**
 * Roads and tram lines are split per segment, so each tile holds only the pieces inside it.
 * A building belongs to the one tile that holds its first outline point, so it is built once.
 */
export function partitionDistrict<D extends DistrictSource>(map: D, size = tileSize) {
  const tiles = new Map<TileKey, DistrictTile<D>>()
  const tile = (col: number, row: number) => {
    const key = keyOf(col, row)
    let found = tiles.get(key)
    if (!found) tiles.set(key, found = {key, col, row, roads: [], tram: [], buildings: [], stops: [], trees: [], areas: [], coast: [], paths: [], squares: [], benches: []})
    return found
  }
  const point = (id: number) => {
    const p = map.nodes[id]
    if (!p) throw Error('Missing node ' + id)
    return p
  }
  const split = <W extends {id: number, nodes: number[]}>(way: W, into: 'roads' | 'tram') => {
    for (let i = 0; i < way.nodes.length - 1; i++) {
      const nodes = [way.nodes[i], way.nodes[i + 1]]
      for (const [c, r] of tilesOfPoints(nodes.map(point), size)) {
        const list = tile(c, r)[into] as unknown as W[]
        const last = list.at(-1)
        // Consecutive segments of the same way in the same tile stay one polyline.
        if (last && last.id === way.id && last.nodes.at(-1) === nodes[0]) last.nodes.push(nodes[1])
        else list.push({...way, nodes})
      }
    }
  }
  for (const road of map.roads) split(road, 'roads')
  for (const line of map.tram) split(line, 'tram')
  for (const building of map.buildings) {
    const [x, z] = building.outer[0][0]
    const [c, r] = tileOf(x, z, size)
    tile(c, r).buildings.push(building)
  }
  for (const stop of map.stops ?? []) {
    const [c, r] = tileOf(stop.point[0], stop.point[1], size)
    tile(c, r).stops.push(stop)
  }
  for (const tree of map.trees ?? []) {
    const [c, r] = tileOf(tree.point[0], tree.point[1], size)
    tile(c, r).trees.push(tree)
  }
  // Like buildings, an area belongs to the tile of its first point. The importer cuts the sea into tiles.
  for (const area of map.areas ?? []) {
    const [c, r] = tileOf(area.outer[0][0][0], area.outer[0][0][1], size)
    tile(c, r).areas.push(area)
  }
  // A shoreline runs for kilometres, so it is split per segment like a road: each tile draws its own quay.
  for (const line of map.coast ?? []) {
    for (let i = 0; i < line.points.length - 1; i++) {
      const points = [line.points[i], line.points[i + 1]]
      for (const [c, r] of tilesOfPoints(points, size)) {
        const list = tile(c, r).coast
        const last = list.at(-1)
        if (last && last.id === line.id && last.points.at(-1) === points[0]) last.points.push(points[1])
        else list.push({...line, points})
      }
    }
  }
  for (const path of map.paths ?? []) {
    const [c, r] = tileOf(path.points[0][0], path.points[0][1], size)
    tile(c, r).paths.push(path)
  }
  for (const square of map.squares ?? []) {
    const [c, r] = tileOf(square.outer[0][0][0], square.outer[0][0][1], size)
    tile(c, r).squares.push(square)
  }
  for (const bench of map.benches ?? []) {
    const [c, r] = tileOf(bench.point[0], bench.point[1], size)
    tile(c, r).benches.push(bench)
  }
  return tiles
}

/** Tile keys within `radius` metres of a point, nearest first. */
export function tilesAround(x: number, z: number, radius: number, size = tileSize) {
  const [c0, r0] = tileOf(x - radius, z - radius, size), [c1, r1] = tileOf(x + radius, z + radius, size)
  const keys: {key: TileKey, distance: number}[] = []
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) {
    const dx = Math.max(c * size - x, 0, x - (c + 1) * size), dz = Math.max(r * size - z, 0, z - (r + 1) * size)
    const distance = Math.hypot(dx, dz)
    if (distance <= radius) keys.push({key: keyOf(c, r), distance})
  }
  return keys.sort((a, b) => a.distance - b.distance).map(k => k.key)
}

/** Building height in metres: OSM height, else storeys, else six inner-city storeys. */
export function buildingHeight(building: {height?: number, levels?: number}) {
  if (building.height && building.height > 0) return building.height
  const levels = building.levels && building.levels > 0 ? building.levels : 6
  return levels * 3.2 + 1.2
}

function segmentDistance(x: number, z: number, a: number[], b: number[]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = dx * dx + dz * dz
  const t = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length)) : 0
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)
}

function insideRing(x: number, z: number, ring: number[][]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j]
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside
  }
  return inside
}

/**
 * Drops the trees and ground areas that would stand on a drive's own modelled streets:
 * trees within `margin` metres of a corridor line, and areas that reach that close or enclose it.
 */
export function clearCorridor<D extends DistrictSource>(map: D, corridor: number[][][], margin: number): D {
  const near = (x: number, z: number) => corridor.some(line =>
    line.some((p, i) => i > 0 && segmentDistance(x, z, line[i - 1], p) < margin))
  const trees = map.trees?.filter(t => !near(t.point[0], t.point[1]))
  const clear = (area: {outer: number[][][]}) => !area.outer.some(ring => ring.some(([x, z]) => near(x, z))) &&
    !corridor.some(line => line.some(([x, z]) => area.outer.some(ring => insideRing(x, z, ring))))
  const areas = map.areas?.filter(clear), squares = map.squares?.filter(clear)
  // The drive draws its own pavements, so footpaths that come near its streets are left out.
  // Long segments are sampled every 4 m, so a sidewalk running beside the street is caught too.
  const paths = map.paths?.filter(path => !path.points.some(([x, z], i) => {
    if (near(x, z)) return true
    if (!i) return false
    const [ax, az] = path.points[i - 1], steps = Math.floor(Math.hypot(x - ax, z - az) / 4)
    for (let k = 1; k <= steps; k++) if (near(ax + (x - ax) * k / (steps + 1), az + (z - az) * k / (steps + 1))) return true
    return false
  }))
  const benches = map.benches?.filter(b => !near(b.point[0], b.point[1]))
  return {...map, trees, areas, paths, squares, benches}
}

/**
 * Adds the details extract (kamppi-details-v1.json) to a district: footpaths, squares and benches,
 * and each building's roof tags by its id.
 */
export function withDetails<B extends {id: string}, D extends DistrictSource & {buildings: B[]}, R>(map: D,
  details: {paths: NonNullable<DistrictSource['paths']>, squares: NonNullable<DistrictSource['squares']>,
    benches: NonNullable<DistrictSource['benches']>, roofs: Record<string, R>}) {
  return {...map, paths: details.paths, squares: details.squares, benches: details.benches,
    buildings: map.buildings.map(b => details.roofs[b.id] ? {...b, roof: details.roofs[b.id]} : b)}
}

/**
 * Adds the building parts extract (kamppi-parts-v1.json) to a district: each part is drawn as a
 * building with its own base, height and roof, and the buildings the parts fully cover are left out.
 */
export function withParts<B extends {id: string}, D extends DistrictSource & {buildings: B[]}, P extends {id: string}>(map: D,
  parts: {parts: P[], hosts: string[]}) {
  const hosts = new Set(parts.hosts)
  return {...map, buildings: [...map.buildings.filter(b => !hosts.has(b.id)), ...parts.parts as unknown as B[]]}
}

type GroundArea = {outer: number[][][], inner?: number[][][]}

/**
 * How many layers each ground area lies above the bare ground: one more than the highest earlier area it
 * overlaps, so areas that share ground never share a height, and few heights are needed. The importer
 * sorts areas from large to small.
 */
export function groundLevels<A extends GroundArea>(areas: readonly A[]) {
  const levels = new Map<A, number>()
  const placed = areas.map(area => {
    const xs = area.outer.flatMap(ring => ring.map(p => p[0])), zs = area.outer.flatMap(ring => ring.map(p => p[1]))
    const least = (values: number[]) => values.reduce((a, b) => Math.min(a, b), Infinity)
    const most = (values: number[]) => values.reduce((a, b) => Math.max(a, b), -Infinity)
    return {area, minX: least(xs), maxX: most(xs), minZ: least(zs), maxZ: most(zs), level: 0}
  })
  placed.forEach((a, i) => {
    for (let j = 0; j < i; j++) {
      const b = placed[j]
      if (b.level < a.level || a.minX >= b.maxX || b.minX >= a.maxX || a.minZ >= b.maxZ || b.minZ >= a.maxZ) continue
      if (overlaps(a.area, b.area)) a.level = b.level + 1
    }
    levels.set(a.area, a.level)
  })
  return levels
}

function overlaps(a: GroundArea, b: GroundArea) {
  const covers = (area: GroundArea, [x, z]: number[]) =>
    area.outer.some(ring => insideRing(x, z, ring)) && !area.inner?.some(ring => insideRing(x, z, ring))
  if (b.outer.some(ring => ring.some(p => covers(a, p))) || a.outer.some(ring => ring.some(p => covers(b, p)))) return true
  const rings = (area: GroundArea) => [...area.outer, ...area.inner ?? []]
  return rings(a).some(r => rings(b).some(s => r.some((p, i) => i > 0 && s.some((q, j) => j > 0 && crosses(r[i - 1], p, s[j - 1], q)))))
}

/** True when two segments cross at a point inside both; touching ends do not count. */
function crosses(a: number[], b: number[], c: number[], d: number[]) {
  const side = (o: number[], p: number[], q: number[]) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
}
