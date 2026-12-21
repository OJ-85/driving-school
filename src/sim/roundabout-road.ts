import { roundaboutNetwork, twoLaneRoundabout } from '../content/road-scenarios'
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
export const dualId=roundabout.scenarios.twoLane.id
export const dualStartAngle=twoLaneRoundabout.map.startAngleDegrees*Math.PI/180
export function circularPose(radius:number,angle:number):Pose {
  return {x:radius*Math.sin(angle),z:radius*Math.cos(angle),heading:Math.PI/2-angle}
}
// Distance from the island centre to the nearest point of the rotated car body.
export function innerBodyRadius(car:Pose) {
  const cos=Math.cos(car.heading), sin=Math.sin(car.heading)
  const lateral=Math.max(0,Math.abs(car.x*cos+car.z*sin)-0.9)
  const lengthwise=Math.max(0,Math.abs(-car.x*sin+car.z*cos)-2.2)
  return Math.hypot(lateral,lengthwise)
}
export function roundaboutNetworkFor(id:string) {
  return id===dualId ? twoLaneRoundabout.network : roundaboutNetwork
}
const dualTarget=twoLaneRoundabout.network.routes.get(dualId)!.target
const exitJoin=3*Math.PI/4 // Beginning of the north exit curve.
const dualExitGuide=measure([dualTarget.exit.pointAt(0),...samples(64,dualTarget.exit.pointAt),
  ...samples(40,t=>dualTarget.toWorld(-dualTarget.pathX,twoLaneRoundabout.map.flareStart+t*30))])
export function nearPuistotieExit(car:Point) {
  const angle=Math.atan2(car.x,car.z)
  return angle>=exitJoin-.12 && angle<Math.PI && dualExitGuide.some(p=>Math.hypot(car.x-p.x,car.z-p.z)<2)
}
const dualMapLine=[circularPose(twoLaneRoundabout.map.innerLaneRadius,dualStartAngle),
  ...samples(80,t=>circularPose(twoLaneRoundabout.map.innerLaneRadius+
    (twoLaneRoundabout.map.laneRadius-twoLaneRoundabout.map.innerLaneRadius)*Math.min(1,Math.max(0,(t-.3)*4)),
    dualStartAngle+t*(exitJoin-dualStartAngle))),...dualExitGuide]
export function roundaboutMapLine(id: string) { return id===dualId ? dualMapLine : routes.get(id)!.mapLine }
export function roundaboutRoute(id: string) { return roundaboutNetworkFor(id).routes.get(id)! }

export function beforeRoundaboutExit(exitNumber:number) {
  return exitNumber === 1 ? 'ring' : exitNumber === 2 ? 'past-first' : 'past-second'
}

// Use the same position and alignment for automatic cancellation, grading
// and the last frame on which the instructor asks for the exit signal.
export function roundaboutExitProgress(car:Pose, {dx,dz}: {dx:number,dz:number}) {
  const along = car.x*dx + car.z*dz, right = car.z*dx - car.x*dz
  const alignment = Math.sin(car.heading)*dx - Math.cos(car.heading)*dz
  const signalFinished = along > roundabout.map.flareStart-1 && alignment > 0.96
  return {along,right,alignment,signalFinished}
}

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
export function circulatingPose(distance:number,scenarioId?:string) {
  return scenarioId===dualId ? circularPose(twoLaneRoundabout.map.laneRadius,dualStartAngle+distance/twoLaneRoundabout.map.laneRadius)
    : poseAt(trafficPath,distance)
}

// On the single-lane route the other car crosses the south entrance from left
// to right. Project the rotated body onto the full width of the flared entry.
export function circulatingAtEntry(car:Pose) {
  const extent = 2.2 * Math.abs(Math.sin(car.heading)) + 0.9 * Math.abs(Math.cos(car.heading))
  if (car.x + extent < 0) return 'approaching'
  if (car.x - extent > approach.incoming.width + roundabout.map.extraWidth) return 'passed'
  return 'passing'
}

function routeTarget(car:Vehicle,route:typeof dualExitGuide) {
  let nearest = route[0], best = Infinity
  for (const point of route) {
    const error = (point.x-car.x) ** 2 + (point.z-car.z) ** 2
    if (error < best) { best = error; nearest = point }
  }
  return poseAt(route, nearest.distance + 3.2 + 0.19 * Math.abs(car.speed))
}
interface GuidedCar extends Vehicle {
  scenarioId?:string
  signal?:string
  dual?:{changing:boolean,outerAt:number|null,exiting:boolean}
}
function dualTargetPoint(car:GuidedCar,allowLaneChange:boolean) {
  const {map}=twoLaneRoundabout
  const angle=Math.atan2(car.x,car.z), radius=Math.hypot(car.x,car.z)
  if(car.dual!.exiting || car.dual!.outerAt!==null && car.signal==='right' && nearPuistotieExit(car))
    return routeTarget(car,dualExitGuide)
  const target=car.dual!.changing || car.dual!.outerAt!==null || (allowLaneChange && car.signal==='right') ? map.laneRadius : map.innerLaneRadius
  const look=3.2+.19*Math.abs(car.speed)
  return circularPose(radius+Math.max(-1,Math.min(1,target-radius)),angle+look/radius)
}
export function roundaboutSteering(car:GuidedCar,allowLaneChange=true) {
  const target=car.dual ? dualTargetPoint(car,allowLaneChange) : routeTarget(car,routes.get(car.scenarioId ?? roundabout.scenarios.standard.id)!.guide)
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
