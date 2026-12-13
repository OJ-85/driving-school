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
    if (!found) tiles.set(key, found = {key, col, row, roads: [], tram: [], buildings: [], stops: [], trees: [], areas: [], coast: []})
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
  // Like buildings, an area and a shoreline belong to the tile of their first point.
  for (const area of map.areas ?? []) {
    const [c, r] = tileOf(area.outer[0][0][0], area.outer[0][0][1], size)
    tile(c, r).areas.push(area)
  }
  for (const line of map.coast ?? []) {
    const [c, r] = tileOf(line.points[0][0], line.points[0][1], size)
    tile(c, r).coast.push(line)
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
  const areas = map.areas?.filter(area => !area.outer.some(ring => ring.some(([x, z]) => near(x, z))) &&
    !corridor.some(line => line.some(([x, z]) => area.outer.some(ring => insideRing(x, z, ring)))))
  return {...map, trees, areas}
}
