import type detour from './detour.json'
import type signposted from './signposted.json'
import { importRoadNetwork } from './road-network'
import { requireField, text } from './scenario-file'

export function readSignpostedRoad(file:typeof signposted | typeof detour) {
  const {map,spawn,triggers}=file
  const road=importRoadNetwork(map)
  const boards=map.boards.map(b=>{
    const incoming=road.outgoing.get(b.from)?.get(b.at)
    const exits=road.outgoing.get(b.at)
    requireField(!!incoming && (Math.abs(incoming.dx)===1 || Math.abs(incoming.dz)===1) && !!exits && b.advance>12 && b.advance<incoming.length-10,b.at+'.approach')
    const choices=b.choices.map(c=>{
      const lane=exits.get(c.to)
      requireField(!!lane && c.to!==b.from && (Math.abs(lane.dz)===1 || Math.abs(lane.dx)===1) &&
        c.destinations.length>0 && c.destinations.every(text),b.at+'.exit')
      const turn=incoming.dx*lane.dz-incoming.dz*lane.dx
      const direction: 'vasemmalle' | 'oikealle' | 'suoraan' = turn<0 ? 'vasemmalle' : turn>0 ? 'oikealle' : 'suoraan'
      return {lane,turn,direction,destinations:c.destinations}
    })
    const labels=choices.flatMap(c=>c.destinations)
    requireField(new Set(labels).size===labels.length && new Set(b.choices.map(c=>c.to)).size===exits.size-1 &&
      choices.length===exits.size-1,b.at+'.choices')
    const lateral=incoming.street.width/2+3.7
    return {incoming,choices,x:incoming.to.x-incoming.dx*b.advance-incoming.dz*lateral,
      z:incoming.to.z-incoming.dz*b.advance+incoming.dx*lateral}
  })
  requireField(boards.length>0 && boards[0].incoming.dz===-1 && boards[0].incoming.start.x===spawn.x && spawn.z>boards[0].z &&
    spawn.z<boards[0].incoming.from.z && triggers.finishDistance>12,map.id+'.spawn')
  for(const v of Object.values(file.scenarios)) {
    boards.forEach((board,i)=>{
      const choice=board.choices.find(c=>c.destinations.includes(v.destination))
      const next=boards[i+1]
      requireField(!!choice && (next ? choice.lane===next.incoming : choice.lane.length>triggers.finishDistance+3),v.id+'.destination')
    })
  }
  let closure
  if ('closure' in map) {
    const {from,to,setback}=map.closure
    const lane=road.outgoing.get(from)?.get(to)
    requireField(!!lane && Number.isFinite(setback) && setback>lane.street.width/2+2.2 && setback<lane.length/2,
      map.id+'.closure')
    for (const board of boards) {
      const closed=board.choices.find(c=>c.lane===lane || c.lane.from===lane.to && c.lane.to===lane.from)
      requireField(!closed || !Object.values(file.scenarios).some(v=>closed.destinations.includes(v.destination)),map.id+'.closure')
    }
    closure={x:(lane.from.x+lane.to.x)/2,z:(lane.from.z+lane.to.z)/2,length:lane.length-2*setback,
      width:lane.street.width,heading:Math.atan2(lane.dx,-lane.dz)}
  }
  return {...road,pavements:[],boards,closure}
}
