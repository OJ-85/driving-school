import type signposted from './signposted.json'
import { importRoadNetwork } from './road-network'
import { requireField, text } from './scenario-file'

export function readSignpostedRoad(file:typeof signposted) {
  const {map,spawn,triggers}=file
  const road=importRoadNetwork(map)
  const boards=map.boards.map(b=>{
    const incoming=road.outgoing.get(b.from)?.get(b.at)
    const exits=road.outgoing.get(b.at)
    requireField(!!incoming && incoming.dz===-1 && !!exits && b.advance>12 && b.advance<incoming.length-10,b.at+'.approach')
    const choices=b.choices.map(c=>{
      const lane=exits.get(c.to)
      requireField(!!lane && c.to!==b.from && (lane.dz===-1 || Math.abs(lane.dx)===1) &&
        c.destinations.length>0 && c.destinations.every(text),b.at+'.exit')
      const direction=lane.dx<0 ? 'vasemmalle' : lane.dx>0 ? 'oikealle' : 'suoraan'
      return {lane,direction,destinations:c.destinations}
    })
    const labels=choices.flatMap(c=>c.destinations)
    requireField(new Set(labels).size===labels.length && new Set(b.choices.map(c=>c.to)).size===exits.size-1 &&
      choices.length===exits.size-1,b.at+'.choices')
    return {incoming,choices,x:incoming.to.x+incoming.street.width/2+3.7,z:incoming.to.z+b.advance}
  })
  requireField(boards.length>0 && boards[0].incoming.start.x===spawn.x && spawn.z>boards[0].z &&
    spawn.z<boards[0].incoming.from.z && triggers.finishDistance>12,map.id+'.spawn')
  for(const v of Object.values(file.scenarios)) {
    boards.forEach((board,i)=>{
      const choice=board.choices.find(c=>c.destinations.includes(v.destination))
      const next=boards[i+1]
      requireField(!!choice && (next ? choice.lane===next.incoming : choice.lane.length>triggers.finishDistance+3),v.id+'.destination')
    })
  }
  return {...road,pavements:[],boards}
}
