import { buildStreetGraph, junctionManeuver, placeName, type Leg, type Place } from './kallio-routing'
import type { LessonLanguage } from './lesson-translations'

type Side = {lanes:number,turn:string[]|null,tram:boolean[]|null,bus:number}|null
export type KamppiRoad = {id:number,nodes:number[],name:string|null,sv:string|null,direction:number|null,limit:string|null,
  forward:Side,backward:Side,cars?:boolean,access?:string,roundabout?:boolean,estimatedLanes?:boolean,sharedLane?:boolean}
interface Restriction {id:number,from:number,via:{node:number}|{ways:number[]},to:number,restriction:string,except?:string}
export type KamppiMap = {version:string,width:number,height:number,nodes:Record<string,number[]>,roads:KamppiRoad[],
  tram:{id:number,nodes:number[]}[],controls:{id:number,kind:string,crossing?:string}[],
  stops:{id:number,kind:string,name:string|null,sv:string|null,point:number[]}[],
  turns:Restriction[],buildings:{id:string,outer:number[][][],inner:number[][][]}[]}

export function kamppiGraph(map:KamppiMap) {
  const swedish=new Map(map.roads.filter(r=>r.name && r.sv).map(r=>[r.name,r.sv]))
  const roads=map.roads.flatMap(road=>{
    // A selected junction is never a delivery address or a destination on a restricted street.
    if (road.cars===false || road.access || road.direction===null) return []
    const forward=road.direction>=0 && road.forward && road.forward.lanes>road.forward.bus
    const backward=road.direction<=0 && road.backward && road.backward.lanes>road.backward.bus
    if (!forward && !backward) return []
    return [{...road,sv:road.sv ?? swedish.get(road.name) ?? null,direction:forward && backward ? 0 : forward ? 1 : -1}]
  })
  const bans=map.turns.flatMap(t=>{
    if (t.except?.split(';').includes('motorcar')) return []
    if (!('node' in t.via)) throw Error('Unsupported via way in Kamppi restriction '+t.id)
    // The graph already rejects an immediate reversal. A same-way U-turn ban
    // still permits continuing along that way through the intermediate node.
    if (t.restriction==='no_u_turn' && t.from===t.to) return []
    return [{from:t.from,via:t.via.node,to:t.to,only:t.restriction.startsWith('only_')}]
  })
  const graph=buildStreetGraph({...map,roads},bans)
  // Keep unnamed links for routing but only offer identifiable endpoints.
  graph.places=graph.places.map(p=>({...p,roads:p.roads.filter(r=>r.name)}))
    .filter(p=>p.roads.length>=(p.side ? 1 : 2))
  return graph
}

export function kamppiPlaces(places:Place[],language:LessonLanguage) {
  // Both carriageways of a divided street can meet the same cross street.
  // Search from/to the whole junction without adding links between its nodes.
  const groups=new Map<string,{id:string,label:string,nodes:string[]}>()
  for (const p of places) {
    const id=placeName(p,'fi')
    const group=groups.get(id) ?? {id,label:placeName(p,language),nodes:[]}
    group.nodes.push(p.id)
    groups.set(id,group)
  }
  return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,language))
}

// At rounded corners two adjacent segments can be almost parallel, even
// when the driver turns. Sample up to 40 m on each side within the street.
function bearing(legs:Leg[],reverse:boolean) {
  let dx=0,dz=0,remaining=40
  for (let i=0;i<legs.length && remaining>0;i++) {
    const leg=legs[reverse ? legs.length-1-i : i]
    const part=Math.min(remaining,leg.length)/leg.length
    dx+=part*(leg.end[0]-leg.start[0])
    dz+=part*(leg.end[1]-leg.start[1])
    remaining-=leg.length
  }
  return Math.atan2(dx,-dz)
}

export function kamppiSteps(graph:ReturnType<typeof kamppiGraph>,legs:Leg[]) {
  const groups:Leg[][]=[]
  for (const leg of legs) {
    const group=groups.at(-1)
    if (group && group[0].road.name===leg.road.name && group[0].road.roundabout===leg.road.roundabout) group.push(leg)
    else groups.push([leg])
  }
  const length=(group:Leg[])=>group.reduce((sum,leg)=>sum+leg.length,0)
  return groups.flatMap((group,i)=>{
    if (group[0].road.roundabout && i<groups.length-1) return []
    const previous=groups[i-1]
    const circle=previous?.[0].road.roundabout ? previous : []
    // Count each exit node passed after entering, including the chosen exit.
    // Do not announce a separate turn for every short way around the island.
    const exit=circle.filter(l=>graph.outgoing.get(l.to)?.some(e=>!e.road.roundabout)).length
    const maneuver=previous && !exit ? junctionManeuver(bearing(previous,true),bearing(group,false)) : 'follow' as const
    return [{road:group[0].road,length:length(group)+length(circle),maneuver,exit}]
  })
}
