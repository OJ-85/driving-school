import courseFile from './practice-course.json'

export const corner = courseFile.map.corner
type Point = { x: number, z: number }
export type CornerEdge = 'inside' | 'outside' | 'start' | 'end'
export type BendSection = 'approach' | 'bend' | 'exit'
const { radius, laneWidth, approach, finishX } = corner
const half = laneWidth / 2
const arcSegments = 32
const arcStep = Math.PI / (2 * arcSegments)

// Each boundary has a straight approach, a quarter-circle and an exit runout.
function boundary(r: number) {
  const arc = Array.from({length: arcSegments + 1}, (_, i) => {
    const angle = i * arcStep
    return { x: -r * Math.cos(angle), z: -r * Math.sin(angle) }
  })
  return [{ x: -r, z: approach + 5 }, ...arc, { x: finishX + 8, z: -r }]
}

function strip(from: Point, to: Point, width: number) {
  const dx = to.x - from.x, dz = to.z - from.z
  return { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2,
    heading: Math.atan2(dx, -dz), length: Math.hypot(dx, dz), width }
}

export const ruts = courseFile.map.ruts
const floorHalf = ruts.floorWidth / 2
export const rutRadii = [radius - ruts.spacing / 2, radius + ruts.spacing / 2]
export const cornerRuts = rutRadii.map(r => ({
  innerLip: boundary(r - floorHalf - ruts.shoulderWidth),
  innerFloor: boundary(r - floorHalf),
  outerFloor: boundary(r + floorHalf),
  outerLip: boundary(r + floorHalf + ruts.shoulderWidth),
}))

// Distance from a point to the corner centre in the bend, or to the continuation of that axis on a straight.
export function rutCoverage({x,z}: Point) {
  let offset = z >= 0 ? -x : -z
  if (x < 0 && z < 0) {
    // Project onto the normal of the rendered arc segment to match its chord exactly.
    const angle = Math.atan2(-z,-x)
    const normal = (Math.floor(angle / arcStep) + 0.5) * arcStep
    offset = (-x * Math.cos(normal) - z * Math.sin(normal)) / Math.cos(arcStep / 2)
  }
  const distance = Math.min(Math.abs(offset - rutRadii[0]), Math.abs(offset - rutRadii[1]))
  return Math.max(0, Math.min(1, 1 - (distance - floorHalf) / ruts.shoulderWidth))
}

export const cornerInner = boundary(radius - half), cornerOuter = boundary(radius + half)
export const cornerPavement = [...cornerInner, ...[...cornerOuter].reverse()]
function edge(points: Point[], side: CornerEdge) {
  return points.slice(1).map((next, i) => {
    const section: BendSection = side==='end' ? 'exit' : i===0 ? 'approach' : i===points.length-2 ? 'exit' : 'bend'
    return { ...strip(points[i], next, 0.12), side, section }
  })
}
export const cornerEdges = [...edge(cornerInner, 'inside'), ...edge(cornerOuter, 'outside'),
  ...edge([cornerInner[0], cornerOuter[0]], 'start'), ...edge([cornerInner.at(-1)!, cornerOuter.at(-1)!], 'end')]
export const cornerFinish = strip({x:finishX, z:-radius-half}, {x:finishX, z:-radius+half}, 0.32)
