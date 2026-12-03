import type ruralEntry from './rural-entry.json'
import { approachMarkings, importRoadNetwork } from './road-network'
import { nonnegative, requireField } from './scenario-file'

export function readRuralEntryRoad(file:typeof ruralEntry) {
  const {map,spawn,triggers} = file
  const nodes = [{id:'west',x:-map.mainReach,z:0},{id:'junction',x:0,z:0},{id:'east',x:map.mainReach,z:0},
    {id:'south',x:0,z:map.approachLength}]
  const network = importRoadNetwork({nodes,streets:[
    {name:map.street,nodes:['west','junction','east'],width:2*map.mainHalfWidth,limit:map.mainLimit},
    {name:map.sideStreet,nodes:['south','junction'],width:2*map.sideHalfWidth,limit:map.approachLimit},
  ]})
  const approach = network.outgoing.get('south')!.get('junction')!
  const exits = network.outgoing.get('junction')!
  const east = exits.get('east')!, west = exits.get('west')!
  requireField(map.mainLimit === 80 && map.sideHalfWidth > 2.5 && map.mainHalfWidth > 3 && spawn.x === approach.start.x &&
    spawn.z + 2.2 < map.approachLength && spawn.z-2.2 > map.lineZ && map.lineZ >= map.mainHalfWidth &&
    triggers.finishDistance > 20 && triggers.finishDistance+5 < map.mainReach && triggers.observationSeconds > 0,map.id+'.map')
  for (const v of Object.values(file.scenarios)) {
    requireField(['left','right'].includes(v.turn) && v.traffic.length === 2 && new Set(v.traffic.map(car=>car.direction)).size === 2 &&
      v.traffic.every(car => car.kind === 'car' && Math.abs(car.direction) === 1 && car.x*car.direction < -5 && car.speed > 0 &&
        car.speed <= map.mainLimit/3.6 && nonnegative(car.spread) && Math.abs(car.x)+car.spread < map.mainReach),v.id+'.traffic')
  }
  const markings = [...network.markings]
  const strip = (x:number,z:number,width:number,length:number) => ({x,z,width,length,heading:0})
  for (const sign of [-1,1]) {
    const length = map.mainReach-map.sideHalfWidth
    markings.push(strip(sign*(map.sideHalfWidth+length/2),map.mainHalfWidth-0.15,length,0.12))
  }
  markings.push(strip(0,-map.mainHalfWidth+0.15,2*map.mainReach,0.12))
  const yieldSign = {x:map.sideHalfWidth+0.65,z:map.lineZ+0.6}
  const yieldPaint = approachMarkings('B5',approach.width,map.lineZ)
  const speedSigns = [-1,1].map(d=>({x:d*25,z:d*(map.mainHalfWidth+1),limit:map.mainLimit,yaw:-d*Math.PI/2}))
  return {surfaces:network.surfaces,pavements:[],markings,approach,east,west,yieldSign,yieldPaint,speedSigns}
}
