import course from '../content/practice-course.json'
import drills from '../content/handling-drills.json'
import examRoute from '../content/exam-route.json'
import type { Pose } from './vehicle'

export const gateCones = course.steeringGates.flatMap(({ x, z }) =>
  [-1, 1].map(side => [x + side * course.gateWidth / 2, z]))
const scenarios = new Set([course.id, drills.steering.id, drills.stop.id, drills.reverse.id, examRoute.id])
export const usesCourseCollisions = (scenarioId: string) => scenarios.has(scenarioId)

type Detect = (pose: Pose, steeringDrill: boolean) => 'edge' | 'cone' | null
let detect: Detect | undefined
let loading: Promise<void> | undefined

async function initialize() {
  const R = await import('@dimforge/rapier2d-deterministic-compat')
  await R.init()
  const car = new R.Cuboid(0.9, 2.2)
  function layout(cones: number[][]) {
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
  const ordinary = layout(course.cones)
  const steering = layout(gateCones)
  detect = (pose, steeringDrill) => {
    const { world, edges } = steeringDrill ? steering : ordinary
    const hit = world.intersectionWithShape({ x: pose.x, y: pose.z }, pose.heading, car)
    return hit ? (edges.has(hit.handle) ? 'edge' : 'cone') : null
  }
}

export function prepareCourseCollisions() {
  loading ??= initialize().catch(error => { loading = undefined; throw error })
  return loading
}
export const courseCollisionsReady = () => detect !== undefined

export function courseContact(pose: Pose, steeringDrill: boolean) {
  if (!detect) throw new Error('Harjoitusradan törmäystunnistusta ei ole ladattu.')
  return detect(pose, steeringDrill)
}
