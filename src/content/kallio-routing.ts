import { shortestPath } from './shortest-path'
import { clipSegment } from './clip-segment'
import type { LessonLanguage } from './lesson-translations'

interface Road { id:number; nodes:number[]; name:string|null; sv:string|null; direction:number; limit?:string|null; roundabout?:boolean }
interface StreetMap { width:number; height:number; nodes:Record<string,number[]>; roads:Road[] }
interface TurnBan { from:number; via:number; to:number; only?:boolean }
type Point = [number,number]
type Side = 'north'|'east'|'south'|'west'
export interface Place { id:string; point:Point; roads:Road[]; side?:Side }
export function placeName(place:Place,language:LessonLanguage) {
  const sides={fi:{north:'pohjoisreuna',east:'itäreuna',south:'eteläreuna',west:'länsireuna'},
    sv:{north:'norra kanten',east:'östra kanten',south:'södra kanten',west:'västra kanten'},
    en:{north:'north edge',east:'east edge',south:'south edge',west:'west edge'}}
  const names=place.roads.map(r=>(language==='sv' && r.sv || r.name)!).sort((a,b)=>a.localeCompare(b,language))
  return names.join(' / ')+(place.side ? ' · '+sides[language][place.side] : '')
}
export interface Leg { from:string; to:string; start:Point; end:Point; length:number; road:Road }
interface Graph { places:Place[]; outgoing:Map<string,Leg[]>; bans:TurnBan[] }

export function buildStreetGraph(map:StreetMap,bans:TurnBan[]):Graph {
  const outgoing = new Map<string,Leg[]>(), nodes = new Map<string,Place>()
  const half = [map.width/2,map.height/2]
  function add(road:Road,from:Place,to:Place,length:number) {
    const leg = {road,from:from.id,to:to.id,start:from.point,end:to.point,length}
    const row = outgoing.get(from.id)
    if (row) row.push(leg)
    else outgoing.set(from.id,[leg])
  }
  for (const road of map.roads) {
    for (let i=1;i<road.nodes.length;i++) {
      const a = map.nodes[road.nodes[i-1]], b = map.nodes[road.nodes[i]]
      const range = clipSegment(a,b,half)
      if (!range) continue
      const ends = range.map((fraction,index) => {
        const id = fraction === 0 ? String(road.nodes[i-1]) : fraction === 1 ? String(road.nodes[i]) : `edge-${road.id}-${i}-${index}`
        let place = nodes.get(id)
        if (!place) {
          const point:Point = [a[0]+(b[0]-a[0])*fraction,a[1]+(b[1]-a[1])*fraction]
          const [x,z] = point
          const side = Math.abs(Math.abs(x)-half[0]) < 0.000001 ? (x<0 ? 'west' : 'east')
            : Math.abs(Math.abs(z)-half[1]) < 0.000001 ? (z<0 ? 'north' : 'south') : undefined
          place = {id,point,side,roads:[]}
          nodes.set(id,place)
        }
        if (!place.roads.some(r=>r.name===road.name)) place.roads.push(road)
        return place
      })
      const [from,to] = ends
      const length = Math.hypot(to.point[0]-from.point[0],to.point[1]-from.point[1])
      if (!length) continue
      if (road.direction >= 0) add(road,from,to,length)
      if (road.direction <= 0) add(road,to,from,length)
    }
  }
  const places = [...nodes.values()].filter(p=>p.side || p.roads.length>1)
  return {places,outgoing,bans}
}

export function findStreetRoute(graph:Graph,origin:string|string[],destination:string|string[]):Leg[]|undefined {
  const starts=typeof origin==='string' ? [origin] : origin
  const ends=new Set(typeof destination==='string' ? [destination] : destination)
  if (starts.some(id=>ends.has(id))) return []
  // The legal exits depend on the arriving way. Preserve that state in the shortest-path graph.
  const arrival = (leg:Leg) => ends.has(leg.to) ? 'finish' : [leg.road.id,leg.from,leg.to].join('/')
  const transition = (from:string,leg:Leg) => ({from,to:arrival(leg),length:leg.length,leg})
  const transitions = starts.flatMap(id=>graph.outgoing.get(id) ?? []).map(leg=>transition('start',leg))
  for (const row of graph.outgoing.values()) for (const incoming of row) {
    if (ends.has(incoming.to)) continue
    for (const exit of graph.outgoing.get(incoming.to) ?? []) {
      if (exit.to === incoming.from) continue
      if (graph.bans.some(b=>b.from===incoming.road.id && String(b.via)===incoming.to &&
        (b.only ? b.to!==exit.road.id : b.to===exit.road.id))) continue
      transitions.push(transition(arrival(incoming),exit))
    }
  }
  return shortestPath(transitions,'start','finish')?.map(step=>step.leg)
}

export type Maneuver = 'follow'|'straight'|'left'|'right'
export function junctionManeuver(entry:number,exit:number):Exclude<Maneuver,'follow'> {
  const angle=exit-entry
  const signed=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI
  if (Math.abs(signed)<25) return 'straight'
  return signed>0 ? 'right' : 'left'
}

export function routeSteps(legs:Leg[],junctions?:ReadonlySet<string>) {
  const steps:{road:Road; maneuver:Maneuver; length:number}[] = []
  for (const [i,leg] of legs.entries()) {
    const previous = legs[i-1], step = steps.at(-1)
    if (step && step.road.name === leg.road.name && !junctions?.has(leg.from)) { step.length += leg.length; continue }
    let maneuver:Maneuver = 'follow'
    if (previous) {
      const bearing = (l:Leg) => Math.atan2(l.end[1]-l.start[1],l.end[0]-l.start[0])
      maneuver = junctionManeuver(bearing(previous),bearing(leg))
    }
    steps.push({road:leg.road,maneuver,length:leg.length})
  }
  return steps
}
