import type narrowFile from './narrow-street.json'
import type schoolFile from './school-zone.json'
import { containsLanePoint, importRoadNetwork } from './road-network'
import { nonnegative, requireField } from './scenario-file'

type StraightMap = Pick<typeof narrowFile.map, 'id' | 'street' | 'roadHalfWidth' | 'pavementWidth' | 'southZ' | 'northZ'>

export function straightRoad(map: StraightMap, boundaries: number[], limits: number[], centerLine: boolean) {
  const positions = [map.southZ, ...boundaries, map.northZ]
  requireField(positions.every((z,i) => Number.isFinite(z) && (!i || z < positions[i-1])) &&
    Number.isFinite(map.roadHalfWidth) && map.roadHalfWidth > 0 && Number.isFinite(map.pavementWidth) && map.pavementWidth > 0, map.id + '.map')
  requireField(limits.every(n => Number.isSafeInteger(n) && n > 0), map.id + '.map.limits')
  const nodes = positions.map((z,i) => ({id:String(i), x:0, z}))
  const streets = limits.map((limit,i) => ({name:map.street, width:map.roadHalfWidth*2,
    pavementWidth:map.pavementWidth, centerLine, limit, nodes:[nodes[i].id,nodes[i+1].id]}))
  const network = importRoadNetwork({nodes, streets})
  const lanes = streets.map(({nodes:[a,b]}) => network.outgoing.get(a)!.get(b)!)
  return {...network, lanes}
}

interface MeetingSign { code:'B3'|'B4', x:number, z:number, yaw:number }

export function readNarrowRoad(file: typeof narrowFile) {
  const {map, spawn} = file
  const road = straightRoad(map, [], [map.limit], false)
  const [lane] = road.lanes
  const opposing = road.outgoing.get(lane.to.id)!.get(lane.from.id)!
  const parkedX = lane.width - 0.9 - map.parkedKerbGap
  requireField(nonnegative(map.parkedKerbGap) && [map.clearanceTarget,map.meetingClearance].every(nonnegative) &&
    containsLanePoint(opposing, {x:map.passingX,z:spawn.z}) &&
    Math.abs(map.passingX) + 0.9 < lane.width && parkedX-map.passingX >= 1.8+map.clearanceTarget, map.id + '.map')
  requireField(containsLanePoint(lane, {x:spawn.x-0.9,z:spawn.z+2.2}) && containsLanePoint(lane, {x:spawn.x+0.9,z:spawn.z-2.2}), map.id + '.spawn')
  requireField(containsLanePoint(lane, {x:spawn.x,z:file.triggers.finishZ}), map.id + '.triggers.finishZ')
  requireField(map.parkedZ.length > 0 && map.parkedZ.every((z,i,row) =>
    containsLanePoint(lane, {x:parkedX-0.9,z}) && z+4.4 < spawn.z && z-4.4 > file.triggers.finishZ &&
    (!i || row[i-1]-z > 4.4)), map.id + '.map.parkedZ')
  const locations = map.meetingSigns
  if (locations) requireField(locations.playerZ < spawn.z-2.2 && locations.playerZ > map.parkedZ[0]+2.2 &&
    locations.oncomingZ < map.parkedZ[map.parkedZ.length-1]-2.2 && locations.oncomingZ > map.northZ, map.id+'.map.meetingSigns')
  const meetings = new Map<string,{player:MeetingSign,oncoming:MeetingSign}>()
  for (const variant of Object.values(file.scenarios)) {
    const code = variant.meetingControl ?? 'unsigned'
    requireField(code === 'unsigned' || code === 'B3' || code === 'B4',variant.id+'.meetingControl')
    if (code !== 'unsigned') {
      requireField(!!locations,map.id+'.map.meetingSigns')
      meetings.set(variant.id,{
        player:{code,x:lane.width+0.55,z:locations.playerZ,yaw:0},
        oncoming:{code:code === 'B3' ? 'B4' : 'B3',x:-opposing.width-0.55,z:locations.oncomingZ,yaw:Math.PI},
      })
    }
    requireField(Array.isArray(variant.traffic) && variant.traffic.every(car =>
      containsLanePoint(opposing, {x:car.x-0.9,z:car.z-car.spawnSpread-2.2}) &&
      containsLanePoint(opposing, {x:car.x+0.9,z:car.z+2.2})), variant.id + '.traffic')
  }
  const parked = map.parkedZ.map(z => ({x:parkedX,z,width:1.8,length:4.4,heading:0}))
  return {...road, lane, parked, meetings, signs:[{x:lane.width+0.55,z:spawn.z-8,limit:lane.street.limit}]}
}

export function readSchoolRoad(file: typeof schoolFile) {
  const {map, spawn} = file
  const road = straightRoad(map,[map.entryZ,map.exitZ],[map.outerLimit,map.schoolLimit,map.outerLimit],true)
  const [approach, school, exit] = road.lanes
  const firstSign = Math.max(spawn.z - 8, (spawn.z - 2.2 + approach.to.z)/2)
  requireField(containsLanePoint(approach, {x:spawn.x-0.9,z:spawn.z+2.2}) && containsLanePoint(approach, {x:spawn.x+0.9,z:spawn.z-2.2}) && spawn.z-2.2 > approach.to.z, map.id + '.spawn')
  requireField(containsLanePoint(exit, {x:spawn.x,z:file.triggers.finishZ}) && file.triggers.finishZ < exit.from.z, map.id + '.triggers.finishZ')
  requireField(map.gateZ < school.from.z && map.gateZ > school.to.z, map.id + '.map')
  const pavement = road.pavements.find(p => p.lane === school)!
  const kerb = pavement.x - pavement.width/2, farEdge = pavement.x + pavement.width/2
  for (const variant of Object.values(file.scenarios)) {
    requireField(Array.isArray(variant.traffic) && variant.traffic.length > 0 && variant.traffic.every(child =>
      child?.kind === 'child' && child.x <= farEdge && child.x-child.walkDistance > kerb &&
      [child.walkDistance,child.startDelay,child.speed,child.speedSpread].every(nonnegative) &&
      child.z < school.from.z && child.z > school.to.z), variant.id + '.traffic')
  }
  const signs = road.lanes.map((lane,i) => ({x:lane.width+0.55, z:i ? lane.from.z : firstSign, limit:lane.street.limit}))
  function sectionAt(frontZ: number) {
    return frontZ > school.from.z ? 0 : frontZ > exit.from.z ? 1 : 2
  }
  return {...road, signs, sectionAt, pavement}
}
