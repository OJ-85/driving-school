import { course, practiceTrack, steeringCones } from '../content/course-scenarios'
import { carHalfSize, collisionEngine } from './collisions'
import { bodyPoint, type Pose } from './vehicle'

export { prepareCollisions as prepareCourseCollisions } from './collisions'
export const gateCones = steeringCones(course)
const coneRadius = 0.24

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
