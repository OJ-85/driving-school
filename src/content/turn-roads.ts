import type cycleFile from './cycle-turn.json'
import type leftFile from './left-turn.json'
import { containsLanePoint, type importJunction, type RoadStrip } from './road-network'
import { requireField } from './scenario-file'

export function isTurnWorld(world:string | undefined):world is 'cycle-turn' | 'left-turn' {
  return world==='cycle-turn' || world==='left-turn'
}

export function readTurnRoads(network: ReturnType<typeof importJunction>, mapId: string,
  cycle: typeof cycleFile, left: typeof leftFile) {
  const approach = network.player
  const center = approach.to
  const exits = network.outgoing.get(center.id)!
  function route(file: typeof cycle | typeof left, direction: -1 | 1) {
    const exit = exits.get(file.map.exit)
    requireField(file.map.network === mapId && exit?.dx === direction, file.map.id + '.map.exit')
    const entrySide = approach.street.width / 2
    const exitSide = exit.street.width / 2
    requireField(containsLanePoint(approach, file.spawn) && file.spawn.z > center.z + exitSide, file.map.id + '.spawn')
    requireField(direction*(file.triggers.finishX-center.x) > entrySide &&
      containsLanePoint(exit, {x:file.triggers.finishX,z:exit.start.z}), file.map.id + '.triggers.finishX')
    const {solidLength,arrowDistance} = file.map.approachPaint ?? {solidLength:24,arrowDistance:8}
    const endZ = center.z + exitSide + 1
    requireField(Number.isFinite(solidLength) && solidLength > 0 && endZ + solidLength <= approach.from.z &&
      Number.isFinite(arrowDistance) && arrowDistance >= 2.5 && arrowDistance+2.5 <= solidLength &&
      approach.width/2 > 1.32, file.map.id + '.map.approachPaint')
    // K3 runs beside the broken center line, on the learner's side. Leave the intersection open.
    const solid: RoadStrip = {x:center.x+0.22,z:endZ+solidLength/2,width:0.12,length:solidLength,heading:0}
    const arrowZ = endZ+arrowDistance
    // M1 in lane coordinates. Mirror the outline for the left turn.
    const arrow = [[-0.18,2.4],[0.18,2.4],[0.18,-0.65],[0.57,-1.03],[0.57,-0.44],
      [1.32,-1.42],[0.57,-2.4],[0.57,-1.8],[-0.18,-1.06]].map(([x,z]) => ({
      x:approach.end.x+direction*x, z:arrowZ+z,
    }))
    return { approach, exit, center, entrySide, exitSide, direction, startZ:file.spawn.z,solid,arrow }
  }
  const right = route(cycle, 1), leftRoad = route(left, -1)
  const oncoming = network.incoming.get(network.through.to.id)!
  const laneX = oncoming.start.x + left.map.oncomingOffset
  requireField(Number.isFinite(laneX) && Math.abs(left.map.oncomingOffset) + 0.9 <= oncoming.street.width/4,
    left.map.id + '.map.oncomingOffset')
  for (const variant of Object.values(left.scenarios)) {
    if ('signalOffsetSeconds' in variant) requireField(Number.isInteger(variant.signalOffsetSeconds) &&
      variant.signalOffsetSeconds >= 0, variant.id + '.signalOffsetSeconds')
    requireField(Array.isArray(variant.traffic) && variant.traffic.every(car => containsLanePoint(oncoming, {x:laneX, z:car.z}) &&
      containsLanePoint(oncoming, {x:laneX, z:car.z-car.spawnSpread})), variant.id + '.traffic')
  }
  const { trackWidth } = cycle.map
  requireField(Number.isFinite(trackWidth) && trackWidth > 0, cycle.map.id + '.map.trackWidth')
  const trackX = center.x + right.entrySide + cycle.map.trackOffset
  requireField(Number.isFinite(trackX) && cycle.map.trackOffset >= trackWidth/2 &&
    trackX - trackWidth/2 >= center.x + network.through.street.width/2, cycle.map.id + '.map.trackOffset')
  const northEdge = center.z - right.exitSide, southEdge = center.z + right.exitSide
  for (const variant of Object.values(cycle.scenarios)) {
    requireField(Array.isArray(variant.traffic) && variant.traffic.every(bike => bike.z >= southEdge && bike.z+bike.spawnSpread <= approach.from.z),
      variant.id + '.traffic')
  }
  const strip = (from: number, to: number): RoadStrip => ({
    x:trackX, z:(from+to)/2, heading:0, width:trackWidth, length:to-from,
  })
  const paths = [strip(network.through.to.z,northEdge), strip(southEdge,approach.from.z)]
  const crossingMarks: RoadStrip[] = []
  for (const side of [-1,1]) for (let z=northEdge+0.55; z+0.5<=southEdge; z+=1.65) {
    crossingMarks.push({x:trackX + side*(trackWidth/2 - 0.025), z, heading:0, width:0.25, length:1})
  }
  return { 'cycle-turn':{ ...right, trackX, trackWidth, paths, crossingMarks, northEdge, southEdge, yieldLineX:trackX + trackWidth/2 + 1.275 },
    'left-turn':{ ...leftRoad, oncoming, laneX } }
}
export type TurnRoad = ReturnType<typeof readTurnRoads>['cycle-turn' | 'left-turn']
