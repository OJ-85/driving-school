import { junctionNetwork, turnRoads } from '../content/road-scenarios'
import type { TurnRoad } from '../content/turn-roads'
import { carHalfSize, pavementContact } from './collisions'
import { bodyPoint, type Pose } from './vehicle'

export const cycleSpeedVersion = 76
export const leftSpeedVersion = 78

type TurnMotion = Pose & {world:'cycle-turn'|'left-turn', speed:number, steering:number, turning:boolean}

export function distanceToTurn(s: TurnMotion) {
  return s.z - (4.65 + turnRoads[s.world].exit.start.z + 0.24 * Math.max(0, s.speed))
}

// Path geometry only. Coaching may still ask the driver to wait at the turn.
export function turnSteering(s: TurnMotion) {
  if (!s.turning && distanceToTurn(s) > 0) return 0
  const road = turnRoads[s.world]
  const exiting = s.world === 'cycle-turn' ? s.x > turnRoads['cycle-turn'].trackX + 0.25 : s.x < road.center.x - road.entrySide + 1.6
  const laneCorrection = exiting ? Math.max(-0.25, Math.min(0.25, (road.exit.start.z - s.z) * 0.24)) : 0
  const desired = road.direction * (Math.PI / 2 + laneCorrection)
  const predicted = s.heading + 0.23 * s.speed * Math.tan(s.steering) / 2.65
  return predicted < desired - 0.045 ? 1 : predicted > desired + 0.045 ? -1 : 0
}

export function turnStreet(world:'cycle-turn'|'left-turn',pose:Pose) {
  const road = turnRoads[world]
  const front = bodyPoint(pose,0,-carHalfSize.y)
  return road.direction*(front.x-road.center.x)>road.entrySide ? road.exit.street : road.approach.street
}

// Both turns approach from the south. The eastbound exit has positive z and the westbound exit negative z.
function legacyTurnRoute(pose: Pose, direction: -1 | 1, startZ: number) {
  for (const x of [-0.9, 0.9]) for (const z of [-2.2, 2.2]) {
    const p = bodyPoint(pose, x, z)
    if (p.z > 4.1 && (p.x < 0 || p.x > 4.1)) return false
    const exitX = direction * p.x, exitZ = direction * p.z
    if (exitX > 4.1 && (exitZ < 0 || exitZ > 4.1)) return false
    if (exitX < -4.1 || p.z < -4.1 || p.z > startZ + 8) return false
  }
  return true
}

const touchesPavement = pavementContact(junctionNetwork.pavements)

// The four tyre centers follow the rendered wheels. A car can overhang the paint before a tyre reaches it.
export function onTurnSolidLine(pose: Pose, road: TurnRoad) {
  const {solid} = road
  for (const x of [-0.86,0.86]) for (const z of [-1.32,1.32]) {
    const wheel = bodyPoint(pose,x,z)
    if (Math.abs(wheel.x-solid.x) <= solid.width/2+0.08 && Math.abs(wheel.z-solid.z) <= solid.length/2) return true
  }
  return false
}

export function exitsAgainstArrow(pose: Pose, road: TurnRoad) {
  for (const side of [-0.9,0.9]) {
    const front = bodyPoint(pose,side,-2.2)
    const x = front.x-road.center.x, z = front.z-road.center.z
    if (z < -road.exitSide && Math.abs(x) < road.entrySide && Math.cos(pose.heading)>0.7) return true
    if (road.direction*x < -road.entrySide && Math.abs(z)<road.exitSide && road.direction*Math.sin(pose.heading)<-0.7) return true
  }
  return false
}

export function insideTurnRoute(pose: Pose, road: TurnRoad, graphBoundaries: boolean) {
  if (!graphBoundaries) return legacyTurnRoute(pose, road.direction, road.startZ)
  if (touchesPavement(pose)) return false
  // Check lane use outside the intersection separately from physical contact with the curb.
  for (const side of [-0.9,0.9]) for (const end of [-2.2,2.2]) {
    const p = bodyPoint(pose, side, end)
    const x = p.x - road.center.x, z = p.z - road.center.z
    if (p.z > road.startZ+8 || p.z > road.approach.from.z || road.direction*(p.x-road.exit.to.x) > 0) return false
    if (z > road.exitSide && (x < 0 || x > road.entrySide)) return false
    if (road.direction*x > road.entrySide && (road.direction*z < 0 || road.direction*z > road.exitSide)) return false
    if (road.direction*x < -road.entrySide || z < -road.exitSide) return false
  }
  return true
}
