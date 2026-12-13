import * as T from 'three'

// Pitched roofs for imported OSM buildings (backlog B-68), from the details extract's roof tags.
// A roof is the lowest of a few sloping planes over the footprint ("min of planes"): two planes
// make a gable, four a hip or pyramid, eight a cone or dome, one a skillion. Each plane covers the
// part of the footprint where it is lowest, so any footprint shape gets a closed roof, and the
// gable ends are filled with wall up to the roof line.

export interface RoofTags {
  shape?: string
  height?: number
  levels?: number
  colour?: string
  across?: boolean
  direction?: number
}

type Plane = {dx: number, dz: number, offset: number, extent: number}

const gableShapes = new Set(['gabled', 'gambrel', 'round', 'saltbox', 'double_saltbox', 'quadruple_saltbox'])
const hipShapes = new Set(['hipped', 'side_hipped', 'half-hipped', 'mansard'])
const pointShapes = new Set(['pyramidal'])
const roundShapes = new Set(['dome', 'cone', 'onion'])

/** True when the tags describe a roof that is not flat and this module can model. */
export function pitched(roof: RoofTags | undefined) {
  const shape = roof?.shape
  return !!shape && (gableShapes.has(shape) || hipShapes.has(shape) || pointShapes.has(shape) || roundShapes.has(shape) || shape === 'skillion')
}

/** Ridge frame: the centre of the footprint's box along its longest wall, the ridge axis and half sizes. */
function frame(ring: number[][], across: boolean) {
  let best = 0, ux = 1, uz = 0
  for (let i = 1; i < ring.length; i++) {
    const dx = ring[i][0] - ring[i - 1][0], dz = ring[i][1] - ring[i - 1][1], length = Math.hypot(dx, dz)
    if (length > best) { best = length; ux = dx / length; uz = dz / length }
  }
  const box = (ax: number, az: number) => {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity
    for (const [x, z] of ring) {
      const a = x * ax + z * az, b = -x * az + z * ax
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b)
    }
    return {a0, a1, b0, b1}
  }
  let {a0, a1, b0, b1} = box(ux, uz)
  // The ridge runs along the longer side, or across it when tagged so.
  if ((a1 - a0 < b1 - b0) !== across) {
    [ux, uz] = [-uz, ux]
    ;({a0, a1, b0, b1} = box(ux, uz))
  }
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2
  return {cx: ca * ux - cb * uz, cz: ca * uz + cb * ux, ux, uz, along: (a1 - a0) / 2, half: (b1 - b0) / 2}
}

/** Rise of the roof above the wall top: tagged height, else roof storeys, else a pitch suited to its span. */
export function roofRise(roof: RoofTags, ring: number[][]) {
  if (roof.height !== undefined && roof.height > 0) return roof.height
  if (roof.levels !== undefined && roof.levels > 0) return roof.levels * 2.8
  const {along, half} = frame(ring, !!roof.across)
  const shape = roof.shape ?? ''
  if (shape === 'skillion') return Math.min(half * 0.5, 3)
  if (pointShapes.has(shape) || roundShapes.has(shape)) return Math.min(Math.min(along, half) * 0.9, 9)
  // About 35 degrees, as on the older inner-city roofs.
  return Math.min(half * 0.7, 7)
}

function planes(roof: RoofTags, ring: number[][]) {
  const f = frame(ring, !!roof.across)
  const {ux, uz, along, half} = f
  // Perpendicular to the ridge.
  const sx = -uz, sz = ux
  const list: Plane[] = []
  const shape = roof.shape ?? ''
  const extentAlong = (dx: number, dz: number) => Math.max(...ring.map(([x, z]) => (x - f.cx) * dx + (z - f.cz) * dz), 0.1)
  if (shape === 'skillion') {
    // roof:direction is the compass direction the slope faces (X east, Z south); else across the ridge.
    const angle = roof.direction !== undefined ? roof.direction * Math.PI / 180 : undefined
    const dx = angle !== undefined ? Math.sin(angle) : sx, dz = angle !== undefined ? -Math.cos(angle) : sz
    const e = extentAlong(dx, dz), back = extentAlong(-dx, -dz)
    list.push({dx, dz, offset: -back, extent: e + back})
  } else if (roundShapes.has(shape)) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, dx = Math.cos(a), dz = Math.sin(a)
      list.push({dx, dz, offset: 0, extent: extentAlong(dx, dz)})
    }
  } else {
    for (const side of [1, -1]) list.push({dx: sx * side, dz: sz * side, offset: 0, extent: Math.max(half, 0.1)})
    if (hipShapes.has(shape)) for (const side of [1, -1])
      list.push({dx: ux * side, dz: uz * side, offset: Math.max(along - half, 0), extent: Math.max(half, 0.1)})
    if (pointShapes.has(shape)) for (const side of [1, -1])
      list.push({dx: ux * side, dz: uz * side, offset: 0, extent: Math.max(along, 0.1)})
  }
  return {cx: f.cx, cz: f.cz, list}
}

/** Builds roof triangles and gable-wall quads for one outer ring; heights are above the wall top. */
export function pitchedRoof(ring: number[][], roof: RoofTags) {
  const open = ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1] ? ring.slice(0, -1) : ring
  const rise = roofRise(roof, ring)
  const {cx, cz, list} = planes(roof, ring)
  const height = (p: Plane, x: number, z: number) => rise * (1 - ((x - cx) * p.dx + (z - cz) * p.dz - p.offset) / p.extent)
  const top = (x: number, z: number) => Math.max(0, Math.min(...list.map(p => height(p, x, z))))
  const roofs: number[] = [], gables: number[] = []
  // Each plane's piece: the footprint clipped to where that plane is the lowest (Sutherland–Hodgman).
  for (const [k, plane] of list.entries()) {
    let piece = open
    for (const [j, other] of list.entries()) {
      if (j === k || !piece.length) continue
      const d = (x: number, z: number) => height(plane, x, z) - height(other, x, z)
      const next: number[][] = []
      for (let i = 0; i < piece.length; i++) {
        const a = piece[i], b = piece[(i + 1) % piece.length]
        const da = d(a[0], a[1]), db = d(b[0], b[1])
        if (da <= 1e-9) next.push(a)
        if ((da < -1e-9 && db > 1e-9) || (da > 1e-9 && db < -1e-9)) {
          const t = da / (da - db)
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        }
      }
      piece = next
    }
    if (piece.length < 3) continue
    const contour = piece.map(([x, z]) => new T.Vector2(x, z))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) {
      // Wind each triangle to face up, as the flat roofs do, so lighting and shadow sides match.
      const [pa, pb, pc] = [piece[a], piece[b], piece[c]]
      const up = (pc[1] - pb[1]) * (pa[0] - pb[0]) - (pc[0] - pb[0]) * (pa[1] - pb[1]) > 0
      for (const [x, z] of up ? [pa, pb, pc] : [pa, pc, pb]) roofs.push(x, Math.max(0, height(plane, x, z)), z)
    }
  }
  // Wall infill under the roof line along each wall, split where the lowest plane changes.
  for (let i = 0; i < open.length; i++) {
    const a = open[i], b = open[(i + 1) % open.length]
    const cuts = [0, 1]
    for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
      const ha = height(list[p], a[0], a[1]) - height(list[q], a[0], a[1])
      const hb = height(list[p], b[0], b[1]) - height(list[q], b[0], b[1])
      if (ha * hb < 0) cuts.push(ha / (ha - hb))
    }
    cuts.sort((x, y) => x - y)
    for (let c = 1; c < cuts.length; c++) {
      const at = (t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const p0 = at(cuts[c - 1]), p1 = at(cuts[c])
      const y0 = top(p0[0], p0[1]), y1 = top(p1[0], p1[1])
      if (y0 < 0.01 && y1 < 0.01) continue
      gables.push(p0[0], 0, p0[1], p1[0], 0, p1[1], p1[0], y1, p1[1], p0[0], 0, p0[1], p1[0], y1, p1[1], p0[0], y0, p0[1])
    }
  }
  return {rise, roofs, gables}
}
