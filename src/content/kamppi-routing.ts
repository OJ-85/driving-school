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
  return {...graph,profiles:new Map(roads.map(r=>[r.id,r]))}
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

type Graph=ReturnType<typeof kamppiGraph>
function laneChoice(graph:Graph,entry:Leg,exit:Leg) {
  const road=graph.profiles.get(entry.road.id)!
  // Arrows describe the approach in the direction of travel. Way fragments
  // ending before the junction do not by themselves locate an exit.
  const side=entry.to===String(road.nodes.at(-1)) ? road.forward :
    entry.to===String(road.nodes[0]) ? road.backward : null
  if (!side?.turn || side.lanes<2 || side.bus || side.turn.length!==side.lanes || !road.name || !exit.road.name) return
  const arrows=side.turn.map(lane=>lane.split(';'))
  if (arrows.some(lane=>lane.some(a=>!['left','through','right'].includes(a)))) return
  const branches=graph.outgoing.get(entry.to)!.filter(l=>l.to!==entry.from)
  const onward=branches.filter(l=>l.road.name===road.name)
  if (branches.length<2 || onward.length!==1) return
  // At shallow forks such as Kaivokatu / Asema-aukio, compare the branches
  // with each other. Both can look straight relative to the arriving street.
  const delta=bearing([exit],false)-bearing(onward,false)
  const degrees=Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI
  if (exit.to!==onward[0].to && (Math.abs(degrees)<5 || Math.abs(degrees)>150)) return
  const move:'through'|'left'|'right'=exit.to===onward[0].to ? 'through' : degrees<0 ? 'left' : 'right'
  const lanes=arrows.flatMap((directions,i)=>directions.includes(move) ? [i+1] : [])
  if (!lanes.length || lanes.length===side.lanes) return
  return {arrows,lanes,move,junction:entry.to} as const
}

export function kamppiSteps(graph:Graph,legs:Leg[]) {
  const groups:Leg[][]=[]
  const choices=new Map<Leg,NonNullable<ReturnType<typeof laneChoice>>>()
  for (const [i,leg] of legs.entries()) {
    const choice=i ? laneChoice(graph,legs[i-1],leg) : undefined
    if (choice) choices.set(leg,choice)
    const group=groups.at(-1)
    if (!choice && group && group[0].road.name===leg.road.name && group[0].road.roundabout===leg.road.roundabout) group.push(leg)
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
    const choice=choices.get(group[0])
    const angle=previous && !exit ? junctionManeuver(bearing(previous,true),bearing(group,false)) : 'follow' as const
    const maneuver=choice ? choice.move==='through' ? 'straight' as const : choice.move : angle
    const fork=angle==='straight' && (maneuver==='left' || maneuver==='right')
    return [{road:group[0].road,length:length(group)+length(circle),maneuver,exit,choice,fork}]
  })
}
