import type parking from './parking.json'
import { northboundBay } from './departure-road'
import { straightRoad } from './residential-roads'
import { requireField } from './scenario-file'
import { bodyPoint, type Pose } from '../sim/vehicle'

export function parkingExtents(car: Pose, space: Pose) {
  const dx = car.x-space.x, dz = car.z-space.z, relative = car.heading-space.heading
  const cos = Math.cos(space.heading), sin = Math.sin(space.heading)
  const c = Math.abs(Math.cos(relative)), s = Math.abs(Math.sin(relative))
  return {across:Math.abs(dx*cos+dz*sin)+0.9*c+2.2*s, along:Math.abs(-dx*sin+dz*cos)+2.2*c+0.9*s}
}

export function readParkingRoads(file:typeof parking) {
  const {map,spawn,triggers} = file
  const road = straightRoad(map,[],[map.limit],true), [lane] = road.lanes
  requireField(map.northZ < map.bayNearZ-3 && map.bayFarZ+3 < map.southZ && map.bayNearZ < map.bayFarZ &&
    triggers.maxAlignmentDegrees > 0 && triggers.maxAlignmentDegrees < 45 && spawn.x === lane.start.x,map.id+'.map')
  return new Map(Object.values(file.scenarios).map(variant => {
    const {space,bayWidth,reverseEntry,traffic} = variant
    requireField(Number.isFinite(bayWidth) && bayWidth > 0,variant.id+'.bayWidth')
    const ground = northboundBay(road,lane,{width:bayWidth,nearZ:map.bayNearZ,farZ:map.bayFarZ})
    const target = {...space,heading:space.angle*Math.PI/180}
    requireField(space.width > 1.8 && space.length > 4.4 && [0,45,90].includes(space.angle) &&
      variant.startZ > map.bayNearZ && variant.startZ < map.bayFarZ && reverseEntry === (space.angle === 0),
      variant.id+'.space')
    const parked = traffic.map(actor => ({x:actor.x,z:actor.z,heading:target.heading}))
    requireField(traffic.length === 2 && traffic.every(actor => actor.kind === 'car' && actor.speed === 0) &&
      parked.every(p => {
        const offset = Math.abs(p.z-target.z)
        return p.x === target.x && (offset*Math.cos(target.heading) >= space.length || offset*Math.sin(target.heading) >= space.width)
      }) && parked[0].z < target.z && parked[1].z > target.z,variant.id+'.traffic')
    const markings = [...ground.markings]
    for (const pose of [target,...parked]) {
      for (const x of [-space.width/2,space.width/2]) for (const z of [-space.length/2,space.length/2]) {
        const corner = bodyPoint(pose,x,z)
        requireField(corner.x >= ground.roadEdge && corner.x < ground.outerEdge && corner.z > map.bayNearZ && corner.z < map.bayFarZ,
          variant.id+'.space')
      }
      for (const side of [-1,1]) {
        markings.push({...bodyPoint(pose,side*space.width/2,0),heading:pose.heading,width:0.09,length:space.length})
        markings.push({...bodyPoint(pose,0,side*space.length/2),heading:pose.heading,width:space.width,length:0.09})
      }
    }
    return [variant.id,{...ground,markings,target,parked,reverseEntry}]
  }))
}
