import course from '../content/practice-course.json'
import drills from '../content/handling-drills.json'
import examRoute from '../content/exam-route.json'
import cycleTurn from '../content/cycle-turn.json'
import leftTurn from '../content/left-turn.json'
import { overlapsRoadUser, type Pose } from './vehicle'

const scenarios = new Set([course.id, drills.steering.id, drills.stop.id, drills.reverse.id,
  examRoute.id, cycleTurn.id, leftTurn.id])
export const usesRapier = (scenarioId: string) => scenarios.has(scenarioId)

const footprints = { car: { x: 0.9, y: 2.2 }, bicycle: { x: 0.32, y: 0.9 } }
async function initialize() {
  const R = await import('@dimforge/rapier2d-deterministic-compat')
  await R.init()
  return { R, car: new R.Cuboid(footprints.car.x, footprints.car.y),
    bicycle: new R.Cuboid(footprints.bicycle.x, footprints.bicycle.y) }
}
let engine: Awaited<ReturnType<typeof initialize>> | undefined
let loading: Promise<void> | undefined
export function prepareCollisions() {
  loading ??= initialize().then(ready => { engine = ready }).catch(error => { loading = undefined; throw error })
  return loading
}
export const collisionsReady = () => engine !== undefined
export function collisionEngine() {
  if (!engine) throw new Error('Törmäystunnistusta ei ole ladattu.')
  return engine
}

export function roadUserContact(pose: Pose, x: number, z: number, kind: keyof typeof footprints, version: 1 | 2) {
  if (version === 1) {
    const half = footprints[kind]
    return overlapsRoadUser(pose, x, z, half.x, half.y)
  }
  const shapes = collisionEngine()
  // The cyclist and oncoming cars follow z, which maps to Rapier y. Their boxes are symmetric fore and aft.
  return shapes.car.intersectsShape({ x: pose.x, y: pose.z }, pose.heading, shapes[kind], { x, y: z }, 0)
}
