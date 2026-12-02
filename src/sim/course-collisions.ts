import course from '../content/practice-course.json'
import { collisionEngine } from './collisions'
import type { Pose } from './vehicle'

export { prepareCollisions as prepareCourseCollisions } from './collisions'
export const gateCones = course.steeringGates.flatMap(({ x, z }) =>
  [-1, 1].map(side => [x + side * course.gateWidth / 2, z]))

function layout(cones: number[][]) {
  const { R } = collisionEngine()
  const world = new R.World({ x: 0, y: 0 })
  const edges = new Set<number>()
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const wall = R.ColliderDesc.halfspace({ x: -x, y: -z })
      .setTranslation(x * course.width / 2, z * course.length / 2)
    edges.add(world.createCollider(wall).handle)
  }
  for (const [x, z] of cones) world.createCollider(R.ColliderDesc.ball(0.24).setTranslation(x, z))
  // Index fixed obstacles once. Live drives and replays only read the resulting world.
  world.step()
  return { world, edges }
}

let ordinary: ReturnType<typeof layout> | undefined
let steering: ReturnType<typeof layout> | undefined
export function courseContact(pose: Pose, steeringDrill: boolean) {
  const { car } = collisionEngine()
  const { world, edges } = steeringDrill ? (steering ??= layout(gateCones)) : (ordinary ??= layout(course.cones))
  const hit = world.intersectionWithShape({ x: pose.x, y: pose.z }, pose.heading, car)
  return hit ? (edges.has(hit.handle) ? 'edge' : 'cone') : null
}
