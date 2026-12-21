import { course, practiceTrack, steeringCones } from '../content/course-scenarios'
import { carHalfSize, collisionEngine } from './collisions'
import { bodyPoint, type Pose } from './vehicle'

export { prepareCollisions as prepareCourseCollisions } from './collisions'
export const gateCones = steeringCones(course)
export const coneRadius = 0.24

// Project the cone centre onto the car's oriented collision box. Use the
// nearest point on the sides as well as the corners as the car rotates.
export function nearestCone(pose: Pose, cones: readonly number[][]) {
  const c = Math.cos(pose.heading), s = Math.sin(pose.heading)
  let distance = Infinity, lateral = 0, aft = 0, x = 0, z = 0
  for (const [cx, cz] of cones) {
    const dx = cx - pose.x, dz = cz - pose.z
    const u = dx*c + dz*s, v = -dx*s + dz*c
    const a = Math.max(-carHalfSize.x, Math.min(carHalfSize.x, u))
    const b = Math.max(-carHalfSize.y, Math.min(carHalfSize.y, v))
    const d = Math.hypot(u-a, v-b)
    if (d >= distance) continue
    distance = d
    lateral = a
    aft = b
    x = cx
    z = cz
  }
  if (!Number.isFinite(distance)) return
  const body = bodyPoint(pose, lateral, aft)
  const gap = Math.max(0, distance - coneRadius)
  const fraction = distance ? gap / distance : 0
  const edge = {x:body.x + (x-body.x)*fraction, z:body.z + (z-body.z)*fraction}
  return {gap, body, edge, x, z}
}

// A straight impact reaches the boundary with both corners at once.
export function courseEdgePoint(pose: Pose, length:number) {
  const {x:halfWidth,y:halfLength}=carHalfSize
  const corners=[-halfWidth,halfWidth].flatMap(x=>[-halfLength,halfLength].map(z=>bodyPoint(pose,x,z)))
  const outside=({x,z}:{x:number,z:number})=>Math.max(Math.abs(x)-course.width/2,Math.abs(z)-length/2)
  const depth=Math.max(...corners.map(outside))
  if(depth < -1e-5) return
  const leading=corners.filter(p=>depth-outside(p)<1e-5)
  return {x:leading.reduce((n,p)=>n+p.x,0)/leading.length,z:leading.reduce((n,p)=>n+p.z,0)/leading.length}
}

// Locate the touching part of the body on the short course. Use the same
// recorded pose for current and archived drives without running physics again.
export function bayContactPoint(pose: Pose, contact: 'cone' | 'edge') {
  const {x:halfWidth,y:halfLength}=carHalfSize
  const c=Math.cos(pose.heading), s=Math.sin(pose.heading)
  let point
  if(contact==='cone') {
    const cone=nearestCone(pose,course.cones)
    if(!cone || cone.gap>1e-5) return
    point=cone.body
  } else {
    point=courseEdgePoint(pose,course.length)
    if(!point) return
  }
  const dx=point.x-pose.x, dz=point.z-pose.z
  const lateral=dx*c+dz*s, aft=-dx*s+dz*c
  const left=lateral<=-halfWidth+1e-5, right=lateral>=halfWidth-1e-5
  const part=aft<=-halfLength+1e-5 ? left?'frontLeft':right?'frontRight':'front' :
    aft>=halfLength-1e-5 ? left?'rearLeft':right?'rearRight':'rear' : left?'left':'right'
  return {point,part} as const
}

function layout(cones: number[][], length: number) {
  const { R } = collisionEngine()
  const world = new R.World({ x: 0, y: 0 })
  const edges = new Set<number>()
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const wall = R.ColliderDesc.halfspace({ x: -x, y: -z })
      .setTranslation(x * course.width / 2, z * length / 2)
    edges.add(world.createCollider(wall).handle)
  }
  for (const [x, z] of cones) world.createCollider(R.ColliderDesc.ball(coneRadius).setTranslation(x, z))
  // Index fixed obstacles once. Live drives and replays only read the resulting world.
  world.step()
  return { world, edges }
}

const layouts = new Map<number[][], ReturnType<typeof layout>>()
export function courseContact(pose: Pose, steeringDrill: boolean, track = practiceTrack()) {
  const { car } = collisionEngine()
  const cones = steeringDrill ? gateCones : track.cones
  if (!layouts.has(cones)) layouts.set(cones, layout(cones, track.length))
  const { world, edges } = layouts.get(cones)!
  const hit = world.intersectionWithShape({ x: pose.x, y: pose.z }, pose.heading, car)
  return hit ? (edges.has(hit.handle) ? 'edge' : 'cone') : null
}
