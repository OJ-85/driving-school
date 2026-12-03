import type departureFile from './curb-departure.json'
import { containsLanePoint, type importJunction, type importRoadNetwork, type Lane, type RoadStrip } from './road-network'
import { requireField } from './scenario-file'

export function readDepartureRoad(network: ReturnType<typeof importJunction>, mapId: string, file: typeof departureFile) {
  const { map, spawn } = file
  const lane = network.player
  const walk = network.pavements.find(p => p.lane === lane)
  requireField(map.network === mapId && map.approach === lane.from.id && !!walk, map.id + '.map.approach')
  const roadEdge = lane.to.x + lane.width
  const { width, nearZ, farZ } = map.bay
  const outerEdge = roadEdge + width
  const start = walk.z - walk.length/2, end = walk.z + walk.length/2
  requireField(Number.isFinite(width) && width > 0 && nearZ >= start + walk.width &&
    farZ <= end - walk.width && farZ > nearZ, map.id + '.map.bay')
  requireField(spawn.x > roadEdge && spawn.x + 0.9 < outerEdge && spawn.z - 2.2 > nearZ && spawn.z + 2.2 < farZ, map.id + '.spawn')
  requireField(containsLanePoint(lane, {x:lane.start.x, z:file.triggers.finishZ}) &&
    file.triggers.finishZ >= start && file.triggers.finishZ < spawn.z, map.id + '.triggers.finishZ')
  for (const variant of Object.values(file.scenarios)) {
    requireField(Array.isArray(variant.traffic) && variant.traffic.every(car => car.z > spawn.z + 4.4 &&
      containsLanePoint(lane, {x:car.x - 0.9, z:car.z + 2.2}) && containsLanePoint(lane, {x:car.x + 0.9, z:car.z - 2.2})), variant.id + '.traffic')
  }
  return northboundBay(network, lane, map.bay)
}

export function northboundBay(network: Pick<ReturnType<typeof importRoadNetwork>, 'surfaces'|'pavements'|'markings'>,
  lane: Lane, {width, nearZ, farZ}: typeof departureFile.map.bay) {
  const walk = network.pavements.find(p => p.lane === lane)!
  const roadEdge = lane.start.x + lane.width/2, outerEdge = roadEdge + width
  const start = walk.z - walk.length/2, end = walk.z + walk.length/2
  function strip(x: number, width: number, from: number, to: number): RoadStrip {
    return {x, z:(from + to)/2, width, length:to-from, heading:0}
  }
  const bay = strip(roadEdge + width/2, width, nearZ, farZ)
  const pavement = (x: number, w: number, from: number, to: number) => ({...strip(x,w,from,to), lane})
  // The two transverse pieces carry the pavement around both corners of the inset bay.
  const behind = roadEdge + walk.width + width/2
  const detour = [pavement(walk.x,walk.width,start,nearZ), pavement(behind,width,nearZ-walk.width,nearZ),
    pavement(walk.x+width,walk.width,nearZ,farZ), pavement(behind,width,farZ,farZ+walk.width),
    pavement(walk.x,walk.width,farZ,end)]
  const markings = [...network.markings]
  for (let z = nearZ + 1; z + 0.5 <= farZ; z += 3) markings.push(strip(roadEdge,0.1,z-0.5,z+0.5))
  return {lane, roadEdge, outerEdge, bay, surfaces:[...network.surfaces,bay],
    pavements:network.pavements.flatMap(p => p === walk ? detour : [p]), markings}
}
