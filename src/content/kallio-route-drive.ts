import network from '../../data/osm/kallio-drive-network-v1.json'
import bans from '../../data/osm/kallio-turns-v1.osm.json'
import { buildStreetGraph, findStreetRoute, routeSteps, placeName, type Leg } from './kallio-routing'
import type { LessonLanguage } from './lesson-translations'
import type { Pose } from '../sim/vehicle'

export const plannedKallioId = 'helsinki-kallio-v1-planned-route'
export interface KallioEndpoints { from:string; to:string }
export const defaultKallioRoute:KallioEndpoints = {from:'1525997431',to:'edge-75718296-2-1'}
export const plannedRoadWidth = 7
const graph = buildStreetGraph(network,bans)
export const plannedJunctionRadius=7
export const plannedJunctions=graph.places.filter(p=>!p.side)
export const networkBuildings = network.buildings
export function routeLabel(selection:KallioEndpoints,language:LessonLanguage) {
  return [selection.from,selection.to].map(id=>placeName(graph.places.find(p=>p.id===id)!,language)).join(' → ')
}

function segment(leg:Leg,at:number) {
  const [x,z]=leg.start, dx=(leg.end[0]-x)/leg.length, dz=(leg.end[1]-z)/leg.length
  return {x,z,dx,dz,at,length:leg.length,heading:Math.atan2(dx,-dz),road:leg.road}
}
type Segment = ReturnType<typeof segment>
export const networkSegments:Segment[] = []
const seen = new Set<string>()
for (const row of graph.outgoing.values()) for (const leg of row) {
  const key = [leg.road.id,...[leg.from,leg.to].sort()].join('/')
  if (!seen.has(key)) { seen.add(key); networkSegments.push(segment(leg,0)) }
}

function makeRoute(legs:Leg[]) {
  let length=0
  const segments=legs.map(leg=>{
    const s=segment(leg,length)
    length+=s.length
    return s
  })
  let at=0
  const steps=routeSteps(legs).map(step=>{
    const start=at
    at+=step.length
    return {...step,at:start}
  })
  return {segments,steps,length,bayStart:length-10,bayEnd:length-1}
}
export type PlannedRoute = ReturnType<typeof makeRoute>
const routes=new Map<string,PlannedRoute>()
export function plannedRoute(selection:KallioEndpoints):PlannedRoute {
  const key=selection.from+'/'+selection.to
  const cached=routes.get(key)
  if (cached) return cached
  if (!graph.places.some(p=>p.id===selection.from) || !graph.places.some(p=>p.id===selection.to))
    throw Error('Tuntematon Kallion reittipiste.')
  const legs=findStreetRoute(graph,selection.from,selection.to)
  if (!legs?.length) throw Error('Kallion pisteiden välillä ei ole ajoreittiä.')
  const result=makeRoute(legs)
  routes.set(key,result)
  return result
}
export function routePoint(route:PlannedRoute,at:number,right=0) {
  const s=route.segments.find(s=>at<s.at+s.length) ?? route.segments[route.segments.length-1]
  return {x:s.x+s.dx*(at-s.at)-s.dz*right,z:s.z+s.dz*(at-s.at)+s.dx*right,heading:s.heading}
}
function projection(s:Segment,p:Pick<Pose,'x'|'z'>) {
  return Math.max(0,Math.min(s.length,(p.x-s.x)*s.dx+(p.z-s.z)*s.dz))
}
export function onCarriageway(p:Pick<Pose,'x'|'z'>) {
  if (inPlannedJunction(p)) return true
  return networkSegments.some(s=>{
    const u=projection(s,p)
    return (p.x-s.x-s.dx*u)**2+(p.z-s.z-s.dz*u)**2 <= (plannedRoadWidth/2)**2
  })
}
export function inPlannedJunction(p:Pick<Pose,'x'|'z'>) {
  return plannedJunctions.some(j=>(p.x-j.point[0])**2+(p.z-j.point[1])**2<=plannedJunctionRadius**2)
}
export function routePosition(route:PlannedRoute,p:Pick<Pose,'x'|'z'>) {
  let best=Infinity,at=0,right=0,segment=route.segments[0]
  for (const s of route.segments) {
    const u=projection(s,p),dx=p.x-s.x,dz=p.z-s.z
    const gap=(dx-s.dx*u)**2+(dz-s.dz*u)**2
    if (gap<best) { best=gap; at=s.at+u; right=dz*s.dx-dx*s.dz; segment=s }
  }
  return {at,right,segment,distance:Math.sqrt(best)}
}
export const plannedText = {
  fi:{title:'Aja suunniteltu reitti Kalliossa',brief:'Seuraa reittiohjeita ja pysäytä auto määränpään vihreään ruutuun.',street:'Kallion reitti',finish:'Saavuit määränpäähän',kerb:'Auto poistui ajoradalta',miss:'Reitti jäi kesken',speed:'Nopeus ylitti 30 km/h',tip:'Seuraa seuraavaa katuohjetta ja pysy ajoradalla.',review:'Vertaa auton sijaintia annettuun reittiohjeeseen.',follow:'Seuraa katua',left:'Käänny vasemmalle',right:'Käänny oikealle',straight:'Jatka suoraan',bay:'Hidasta ja aja määränpään vihreään ruutuun.',stop:'Pysäytä auto tähän.'},
  sv:{title:'Kör den planerade rutten i Berghäll',brief:'Följ vägbeskrivningen och stanna i den gröna rutan vid målet.',street:'Rutten i Berghäll',finish:'Du kom fram till målet',kerb:'Bilen lämnade körbanan',miss:'Rutten blev ofullständig',speed:'Hastigheten översteg 30 km/h',tip:'Följ nästa anvisning och håll dig på körbanan.',review:'Jämför bilens läge med ruttanvisningen.',follow:'Följ gatan',left:'Sväng vänster',right:'Sväng höger',straight:'Fortsätt rakt fram',bay:'Sakta ner och kör in i den gröna rutan vid målet.',stop:'Stanna bilen här.'},
  en:{title:'Drive your planned Kallio route',brief:'Follow the directions and stop in the green bay at your destination.',street:'Kallio route',finish:'You reached your destination',kerb:'The car left the carriageway',miss:'Route incomplete',speed:'Speed exceeded 30 km/h',tip:'Follow the next street instruction and stay on the carriageway.',review:'Compare the position of the car with the route instruction.',follow:'Follow',left:'Turn left',right:'Turn right',straight:'Continue straight',bay:'Slow down and pull into the green destination bay.',stop:'Stop the car here.'},
}
export function plannedLesson(language:LessonLanguage='fi') {
  const t=plannedText[language]
  return {...t,id:plannedKallioId,kind:'Käsittelyharjoitus',area:language==='sv'?'Helsingfors':'Helsinki',place:t.street,scene:t.title,finished:t.finish,collision:t.kerb,other:''}
}
export function streetName(road:Leg['road'],language:LessonLanguage) {
  return (language==='sv' && road.sv || road.name) ?? ''
}
