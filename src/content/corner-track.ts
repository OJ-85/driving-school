import courseFile from './practice-course.json'

export const corner = courseFile.map.corner
type Point = { x: number, z: number }
export type CornerEdge = 'inside' | 'outside' | 'start' | 'end'
const { radius, laneWidth, approach, finishX } = corner
const half = laneWidth / 2

// Each boundary has a straight approach, a quarter-circle and an exit runout.
function boundary(r: number) {
  const arc = Array.from({length: 33}, (_, i) => {
    const angle = i * Math.PI / 64
    return { x: -r * Math.cos(angle), z: -r * Math.sin(angle) }
  })
  return [{ x: -r, z: approach + 5 }, ...arc, { x: finishX + 8, z: -r }]
}

function strip(from: Point, to: Point, width: number) {
  const dx = to.x - from.x, dz = to.z - from.z
  return { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2,
    heading: Math.atan2(dx, -dz), length: Math.hypot(dx, dz), width }
}

const inner = boundary(radius - half), outer = boundary(radius + half)
export const cornerPavement = [...inner, ...[...outer].reverse()]
function edge(points: Point[], side: CornerEdge) {
  return points.slice(1).map((next, i) => ({ ...strip(points[i], next, 0.12), side }))
}
export const cornerEdges = [...edge(inner, 'inside'), ...edge(outer, 'outside'),
  ...edge([inner[0], outer[0]], 'start'), ...edge([inner.at(-1)!, outer.at(-1)!], 'end')]
export const cornerFinish = strip({x:finishX, z:-radius-half}, {x:finishX, z:-radius+half}, 0.32)
