import course from '../content/practice-course.json'
import drills from '../content/handling-drills.json'
import examRoute from '../content/exam-route.json'
import cycleTurn from '../content/cycle-turn.json'
import leftTurn from '../content/left-turn.json'
import departure from '../content/curb-departure.json'
import narrowStreet from '../content/narrow-street.json'
import roundabout from '../content/roundabout.json'
import { overlapsRoadUser, type Pose } from './vehicle'

const scenarios = new Set([course.id, drills.steering.id, drills.stop.id, drills.reverse.id,
  examRoute.id, cycleTurn.id, leftTurn.id, departure.id, narrowStreet.id, roundabout.id])
export const usesRapier = (scenarioId: string) => scenarios.has(scenarioId)

const car = { x: 0.9, y: 2.2 }
const footprints = {
  car, bicycle: { x: 0.32, y: 0.9 },
  meetingSpace: { x: car.x + narrowStreet.meetingClearance, y: car.y },
  parkedSpace: { x: car.x + narrowStreet.clearanceTarget, y: car.y },
}
async function initialize() {
  const R = await import('@dimforge/rapier2d-deterministic-compat')
  await R.init()
  const box = ({ x, y }: typeof car) => new R.Cuboid(x, y)
  return { R, car: box(car), bicycle: box(footprints.bicycle),
    meetingSpace: box(footprints.meetingSpace), parkedSpace: box(footprints.parkedSpace) }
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

export function roadUserContact(pose: Pose, x: number, z: number, kind: keyof typeof footprints, version: 1 | 2, heading = 0) {
  if (version === 1) {
    const half = footprints[kind]
    if (heading !== 0) {
      // Original roundabout recordings tested the player in the circulating car's frame.
      const dx = pose.x - x, dz = pose.z - z
      const c = Math.cos(heading), s = Math.sin(heading)
      const relative = { x: c * dx + s * dz, z: -s * dx + c * dz, heading: pose.heading - heading }
      return overlapsRoadUser(relative, 0, 0, half.x, half.y)
    }
    return overlapsRoadUser(pose, x, z, half.x, half.y)
  }
  const shapes = collisionEngine()
  return shapes.car.intersectsShape({ x: pose.x, y: pose.z }, pose.heading, shapes[kind], { x, y: z }, heading)
}
