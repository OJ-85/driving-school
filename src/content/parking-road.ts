import type parking from './parking.json'
import { northboundBay } from './departure-road'
import { crossingPaint } from './crossing-road'
import { straightRoad } from './residential-roads'
import { requireField } from './scenario-file'
import { bodyPoint, type Pose } from '../sim/vehicle'
import { importRoadNetwork } from './road-network'

type ParkingRoad = Pick<ReturnType<typeof northboundBay>,'lane'|'outerEdge'|'surfaces'|'pavements'|'markings'> & {
  target: Pose & {width:number,length:number}
  parked: Pose[]
  reverseEntry: boolean
  crosswalk?: {nearZ:number,farZ:number,clearance:number,signs:ReturnType<typeof crossingPaint>['signs']}
  signedCurb?: typeof parking.map.shopFront & {task:'passenger'|'shopping'}
  junction?: typeof parking.scenarios.junction.junction
}

export function parkingExtents(car: Pose, space: Pose) {
  const dx = car.x-space.x, dz = car.z-space.z, relative = car.heading-space.heading
  const cos = Math.cos(space.heading), sin = Math.sin(space.heading)
  const c = Math.abs(Math.cos(relative)), s = Math.abs(Math.sin(relative))
  return {across:Math.abs(dx*cos+dz*sin)+0.9*c+2.2*s, along:Math.abs(-dx*sin+dz*cos)+2.2*c+0.9*s}
}

function junctionParkingRoad(map:typeof parking.map, variant:typeof parking.scenarios.junction): ParkingRoad {
  const junction = variant.junction
  const {street,z,width,length,clearance,curbWidth,curbFromZ,curbToZ} = junction
  requireField(width > 3.6 && length > map.roadHalfWidth + clearance && clearance === 5 && street.trim().length > 0 &&
    curbWidth > 1.8 && curbWidth < map.roadHalfWidth && variant.traffic.length === 0 &&
    map.northZ < curbToZ && curbToZ < z-width/2-clearance-4.4 && curbFromZ > z+width/2+clearance+4.4 &&
    curbFromZ < variant.startZ && variant.startZ < map.southZ,variant.id+'.junction')
  const props = {limit:map.limit,pavementWidth:map.pavementWidth}
  const network = importRoadNetwork({
    nodes:[{id:'south',x:0,z:map.southZ},{id:'corner',x:0,z},{id:'north',x:0,z:map.northZ},{id:'west',x:-length,z}],
    streets:[{...props,name:map.street,width:2*map.roadHalfWidth,nodes:['south','corner','north']},
      {...props,name:street,width,nodes:['west','corner']}],
  })
  const lane = network.outgoing.get('south')!.get('corner')!
  // The west arm cuts only the west pavement. Keep the opposite kerb continuous across the mouth.
  const pavements = network.pavements.filter(strip => !(strip.lane.dz !== 0 && strip.x > 0))
  pavements.push({lane,x:map.roadHalfWidth+map.pavementWidth/2,z:(map.southZ+map.northZ)/2,
    heading:0,width:map.pavementWidth,length:map.southZ-map.northZ})
  const target = {x:map.roadHalfWidth-curbWidth/2,z:(curbFromZ+curbToZ)/2,width:curbWidth,length:curbFromZ-curbToZ,heading:0}
  return {lane,outerEdge:map.roadHalfWidth,surfaces:network.surfaces,pavements,markings:network.markings,target,
    parked:[],reverseEntry:false,junction}
}

export function readParkingRoads(file:typeof parking) {
  const {map,spawn,triggers} = file
  const road = straightRoad(map,[],[map.limit],true), [lane] = road.lanes
  requireField(map.northZ < map.bayNearZ-3 && map.bayFarZ+3 < map.southZ && map.bayNearZ < map.bayFarZ &&
    Number.isFinite(triggers.rearCheckSeconds) && triggers.rearCheckSeconds > 0 &&
    triggers.maxAlignmentDegrees > 0 && triggers.maxAlignmentDegrees < 45 && spawn.x === lane.start.x,map.id+'.map')
  return new Map(Object.values(file.scenarios).map((variant): [string,ParkingRoad] => {
    if ('junction' in variant) return [variant.id,junctionParkingRoad(map,variant)]
    if ('curbTask' in variant) {
      if ('clockStartMinute' in variant) requireField(Number.isInteger(variant.clockStartMinute) &&
        variant.clockStartMinute >= 0 && variant.clockStartMinute < 1440,variant.id+'.clockStartMinute')
      const {noStoppingZ,noParkingZ,parkingPlaceZ,endZ,width} = map.shopFront
      const task = variant.curbTask
      requireField((task === 'passenger' || task === 'shopping') && variant.traffic.length === 0 &&
        width > 1.8 && width < lane.width && endZ > map.northZ && variant.startZ < map.southZ &&
        variant.startZ-noStoppingZ > 2.2 && noStoppingZ-noParkingZ > 4.4 &&
        noParkingZ-parkingPlaceZ > 4.4 && parkingPlaceZ-endZ > 4.4,variant.id+'.shopFront')
      const x = lane.width-width/2
      const target = {x,z:(noStoppingZ+endZ)/2,width,length:noStoppingZ-endZ,heading:0}
      const markings = [...road.markings,
        {x:lane.width-width,z:(parkingPlaceZ+endZ)/2,width:0.1,length:parkingPlaceZ-endZ,heading:0},
        ...[parkingPlaceZ,endZ].map(z => ({x,z,width,length:0.1,heading:0}))]
      return [variant.id,{lane,outerEdge:lane.width,surfaces:road.surfaces,pavements:road.pavements,markings,target,
        parked:[],reverseEntry:false,signedCurb:{...map.shopFront,task}}]
    }
    if ('crosswalk' in variant) {
      const {z,depth,clearance,shopEndZ,curbStripWidth} = variant.crosswalk
      const nearZ = z + depth/2, farZ = z - depth/2
      requireField(depth > 0 && farZ > map.northZ && clearance === 5 && shopEndZ-nearZ >= clearance+4.4 &&
        curbStripWidth > 1.8 && curbStripWidth < lane.width && shopEndZ < variant.startZ && variant.startZ < map.southZ &&
        variant.traffic.length === 0,variant.id+'.crosswalk')
      const target = {x:lane.width-curbStripWidth/2,z:(shopEndZ+nearZ)/2,width:curbStripWidth,length:shopEndZ-nearZ,heading:0}
      const {stripes,signs} = crossingPaint(-lane.width,lane.width,z,depth)
      const markings = road.markings.filter(mark => mark.z+mark.length/2 < farZ || mark.z-mark.length/2 > nearZ)
      return [variant.id,{lane,outerEdge:lane.width,surfaces:road.surfaces,pavements:road.pavements,
        markings:[...markings,...stripes],target,parked:[],reverseEntry:false,crosswalk:{nearZ,farZ,clearance,signs}}]
    }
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
