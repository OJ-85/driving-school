import { course, practiceTrack, steeringCones } from '../content/course-scenarios'
import { collisionEngine } from './collisions'
import type { Pose } from './vehicle'

export { prepareCollisions as prepareCourseCollisions } from './collisions'
export const gateCones = steeringCones(course)

function layout(cones: number[][], length: number) {
  const { R } = collisionEngine()
  const world = new R.World({ x: 0, y: 0 })
  const edges = new Set<number>()
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const wall = R.ColliderDesc.halfspace({ x: -x, y: -z })
      .setTranslation(x * course.width / 2, z * length / 2)
    edges.add(world.createCollider(wall).handle)
  }
  for (const [x, z] of cones) world.createCollider(R.ColliderDesc.ball(0.24).setTranslation(x, z))
  // Index fixed obstacles once. Live drives and replays only read the resulting world.
  world.step()
  return { world, edges }
}

const layouts = new Map<number[][], ReturnType<typeof layout>>()
export function courseContact(pose: Pose, steeringDrill: boolean, entryKmh?: number, avoidance = false, shifting = false) {
  const { car } = collisionEngine()
  const track = practiceTrack(entryKmh, avoidance, shifting)
  const cones = steeringDrill ? gateCones : track.cones
  if (!layouts.has(cones)) layouts.set(cones, layout(cones, track.length))
  const { world, edges } = layouts.get(cones)!
  const hit = world.intersectionWithShape({ x: pose.x, y: pose.z }, pose.heading, car)
  return hit ? (edges.has(hit.handle) ? 'edge' : 'cone') : null
}
