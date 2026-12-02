import { junctionNetwork } from '../content/road-scenarios'
import type { TurnRoad } from '../content/turn-roads'
import { collisionEngine } from './collisions'
import { bodyPoint, type Pose } from './vehicle'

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

function buildPavementWorld() {
  const { R } = collisionEngine()
  const world = new R.World({x:0, y:0})
  for (const strip of junctionNetwork.pavements) {
    world.createCollider(R.ColliderDesc.cuboid(strip.width/2, strip.length/2)
      .setTranslation(strip.x, strip.z).setRotation(strip.heading))
  }
  world.step()
  return world
}
let pavements: ReturnType<typeof buildPavementWorld> | undefined

export function insideTurnRoute(pose: Pose, road: TurnRoad, graphBoundaries: boolean) {
  if (!graphBoundaries) return legacyTurnRoute(pose, road.direction, road.startZ)
  pavements ??= buildPavementWorld()
  if (pavements.intersectionWithShape({x:pose.x, y:pose.z}, pose.heading, collisionEngine().car)) return false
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
