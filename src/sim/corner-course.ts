import { corner, cornerEdges, rutCoverage, type CornerEdge } from '../content/corner-track'
import { brakingSurfaces } from '../content/braking-surfaces'
import { collisionEngine } from './collisions'
import { axlePositions, bodyPoint, halfWheelTrack, HZ, type Pose, type Vehicle } from './vehicle'

function createEdges() {
  const {R} = collisionEngine()
  const world = new R.World({x:0, y:0})
  const sides = new Map<number, CornerEdge>()
  for (const mark of cornerEdges) {
    const collider = world.createCollider(R.ColliderDesc.cuboid(mark.width / 2, mark.length / 2)
      .setTranslation(mark.x,mark.z).setRotation(mark.heading))
    sides.set(collider.handle, mark.side)
  }
  world.step()
  return {world, sides}
}

let edges: ReturnType<typeof createEdges> | undefined
export function cornerContact(pose: Pose) {
  edges ??= createEdges()
  const hit = edges.world.intersectionWithShape({x:pose.x, y:pose.z}, pose.heading, collisionEngine().car)
  return hit ? edges.sides.get(hit.handle)! : null
}

export function rutContact(pose: Pose) {
  let load = 0, onFloor = 0
  for (const x of [-halfWheelTrack, halfWheelTrack]) for (const z of axlePositions) {
    const fraction = rutCoverage(bodyPoint(pose,x,z))
    load += fraction / 4
    if (fraction === 1) onFloor++
  }
  // Four equally loaded wheels. The sloping shoulders blend snow and ice grip.
  const grip = brakingSurfaces.snow.deceleration + load * (brakingSurfaces.ice.deceleration - brakingSurfaces.snow.deceleration)
  return {onFloor, grip}
}

export interface CornerRun {
  ruts?: ReturnType<typeof rutContact> & { firstChange: number | null }
  entry: { tick: number, speedKmh: number } | null
  edge: CornerEdge | null
}

export function advanceCorner(run: CornerRun, previous: Pose, pose: Vehicle, tick: number, timeLimit: number) {
  const entry = run.entry ?? (previous.z > 0 && pose.z <= 0 ? {tick, speedKmh:pose.speed * 3.6} : null)
  const edge = cornerContact(pose)
  const rearX = pose.x - 2.2 * Math.abs(Math.sin(pose.heading)) - 0.9 * Math.abs(Math.cos(pose.heading))
  const finished = entry && pose.gear === 'D' && pose.speed > 0 && Math.sin(pose.heading) > 0.9 && rearX >= corner.finishX
  const outcome = edge ? 'off-route' : finished ? 'finished' : tick >= HZ * timeLimit ? 'timeout' : 'driving'
  const cornerRun: CornerRun = {entry, edge}
  if (run.ruts) {
    const contact = rutContact(pose)
    cornerRun.ruts = {...contact, firstChange: run.ruts.firstChange ?? (contact.onFloor !== run.ruts.onFloor ? tick : null)}
  }
  return {cornerRun, outcome} as const
}
