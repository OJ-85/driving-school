import roundabout from '../content/roundabout.json'
import type { Pose, Vehicle } from './vehicle'

export { roundabout }
type Point = Pick<Pose, 'x' | 'z'>
const radius = roundabout.map.laneRadius
const quarter = Math.PI / 4
function ring(angle: number) {
  return { x: radius * Math.sin(angle), z: radius * Math.cos(angle) }
}
function entry(t: number): Point {
  // Cubic from the south approach to the ring, tangent to each at its end.
  const end = ring(quarter), u = 1 - t
  return {
    x: u ** 3 * 2 + 3*u*u*t*2 + 3*u*t*t*(end.x - 2.5) + t ** 3 * end.x,
    z: u ** 3 * 18 + 3*u*u*t*14 + 3*u*t*t*(end.z + 2.5) + t ** 3 * end.z,
  }
}
function samples(count: number, at: (t: number) => Point) {
  return Array.from({ length: count }, (_, i) => at((i + 1) / count))
}
function measure(points: Point[]) {
  let distance = 0
  return points.map((p, i) => {
    if (i > 0) distance += Math.hypot(p.x - points[i-1].x, p.z - points[i-1].z)
    return { ...p, distance }
  })
}
const exitPoints = samples(40, t => {
  const p = entry(1-t)
  return { x: p.x, z: -p.z }
})
const route = measure([
  {x: 2, z: 42}, ...samples(40, t => ({x: 2, z: 42 - 24*t})),
  ...samples(40, entry), ...samples(60, t => ring(quarter + 2*quarter*t)),
  ...exitPoints, ...samples(40, t => ({x: 2, z: -18 - 24*t})),
])
// The circulating car comes from the west and leaves at the first (east) arm.
const trafficPath = measure([
  ring(-Math.PI), ...samples(100, t => ring(-Math.PI + t * (Math.PI + quarter))),
  ...exitPoints.map(p => ({x: -p.z, z: p.x})), {x: 1200, z: 2},
])

function poseAt(path: typeof route, distance: number): Pose {
  let lo = 1, hi = path.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (path[mid].distance < distance) lo = mid + 1
    else hi = mid
  }
  const a = path[lo - 1], b = path[lo]
  const t = (distance - a.distance) / (b.distance - a.distance)
  return { x: a.x + t*(b.x-a.x), z: a.z + t*(b.z-a.z), heading: Math.atan2(b.x-a.x, a.z-b.z) }
}
export function circulatingPose(distance: number) { return poseAt(trafficPath, distance) }

export function roundaboutSteering(car: Vehicle) {
  let nearest = route[0], best = Infinity
  for (const point of route) {
    const error = (point.x-car.x) ** 2 + (point.z-car.z) ** 2
    if (error < best) { best = error; nearest = point }
  }
  const target = poseAt(route, nearest.distance + 3.2 + 0.19 * Math.abs(car.speed))
  const desired = Math.atan2(target.x - car.x, car.z - target.z)
  const predicted = car.heading + 0.22 * car.speed * Math.tan(car.steering) / 2.65
  const difference = Math.atan2(Math.sin(desired-predicted), Math.cos(desired-predicted))
  return difference > 0.045 ? 1 : difference < -0.045 ? -1 : 0
}

export function armWidth(distance: number) {
  return 4.1 + 2 * Math.max(0, Math.min(1, (18 - distance) / 6))
}
export function onRoundaboutRoad({x,z}: Point) {
  const r = Math.hypot(x,z)
  if (r < roundabout.map.islandRadius) return false
  return r <= roundabout.map.outerRadius || Math.abs(x) <= armWidth(Math.abs(z)) || Math.abs(z) <= armWidth(Math.abs(x))
}
