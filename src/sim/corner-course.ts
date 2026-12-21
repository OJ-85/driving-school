import { corner, cornerEdges, rutCoverage, type BendSection, type CornerEdge } from '../content/corner-track'
import { brakingSurfaces } from '../content/braking-surfaces'
import { collisionEngine } from './collisions'
import { axlePositions, bodyPoint, halfWheelTrack, HZ, type Pose, type Vehicle } from './vehicle'

function createEdges() {
  const {R} = collisionEngine()
  const world = new R.World({x:0, y:0})
  const marks = new Map<number, typeof cornerEdges[number]>()
  for (const mark of cornerEdges) {
    const collider = world.createCollider(R.ColliderDesc.cuboid(mark.width / 2, mark.length / 2)
      .setTranslation(mark.x,mark.z).setRotation(mark.heading))
    marks.set(collider.handle, mark)
  }
  world.step()
  return {world, marks}
}

let edges: ReturnType<typeof createEdges> | undefined
function boundaryContact(pose: Pose) {
  edges ??= createEdges()
  const position = {x:pose.x,y:pose.z}, {car} = collisionEngine()
  const hit = edges.world.intersectionWithShape(position,pose.heading,car)
  if (!hit) return
  // The bumper can reach a new section while the car centre is still on the
  // previous one. Read the actual strip and contact point from the same hit.
  const {side,section} = edges.marks.get(hit.handle)!
  const point = hit.contactShape(car,position,pose.heading,0)?.point1
  return {side,section,point:point && {x:point.x,z:point.y}}
}

export function cornerContact(pose: Pose) {
  return boundaryContact(pose)?.side ?? null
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
  contact?: { section:BendSection, point?:{x:number,z:number} }
}

export function advanceCorner(run: CornerRun, previous: Pose, pose: Vehicle, tick: number, timeLimit: number) {
  const entry = run.entry ?? (previous.z > 0 && pose.z <= 0 ? {tick, speedKmh:pose.speed * 3.6} : null)
  const hit = boundaryContact(pose)
  const edge = hit?.side ?? null
  const rearX = pose.x - 2.2 * Math.abs(Math.sin(pose.heading)) - 0.9 * Math.abs(Math.cos(pose.heading))
  const finished = entry && pose.gear === 'D' && pose.speed > 0 && Math.sin(pose.heading) > 0.9 && rearX >= corner.finishX
  const outcome = edge ? 'off-route' : finished ? 'finished' : tick >= HZ * timeLimit ? 'timeout' : 'driving'
  const cornerRun: CornerRun = {entry, edge}
  if (hit) cornerRun.contact = {section:hit.section,point:hit.point}
  if (run.ruts) {
    const contact = rutContact(pose)
    cornerRun.ruts = {...contact, firstChange: run.ruts.firstChange ?? (contact.onFloor !== run.ruts.onFloor ? tick : null)}
  }
  return {cornerRun, outcome} as const
}
