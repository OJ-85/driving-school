// Builds the cars and trams of the Helsinki drives (data/osm/drives/traffic/<id>.json) from traffic.json:
// `node --import tsx scripts/build-city-traffic.ts`. The route files themselves do not change.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { kamppiGraph, type KamppiMap } from '../src/content/kamppi-routing'
import type { Leg } from '../src/content/kallio-routing'
import { laneWidth, placeOnRoute, roadWidth, routePlace, routeSegments, laneAt, type CityRoute } from '../src/content/city-route'
import { tramSection, type CityTraffic, type TrafficActor, type TrafficZone } from '../src/content/city-traffic'
import { buildCityRoute, lastIndex, readMap, readSpecs } from './build-city-drives'

type Point = [number,number]
interface CarSpec {kind:'car',/** Junction nodes the car passes. */ nodes:number[],/** Metres to drive before and after them. */ before?:number,after?:number,
  lane?:'left'|'right',when:number,at?:number}
interface TramSpec {kind:'tram',/** Where along the route the track is looked up. */ near:number,going:'ahead'|'back'|'across',before:number,after:number,
  when:number,at?:number,/** The stop to serve, and for how long. */ stop?:number,seconds?:number}
export type ActorSpec = CarSpec|TramSpec

const directory = new URL('../data/osm/drives/',import.meta.url)
const cm = (v:number) => Math.round(v*100)/100 || 0
const heading = (a:readonly number[],b:readonly number[]) => Math.atan2(b[0]-a[0],a[1]-b[1])
const bend = (a:number,b:number) => Math.atan2(Math.sin(b-a),Math.cos(b-a))
const gap = (a:readonly number[],b:readonly number[]) => Math.hypot(b[0]-a[0],b[1]-a[1])

/** The straightest way on from a leg, for as long as the street continues. */
function extend<L extends {start:Point,end:Point,length:number}>(first:L,metres:number,next:(leg:L) => L[],reverse:boolean) {
  const found:L[] = []
  let current = first, length = 0
  while (length<metres) {
    const turn = (l:L) => Math.abs(bend(heading(current.start,current.end),heading(l.start,l.end)))
    const [best] = next(current).filter(l => turn(l)<Math.PI/3 && !found.includes(l)).sort((a,b) => turn(a)-turn(b))
    if (!best) break
    if (reverse) found.unshift(best)
    else found.push(best)
    current = best
    length += best.length
  }
  return found
}

function carPath(spec:CarSpec,route:CityRoute,map:KamppiMap) {
  const graph = kamppiGraph({...map,turns:map.turns.filter(t => 'node' in t.via)})
  const all = [...graph.outgoing.values()].flat()
  // Extracts miss the limit of a few side streets. The traffic drives 30 km/h there.
  const filled = {...map,roads:map.roads.map(r => ({...r,limit:Number(r.limit)>0 ? r.limit : '30'}))}
  const build = (nodes:number[]) => buildCityRoute({id:route.id,area:route.area,nodes,start:0,finish:0,walkers:0,lane:spec.lane},filled)
  const ids = spec.nodes.map(String), first = ids[0], last = ids.at(-1)!
  const leaving = all.filter(l => l.from===first), entering = all.filter(l => l.to===last)
  const own = (list:Leg[],other:string) => list.find(l => l.from===other || l.to===other)
  const start = own(leaving,ids[1]) ?? leaving[0], end = own(entering,ids.at(-2)!) ?? entering[0]
  if (!start || !end) throw Error(route.id+': no street between '+ids.join(', '))
  const before = extend(start,spec.before ?? 0,l => all.filter(n => n.to===l.from && n.from!==l.to),true)
  const after = extend(end,spec.after ?? 0,l => all.filter(n => n.from===l.to && n.to!==l.from),false)
  const nodes = [...before.map(l => l.from),...ids,...after.map(l => l.to)].map(Number)
  if (nodes.some(Number.isNaN)) return build(nodes.filter(n => !Number.isNaN(n)))
  return build(nodes)
}

function tramPath(spec:TramSpec,route:CityRoute,map:KamppiMap):Point[] {
  type Track = {start:Point,end:Point,length:number,from:number,to:number}
  // Tracks are mapped in the direction the trams run.
  const tracks = map.tram.flatMap(t => t.nodes.slice(1).flatMap((to,i):Track[] => {
    const from = t.nodes[i], start = map.nodes[from] as Point, end = map.nodes[to] as Point
    return start && end && gap(start,end)>0 ? [{from,to,start,end,length:gap(start,end)}] : []
  }))
  const p = routePlace(route,spec.near), fx = Math.sin(p.heading), fz = -Math.cos(p.heading)
  const candidates = tracks.flatMap(t => {
    const along = (q:Point) => (q[0]-p.x)*fx+(q[1]-p.z)*fz, a = along(t.start), b = along(t.end), c = Math.cos(heading(t.start,t.end)-p.heading)
    if (a*b>0 || a===b || (spec.going==='ahead' ? c<0.85 : spec.going==='back' ? c>-0.85 : Math.abs(c)>0.95)) return []
    const u = a/(a-b), x = t.start[0]+u*(t.end[0]-t.start[0]), z = t.start[1]+u*(t.end[1]-t.start[1])
    return [{t,distance:Math.hypot(x-p.x,z-p.z)}]
  }).filter(c => c.distance<16).sort((a,b) => a.distance-b.distance)
  if (!candidates.length) throw Error(route.id+': no tram track at '+spec.near)
  const {t} = candidates[0]
  const legs = [...extend(t,spec.before,l => tracks.filter(n => n.to===l.from),true),t,...extend(t,spec.after,l => tracks.filter(n => n.from===l.to),false)]
  return resample([legs[0].start,...legs.map(l => l.end)],2,2.5)
}

/** Even steps along a line, with its corners rounded. */
function resample(points:Point[],step:number,sigma:number):Point[] {
  const marks = [0]
  for (let i=1;i<points.length;i++) marks.push(marks[i-1]+gap(points[i-1],points[i]))
  const total = marks.at(-1)!, count = Math.round(total/step)
  const at = (s:number):Point => {
    const i = Math.max(1,marks.findIndex(m => m>=Math.min(total,Math.max(0,s))-1e-9)), u = (s-marks[i-1])/(marks[i]-marks[i-1])
    return [points[i-1][0]+u*(points[i][0]-points[i-1][0]),points[i-1][1]+u*(points[i][1]-points[i-1][1])]
  }
  return Array.from({length:count+1},(_,k) => {
    let x = 0, z = 0, weight = 0
    for (let d=-6;d<=6;d++) {
      const w = Math.exp(-d*d/(2*sigma*sigma)), q = at(total*k/count+d)
      x += w*q[0]; z += w*q[1]; weight += w
    }
    return [x/weight,z/weight]
  })
}

/** Speeds for the limits and the bends, with room to slow down before each. */
function speeds(points:Point[],limit:(at:number) => number,lateral:number):[number,number,number][] {
  const marks = [0]
  for (let i=1;i<points.length;i++) marks.push(marks[i-1]+gap(points[i-1],points[i]))
  const v = points.map((_,i) => {
    const a = points[Math.max(0,i-2)], b = points[i], c = points[Math.min(points.length-1,i+2)]
    const turn = i>1 && i<points.length-2 ? Math.abs(bend(heading(a,b),heading(b,c)))/((gap(a,b)+gap(b,c))/2) : 0
    return Math.min(limit(marks[i]),Math.max(2.5,Math.sqrt(lateral/Math.max(turn,1e-4))))
  })
  for (let i=v.length-2;i>=0;i--) v[i] = Math.min(v[i],Math.sqrt(v[i+1]**2+2*1.4*(marks[i+1]-marks[i])))
  return points.map(([x,z],i) => [cm(x),cm(z),Math.round(v[i]*10)/10])
}

export function buildActor(spec:ActorSpec,id:number,route:CityRoute,map:KamppiMap):TrafficActor {
  const car = spec.kind==='car' ? carPath(spec,route,map) : undefined
  const line = car ? car.path.map(([x,z]):Point => [x,z]) : tramPath(spec as TramSpec,route,map)
  const path = speeds(line,at => car ? (laneAt(car,at).limit-2)/3.6 : 7.5,car ? 2 : 0.9)
  const marks = [0]
  for (let i=1;i<path.length;i++) marks.push(marks[i-1]+gap(path[i-1],path[i]))

  // Stretches where the vehicle and the learner would touch. Travelling the same way in one lane is no conflict.
  const reach = 0.9+(car ? 0.9 : tramSection.half.x)+0.35
  const near = path.map((p,i) => {
    let best = {distance:Infinity,at:0}
    for (const s of routeSegments(route)) {
      const x = p[0]-s.x, z = p[1]-s.z, u = Math.min(s.length,Math.max(0,x*s.dx+z*s.dz)), distance = Math.hypot(x-u*s.dx,z-u*s.dz)
      if (distance<best.distance) best = {distance,at:s.at+u}
    }
    const own = heading(path[Math.max(0,i-1)],path[Math.min(path.length-1,i+1)])
    return {...best,angle:bend(routePlace(route,best.at).heading,own)*180/Math.PI}
  })
  const zones:TrafficZone[] = []
  const signed = (map.controls as {id:number,kind:string,facing?:string}[]).filter(c => c.kind==='give_way').map(c => map.nodes[c.id] as Point).filter(Boolean)
  for (let i=0;i<path.length;i++) {
    if (near[i].distance>reach) continue
    const first = i, aligned = (k:number) => Math.abs(near[k].angle)<20
    while (i+1<path.length && near[i+1].distance<=reach) i++
    // A car that already is in the learner's lane when it appears is simply ahead.
    if (!first && aligned(0)) continue
    // Once it has joined the learner's lane, the one behind keeps the distance.
    let last = first
    while (last<i && ![0,1,2].every(k => last+k<=i && aligned(last+k))) last++
    const span = near.slice(first,last+1).map(n => n.at)
    const zone = {from:cm(marks[first]),to:cm(marks[Math.min(path.length-1,last+2)]),start:cm(Math.min(...span)-1),end:cm(Math.max(...span)+1)}
    if (zone.end<route.start+4 || zone.start>route.finish-2 || zone.from<(spec.at ?? 0)) continue
    const light = route.lights.some(l => l.at<=zone.start+2 && l.at>zone.start-45)
    const angle = near[Math.max(0,first-4)].angle
    // The learner's own give way sign, and signs on the other street.
    const ahead = (p:Point) => { const own = placeOnRoute(route,{x:p[0],z:p[1]},zone.start-6,20); return own.distance<3 && own.at<=zone.start+2 }
    const facing = signed.some(ahead), theirs = signed.some(p => path.some((q,k) => marks[k]<marks[first] && marks[k]>marks[first]-30 && gap(q,p)<3))
    const priority:Pick<TrafficZone,'first'|'reason'> = light ? {first:'light'} : !car ? {first:'other',reason:'tram'} : facing ? {first:'other',reason:'sign'} :
      theirs ? {first:'learner'} : Math.abs(angle)>140 ? {first:'other',reason:'oncoming'} : angle<-30 ? {first:'other',reason:'right'} : {first:'learner'}
    zones.push({...zone,...priority})
  }

  // Stop lines: before a conflict at lights the vehicle waits for the learner's red. Elsewhere it shares the learner's light.
  const lights:TrafficActor['lights'] = []
  for (const [index,light] of route.lights.entries()) {
    const zone = zones.find(z => z.first==='light' && index===lastIndex(route.lights,l => l.at<=z.start+2))
    const place = routePlace(route,light.at)
    if (zone) {
      const own = car?.lights.filter(l => l.at<zone.from && l.at>zone.from-45).at(-1)
      lights.push({at:cm(own?.at ?? zone.from-3),light:index,cross:true})
      continue
    }
    const k = path.reduce((best,p,i) => gap(p,[place.x,place.z])<gap(path[best],[place.x,place.z]) ? i : best,0)
    const distance = gap(path[k],[place.x,place.z]), angle = Math.abs(near[k].angle)
    if (distance>17 || !k || k===path.length-1 || (angle>35 && angle<145)) continue
    // The oncoming stop line is on the far side of the junction.
    const own = angle>90 ? car?.lights.filter(l => Math.abs(l.at-marks[k])<45).at(0)?.at ?? marks[k]-24 : marks[k]
    if (own>2) lights.push({at:cm(own),light:index,cross:false})
  }
  lights.sort((a,b) => a.at-b.at)

  const crossings = route.walkers.flatMap(id => {
    const c = route.crossings.find(o => o.id===id)!
    const i = path.findIndex(([x,z],k) => k>0 && Math.abs((x-c.x)*Math.sin(c.heading)-(z-c.z)*Math.cos(c.heading))<1.5 && Math.abs((x-c.x)*Math.cos(c.heading)+(z-c.z)*Math.sin(c.heading))<c.half)
    return i<0 ? [] : [{id,at:cm(marks[i])}]
  })
  let stop:TrafficActor['stop']
  if (spec.kind==='tram' && spec.stop) {
    const place = map.stops.find(s => s.id===spec.stop)!.point
    const i = path.reduce((best,p,k) => gap(p,place)<gap(path[best],place) ? k : best,0)
    stop = {at:cm(marks[i]+tramSection.half.y*2),seconds:spec.seconds ?? 10}
  }
  const street = car && laneAt(car,spec.at ?? 0)
  return {id,kind:spec.kind,name:street?.name ?? '',sv:street?.sv ?? '',when:spec.when,at:spec.at ?? (car ? 4.4 : 27),path,lights,zones,crossings,...(stop && {stop})}
}

export function readTrafficSpecs():Record<string,ActorSpec[]> {
  return JSON.parse(readFileSync(new URL('traffic.json',directory),'utf8'))
}
export function buildCityTraffic(id:string):CityTraffic {
  const spec = readSpecs().find(s => s.id===id)!, map = readMap(spec.area)
  const route = JSON.parse(readFileSync(new URL(id+'.json',directory),'utf8')) as CityRoute
  return {id,actors:readTrafficSpecs()[id].map((a,i) => {
    try { return buildActor(a,i,route,map) } catch (error) { throw Error(id+' '+i+': '+(error as Error).message) }
  })}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  for (const id of Object.keys(readTrafficSpecs())) writeFileSync(new URL('traffic/'+id+'.json',directory),JSON.stringify(buildCityTraffic(id))+'\n')
