import { roundaboutNetwork } from '../content/road-scenarios'
import roundabout from '../content/roundabout.json'
import type { Pose, Vehicle } from './vehicle'

export { roundabout }
type Point = Pick<Pose, 'x' | 'z'>
const radius = roundabout.map.laneRadius
const quarter = Math.PI / 4
function ring(angle: number) {
  return { x: radius * Math.sin(angle), z: radius * Math.cos(angle) }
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
const {approach,firstExit} = roundaboutNetwork
const mouth = roundabout.map.flareStart
const guideStart = roundabout.spawn.z + 10, guideEnd = roundabout.triggers.finishDistance + 14
const routes = new Map(Array.from(roundaboutNetwork.routes, ([id,{target,segments}]) => {
  const turns = segments.flatMap((segment,i) => samples(i===0 || i===segments.length-1 ? 40 : 60,segment.pointAt))
  const guide = measure([
    approach.toWorld(approach.pathX,guideStart), ...samples(40,t => approach.toWorld(approach.pathX,guideStart-(guideStart-mouth)*t)),
    ...turns, ...samples(40,t => target.toWorld(-target.pathX,mouth+(guideEnd-mouth)*t)),
  ])
  const mapLine = [roundabout.spawn, approach.entry.pointAt(0), ...turns, target.toWorld(-target.pathX,roundabout.triggers.finishDistance)]
  return [id,{guide,mapLine}] as const
}))
export function roundaboutMapLine(id: string) { return routes.get(id)!.mapLine }
export function roundaboutRoute(id: string) { return roundaboutNetwork.routes.get(id)! }
// Continue the circulating vehicle beyond the visible east arm for the rest of the exercise.
const trafficPath = measure([
  ring(-Math.PI), ...samples(100,t => ring(-Math.PI+t*(Math.PI+quarter))),
  ...samples(40,firstExit.exit.pointAt), firstExit.toWorld(-firstExit.pathX,Math.max(1200,firstExit.outgoing.length)),
])

function poseAt(path: ReturnType<typeof measure>, distance: number): Pose {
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

export function roundaboutSteering(car: Vehicle & {scenarioId?:string}) {
  const route = routes.get(car.scenarioId ?? roundabout.scenarios.standard.id)!.guide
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

export function onRoundaboutRoad({x,z}: Point) {
  const r = Math.hypot(x,z)
  if (r < roundabout.map.islandRadius) return false
  return r <= roundabout.map.outerRadius || roundaboutNetwork.arms.some(arm => arm.contains(x,z))
}
