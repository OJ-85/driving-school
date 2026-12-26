import railway from '../content/railway.json'
import { ambulanceBody } from './emergency-vehicle'
import type { World } from '@dimforge/rapier2d-deterministic-compat'
import { tramSection } from '../content/city-traffic'
import { tramHalfWidth, tramHalfLength } from '../content/tram-road'
import type { RoadStrip } from '../content/road-network'
import narrowStreet from '../content/narrow-street.json'
import { overlapsRoadUser, type Pose } from './vehicle'

export interface ClosePass { gap: number, speedKmh: number, otherSpeedKmh?: number }
export const pedestrianRadius = 0.25

const car = { x: 0.9, y: 2.2 }
const bus = { x: 1.25, y: 6 }
export { car as carHalfSize, bus as busHalfSize }
export const riderFootprints = { bicycle: {x:0.32,y:0.9}, scooter: {x:0.30,y:0.60} }
const footprints = {
  car, train:railway.trainBody, ambulance:ambulanceBody, tram:{x:tramHalfWidth,y:tramHalfLength}, tramSection:tramSection.half, bus, ...riderFootprints,
  meetingSpace: { x: car.x + narrowStreet.map.meetingClearance, y: car.y },
  parkedSpace: { x: car.x + narrowStreet.map.clearanceTarget, y: car.y },
}
// A successful script stays usable even if the separate WASM request fails.
let rapier: typeof import('@dimforge/rapier2d-deterministic-compat') | undefined
async function initialize() {
  const R = rapier ??= await import('@dimforge/rapier2d-deterministic-compat')
  await R.init()
  const box = ({ x, y }: typeof car) => new R.Cuboid(x, y)
  return { R, car: box(car), train:box(railway.trainBody), ambulance:box(ambulanceBody), tram:box(footprints.tram), tramSection:box(footprints.tramSection), bus: box(footprints.bus), bicycle: box(footprints.bicycle), scooter: box(footprints.scooter), pedestrian: new R.Ball(pedestrianRadius),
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
  return rapierContact(pose, x, z, kind, heading)
}

export function rapierContact(pose: Pose, x: number, z: number, kind: keyof typeof footprints | 'pedestrian', heading = 0) {
  const shapes = collisionEngine()
  return shapes.car.intersectsShape({ x: pose.x, y: pose.z }, pose.heading, shapes[kind], { x, y: z }, heading)
}

export function pavementContact(strips: readonly RoadStrip[]) {
  // The browser loads Rapier on demand. Build this static world on the first drive.
  let world: World | undefined
  return (pose: Pose) => {
    const {R, car} = collisionEngine()
    if (!world) {
      world = new R.World({x:0, y:0})
      for (const strip of strips) {
        world.createCollider(R.ColliderDesc.cuboid(strip.width/2, strip.length/2)
          .setTranslation(strip.x, strip.z).setRotation(strip.heading))
      }
      world.step()
    }
    return !!world.intersectionWithShape({x:pose.x, y:pose.z}, pose.heading, car)
  }
}
