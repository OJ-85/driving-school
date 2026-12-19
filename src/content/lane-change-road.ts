import type laneChange from './lane-change.json'
import type { Lane, RoadStrip } from './road-network'
import { nonnegative, requireField } from './scenario-file'

export function readLaneChangeRoad(file: typeof laneChange) {
  const {map, spawn, triggers} = file
  const {laneWidth, southZ, northZ, pavementWidth, limit} = map
  requireField(Number.isFinite(laneWidth) && laneWidth > 2.4 && Number.isFinite(pavementWidth) && pavementWidth > 0 &&
    Number.isInteger(limit) && limit > 0 && Number.isFinite(southZ) && Number.isFinite(northZ) &&
    southZ > spawn.z + 2.2 && spawn.z > triggers.finishZ && triggers.finishZ > northZ + 2.2 &&
    spawn.x === laneWidth/2 && Number.isFinite(triggers.observationSeconds) && triggers.observationSeconds > 0 &&
    Number.isFinite(triggers.shortGapSeconds) && triggers.shortGapSeconds > 0 &&
    Number.isFinite(triggers.signalLeadSeconds) && triggers.signalLeadSeconds > 0, map.id + '.map')
  const from = {id:'etelä',x:0,z:southZ}, to = {id:'pohjoinen',x:0,z:northZ}
  const street = {name:map.street,width:2*laneWidth,limit,nodes:[from.id,to.id]}
  const length = southZ-northZ, middle = (southZ+northZ)/2
  function lane(x: number): Lane {
    return {from,to,street,length,dx:0,dz:-1,width:laneWidth,start:{x,z:southZ},end:{x,z:northZ}}
  }
  const lanes = {left:lane(-laneWidth/2),right:lane(laneWidth/2)}
  const pavements = [lanes.left,lanes.right].map(lane => ({lane, x:Math.sign(lane.start.x)*(laneWidth+pavementWidth/2),
    z:middle, heading:0, width:pavementWidth,length}))
  const surfaces = [{x:0,z:middle,width:street.width,length,heading:0}]
  const markings: RoadStrip[] = []
  for (let z=northZ+3; z<southZ-2; z+=9) markings.push({x:0,z,width:0.12,length:3,heading:0})
  // Both lane arrows point north. The divider separates parallel traffic.
  for (const {start} of Object.values(lanes)) for (let z=northZ+15; z<southZ-4; z+=35) {
    markings.push({x:start.x,z,width:0.18,length:3,heading:0})
    for (const sign of [-1,1]) markings.push({x:start.x+sign*0.25,z:z-1.05,width:0.18,length:1.04,heading:-sign*0.52})
  }
  for (const variant of Object.values(file.scenarios)) {
    if ('rearAmbulance' in variant) {
      const {z,speed,finishZ} = variant.rearAmbulance
      requireField(variant.targetLane === 'right' && z > spawn.z+5.05 && z+2.85 < southZ &&
        Number.isFinite(speed) && speed > spawn.speed && finishZ < spawn.z && finishZ > northZ+2.2,variant.id+'.rearAmbulance')
    }
    if ('busLane' in variant) {
      const {startZ,endZ,finishZ} = variant.busLane
      requireField(variant.targetLane === 'left' && spawn.z-2.2 > startZ && startZ > endZ &&
        endZ-4.4 > finishZ && finishZ > northZ+2.2,variant.id+'.busLane')
    }
    if ('taper' in variant) {
      const {signZ,startZ,endZ} = variant.taper
      requireField(variant.targetLane === 'left' && spawn.z > signZ && signZ > startZ && startZ > endZ &&
        endZ > triggers.finishZ,variant.id+'.taper')
      requireField(variant.traffic.length === 2 && variant.traffic[0].z+variant.traffic[0].spawnSpread < spawn.z &&
        variant.traffic[1].z > spawn.z+4.4,variant.id+'.traffic')
    }
    const actors = variant.traffic
    requireField((variant.targetLane === 'left' || variant.targetLane === 'right') && actors.length === ('taper' in variant ? 2 : 1) &&
      actors.every(actor => Number.isFinite(actor.z) && actor.z-2.2 > northZ && nonnegative(actor.spawnSpread) &&
      actor.z+actor.spawnSpread+2.2 < southZ && actor.speed > 0 && actor.speed <= limit/3.6), variant.id + '.traffic')
  }
  const {startZ,endZ} = file.scenarios.zipper.taper
  // Keep the left edge fixed. The right kerb moves one lane width towards it.
  function rightEdgeStrip(offset: number, width: number, fromX: number, fromZ: number, toX: number, toZ: number): RoadStrip {
    const heading = Math.atan2(toX-fromX, fromZ-toZ)
    return {heading,width,x:(fromX+toX)/2+offset*Math.cos(heading),z:(fromZ+toZ)/2+offset*Math.sin(heading),
      length:Math.hypot(toX-fromX,fromZ-toZ)}
  }
  const alongRightEdge = (offset: number,width: number) => [
    rightEdgeStrip(offset,width,laneWidth,southZ,laneWidth,startZ),
    rightEdgeStrip(offset,width,laneWidth,startZ,0,endZ),
    rightEdgeStrip(offset,width,0,endZ,0,northZ),
  ]
  const zipper = {
    surfaces:[{x:-laneWidth/2,z:middle,width:laneWidth,length,heading:0},...alongRightEdge(-laneWidth/2,laneWidth).slice(0,2)],
    pavements:[pavements[0],...alongRightEdge(pavementWidth/2,pavementWidth).map(strip => ({...strip,lane:lanes.right}))],
    markings:markings.filter(m => m.z > startZ+2 || (m.x < 0 && m.z < endZ-2)),
  }
  return {lanes, surfaces, pavements, markings, street, zipper}
}
