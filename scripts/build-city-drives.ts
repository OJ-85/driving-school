// Builds the routes driven in the imported Helsinki areas (data/osm/drives/<id>.json) from their street
// networks: `node --import tsx scripts/build-city-drives.ts`. routes.json names each route by the junction
// nodes it visits. A drive keeps its own copy of the geometry, so a later import cannot change old recordings.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { findStreetRoute, type Leg } from '../src/content/kallio-routing'
import { kamppiGraph, type KamppiMap, type KamppiRoad } from '../src/content/kamppi-routing'
import { laneWidth, roadMargin, type CityRoute } from '../src/content/city-route'

type Point = [number,number]
export interface RouteSpec {id:string,area:string,nodes:number[],start:number,finish:number,walkers:number,
  /** The lane to start in where the route leaves a choice. */
  lane?:'left'|'right'}
type AreaRoad = KamppiRoad & {layer?:number,tunnel?:boolean}
type Control = KamppiMap['controls'][number] & {markings?:string,facing?:string}

// The reserved lane of these streets is the left one, shared with trams (vehicle:lanes or access:lanes=no|yes in
// OpenStreetMap). Elsewhere bus lanes are on the right.
const leftReserved = new Set([123813196,30263137,238575336])

const directory = new URL('../data/osm/',import.meta.url)
const cm = (v:number) => Math.round(v*100)/100 || 0
const turnOf = (a:number,b:number) => Math.atan2(Math.sin(b-a),Math.cos(b-a))
const headingOf = (a:Point,b:Point) => Math.atan2(b[0]-a[0],a[1]-b[1])
export function lastIndex<V>(list:readonly V[],test:(v:V) => boolean) {
  for (let i=list.length-1;i>=0;i--) if (test(list[i])) return i
  return -1
}
const between = (a:Point,b:Point) => Math.hypot(b[0]-a[0],b[1]-a[1])

export function readSpecs():RouteSpec[] {
  return JSON.parse(readFileSync(new URL('drives/routes.json',directory),'utf8'))
}

/** Lanes of a leg in the direction of travel. */
function profile(road:AreaRoad,leg:Leg) {
  const nodes = road.nodes.map(String), ahead = nodes.some((id,i) => id===leg.from && nodes[i+1]===leg.to)
  const side = (ahead ? road.forward : road.backward)!, other = road.direction===0 ? (ahead ? road.backward : road.forward) : null
  return {ahead,side,back:road.sharedLane ? 0 : other?.lanes ?? 0}
}

export function buildCityRoute(spec:RouteSpec,map:KamppiMap):CityRoute {
  // The street graph knows restrictions at one junction. One that runs through a whole street is checked on the
  // finished route instead.
  const through = map.turns.filter(t => !('node' in t.via))
  const graph = kamppiGraph({...map,turns:map.turns.filter(t => 'node' in t.via)})
  const legs:Leg[] = []
  for (let i=1;i<spec.nodes.length;i++) {
    const part = findStreetRoute(graph,String(spec.nodes[i-1]),String(spec.nodes[i]))
    if (!part?.length) throw Error(spec.id+': no route from '+spec.nodes[i-1]+' to '+spec.nodes[i])
    legs.push(...part)
  }
  const ways = legs.map(l => l.road.id).filter((id,i,list) => id!==list[i-1])
  for (const t of through) {
    if (!('ways' in t.via) || t.except?.split(';').includes('motorcar')) continue
    const banned = [t.from,...t.via.ways,t.to]
    if (!t.restriction.startsWith('no_')) {
      if (ways.includes(t.from)) throw Error(spec.id+': check turn restriction '+t.id)
    } else if (ways.some((_,i) => banned.every((id,k) => ways[i+k]===id))) throw Error(spec.id+': breaks turn restriction '+t.id)
  }
  const roads = new Map(map.roads.map(r => [r.id,r as AreaRoad]))
  const starts:number[] = []
  let total = 0
  for (const leg of legs) { starts.push(total); total += leg.length }

  // A turn is a change of street of 40 degrees or more. Short links inside a wide junction belong to it, and
  // where the street bends before its name changes, the turn is at the bend.
  function sample(at:number) {
    const s = Math.max(0,Math.min(total-0.01,at)), i = lastIndex(starts,d => d<=s)
    return headingOf(legs[i].start,legs[i].end)
  }
  const corners:{at:number,angle:number,to:number}[] = []
  for (let i=1;i<legs.length;i++) {
    if (legs[i].road.name===legs[i-1].road.name) continue
    const last = corners.at(-1)
    const reach = [14,30].find(d => Math.abs(turnOf(sample(starts[i]-d),sample(starts[i]+d)))*180/Math.PI>=40)
    if (!reach) continue
    const before = sample(starts[i]-reach), angle = turnOf(before,sample(starts[i]+reach))
    let at = starts[i]
    if (reach>14) for (at=starts[i]-reach;Math.abs(turnOf(before,sample(at)))<Math.abs(angle)/2;) at++
    if (last && starts[i]-last.to<(reach>14 ? 45 : 25) && Math.sign(last.angle)===Math.sign(angle)) continue
    corners.push({at,angle,to:starts[i]})
  }

  // Choose the lane for the next turn early: leftmost for a left turn, rightmost for a right turn. After a
  // turn, stay in the lane it led to. Lanes reserved for buses and trams are not for cars.
  let hold:'left'|'right' = spec.lane ?? 'right', lastCorner = -Infinity
  const stretches = legs.map((leg,i) => {
    const road = roads.get(leg.road.id)!, {side,back} = profile(road,leg)
    const next = corners.find(c => c.at>starts[i]), previous:typeof corners[number] | undefined = corners[lastIndex(corners,c => c.at<=starts[i])]
    const reservedLeft = leftReserved.has(road.id) ? 1 : 0
    const first = reservedLeft, last = side.lanes-1-(reservedLeft ? 0 : side.bus)
    if (previous && previous.at!==lastCorner) { hold = previous.angle<0 ? 'left' : 'right'; lastCorner = previous.at }
    if (next && next.at-starts[i]<400 && !(previous && starts[i]-previous.at<15)) hold = next.angle<0 ? 'left' : 'right'
    const arrows = side.turn?.length===side.lanes ? side.turn : null
    let lane = hold==='left' ? first : last
    if (arrows && !(next && next.at-starts[i]<115) && !(previous && starts[i]-previous.at<15)) {
      const through = arrows.flatMap((a,k) => k>=first && k<=last && /through|none/.test(a) ? [k] : [])
      if (through.length && !through.includes(lane)) lane = hold==='left' ? through[0] : through.at(-1)!
    }
    const width = (road.sharedLane ? 1 : side.lanes+back)*laneWidth
    return {at:starts[i],name:road.name ?? '',sv:leg.road.sv ?? road.name ?? '',limit:Number(road.limit),lanes:side.lanes,back,lane,
      shared:!!road.sharedLane,arrows,reserved:reservedLeft ? 'left' as const : side.bus ? 'right' as const : undefined,width,offset:road.sharedLane ? 0 : -width/2+(back+lane+0.5)*laneWidth}
  })
  // A limit tagged on a few metres only, such as a junction, gives way to a lower one beside it.
  for (let i=0;i<stretches.length;) {
    let next=i+1
    while (stretches[next]?.limit===stretches[i].limit) next++
    const lower=Math.min(stretches[i-1]?.limit ?? Infinity,stretches[next]?.limit ?? Infinity)
    if (i && next<stretches.length && stretches[next].at-stretches[i].at<60 && lower<stretches[i].limit)
      for (let k=i;k<next;k++) stretches[k].limit=lower
    i=next
  }
  for (const s of stretches) if (!(s.limit>0)) throw Error(spec.id+': no speed limit on '+s.name)

  // Smooth the centreline and the lane offset along one metre samples. Corners get a wider curve, so that
  // the driven lane bends at least as gently as a car can steer.
  const raw = (s:number):Point => {
    const at = Math.max(0,Math.min(total,s)), i = Math.max(0,lastIndex(starts,d => d<=at)), leg = legs[i], u = Math.min(1,(at-starts[i])/leg.length)
    return [leg.start[0]+u*(leg.end[0]-leg.start[0]),leg.start[1]+u*(leg.end[1]-leg.start[1])]
  }
  const offsetAt = (s:number) => stretches[lastIndex(stretches,p => p.at<=Math.max(0,Math.min(total,s)))].offset
  const nodes:Point[] = [], offsets:number[] = []
  const count = Math.round(total)
  for (let i=0;i<=count;i++) {
    const s = total*i/count
    let sigma = 3
    for (const c of corners) {
      const inner = Math.max(0,Math.sign(c.angle)*offsetAt(c.at-10),Math.sign(c.angle)*offsetAt(c.at+10))
      const wanted = (6.6+inner)/0.886
      sigma = Math.max(sigma,3+(wanted-3)*Math.exp(-(((s-c.at)/24)**2)))
    }
    let x = 0, z = 0, o = 0, weight = 0, oWeight = 0
    for (let d=-30;d<=30;d++) {
      const w = Math.exp(-d*d/(2*sigma*sigma)), p = raw(s+d)
      x += w*p[0]; z += w*p[1]; weight += w
      const v = Math.exp(-d*d/(2*8*8))
      o += v*offsetAt(s+d); oWeight += v
    }
    nodes.push([x/weight,z/weight])
    offsets.push(o/oWeight)
  }
  const guide = nodes.map((p,i):Point => {
    const h = headingOf(nodes[Math.max(0,i-1)],nodes[Math.min(count,i+1)])
    return [p[0]+offsets[i]*Math.cos(h),p[1]+offsets[i]*Math.sin(h)]
  })
  // Resample every two metres along the driven lane and keep where each source metre ended up.
  const along = [0]
  for (let i=1;i<guide.length;i++) along.push(along[i-1]+between(guide[i-1],guide[i]))
  const place = (s:number) => { const u = Math.max(0,Math.min(count,s*count/total)), i = Math.min(count-1,Math.floor(u)); return along[i]+(u-i)*(along[i+1]-along[i]) }
  const length = along.at(-1)!, steps = Math.ceil(length/2)
  const path = Array.from({length:steps+1},(_,k):[number,number,number] => {
    const s = length*k/steps, i = Math.max(1,along.findIndex(d => d>=s-1e-9)), u = (s-along[i-1])/(along[i]-along[i-1])
    return [cm(guide[i-1][0]+u*(guide[i][0]-guide[i-1][0])),cm(guide[i-1][1]+u*(guide[i][1]-guide[i-1][1])),cm(offsets[i-1]+u*(offsets[i]-offsets[i-1]))]
  })
  const pathHeading = (s:number) => { const k = Math.max(0,Math.min(steps-1,Math.floor(s/length*steps))); return headingOf(path[k] as unknown as Point,path[k+1] as unknown as Point) }

  const turns = corners.map(c => {
    const centre = place(c.at)
    const entry = pathHeading(centre-28), exit = pathHeading(centre+28)
    let start = centre, end = centre
    while (start>centre-28 && Math.abs(turnOf(entry,pathHeading(start)))>0.12) start -= 0.5
    while (end<centre+28 && Math.abs(turnOf(exit,pathHeading(end)))>0.12) end += 0.5
    const to = stretches.find(s => s.at>=c.to-0.01)!
    return {start:cm(start),end:cm(end),side:c.angle<0 ? 'left' as const : 'right' as const,name:to.name,sv:to.sv}
  })

  const controls = new Map((map.controls as Control[]).map(c => [String(c.id),c]))
  const lights:{id:number,at:number}[] = [], crossings:CityRoute['crossings'] = [], junctions:number[] = []
  let lastLine = -Infinity
  legs.forEach((leg,i) => {
    const at = starts[i]+leg.length, control = controls.get(leg.to)
    const branches = new Set([...(graph.outgoing.get(leg.to) ?? [])].filter(l => l.to!==leg.from && l.to!==legs[i+1]?.to).map(l => l.to))
    const arriving = map.roads.some(r => r.cars!==false && r.name!==leg.road.name && r.nodes.includes(Number(leg.to)))
    if (branches.size || arriving) junctions.push(cm(place(at)))
    if (!control || i===legs.length-1) return
    const {ahead} = profile(roads.get(leg.road.id)!,leg)
    // Just after a turn, a crossing or an undirected signal belongs to the traffic coming the other way.
    const exit = corners.some(c => at>c.at && at-c.at<30)
    if (control.kind==='signals' && !(exit && !control.facing) && (!control.facing || control.facing==='both' || control.facing===(ahead ? 'forward' : 'backward'))) {
      lights.push({id:control.id,at:cm(place(at))})
      lastLine = at
    }
    if (control.kind!=='crossing') return
    const signalled = control.crossing==='traffic_signals'
    // Without a mapped stop line, stop before the first signalled crossing of the junction.
    if (signalled && !exit && at-lastLine>45) {
      const ahead2 = legs.slice(i+1,i+6).find(l => controls.get(l.to)?.kind==='signals')
      if (!ahead2 || starts[legs.indexOf(ahead2)]+ahead2.length-at>8) { lights.push({id:control.id,at:cm(place(at-3))}); lastLine = at-3 }
    }
    const s = place(at), stretch = stretches[i], [x,z] = raw(at)
    crossings.push({id:control.id,at:cm(s),x:cm(x),z:cm(z),heading:cm(pathHeading(s)),half:cm(stretch.width/2+roadMargin),
      signalled,marked:control.crossing!=='unmarked' && control.markings!=='no'})
  })
  const start = spec.start, finish = cm(length-spec.finish)
  const used = lights.filter(l => l.at>start+6 && l.at<finish)

  // Pedestrians step out on marked crossings without signals, away from the start, turns and stop lines.
  const walkers:number[] = []
  for (const c of crossings) {
    if (c.signalled || !c.marked || c.at<start+45 || c.at>finish-12 || turns.some(t => c.at>t.start-14 && c.at<t.end+6) ||
      used.some(l => Math.abs(l.at-c.at)<30) || walkers.some(id => c.at-crossings.find(o => o.id===id)!.at<90)) continue
    if (walkers.length<spec.walkers) walkers.push(c.id)
  }

  // Every carriageway close to the route: a car may use any of it without hitting a kerb.
  const near = ([ax,az]:number[],[bx,bz]:number[]) => path.some(([x,z],k) => k%3===0 && segmentGap(x,z,ax,az,bx,bz)<32)
  const surfaces:CityRoute['surfaces'] = []
  for (const road of map.roads as AreaRoad[]) {
    if ((road.layer ?? 0)<0) continue
    const lanes = road.sharedLane ? 1 : (road.forward?.lanes ?? 0)+(road.backward?.lanes ?? 0)
    let line:Point[] = []
    const close = () => { if (line.length>1) surfaces.push({half:cm(Math.max(lanes,1)*laneWidth/2+roadMargin),points:line}); line = [] }
    for (let i=1;i<road.nodes.length;i++) {
      const a = map.nodes[road.nodes[i-1]] as Point, b = map.nodes[road.nodes[i]] as Point
      if (!near(a,b)) { close(); continue }
      if (!line.length) line.push(a)
      line.push(b)
    }
    close()
  }
  const lanes:CityRoute['lanes'] = []
  for (const s of stretches) {
    const entry = {at:cm(place(s.at)),name:s.name,sv:s.sv,limit:s.limit,lanes:s.lanes,back:s.back,lane:s.lane,...(s.shared && {shared:true}),...(s.arrows && {arrows:s.arrows}),...(s.reserved && {reserved:s.reserved})}
    const last = lanes.at(-1)
    if (last && JSON.stringify({...last,at:0})===JSON.stringify({...entry,at:0})) continue
    lanes.push(entry)
  }
  return {id:spec.id,area:spec.area,map:map.version,start,finish,length:cm(length),path,lanes,turns,lights:used,crossings,walkers,junctions,surfaces}
}

function segmentGap(x:number,z:number,ax:number,az:number,bx:number,bz:number) {
  const dx = bx-ax, dz = bz-az, l = dx*dx+dz*dz
  const u = l ? Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)) : 0
  return Math.hypot(x-ax-u*dx,z-az-u*dz)
}

export function readMap(area:string):KamppiMap {
  const {version} = JSON.parse(readFileSync(new URL('areas/'+area+'.json',directory),'utf8'))
  return JSON.parse(readFileSync(new URL(version+'.json',directory),'utf8'))
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  for (const spec of readSpecs()) writeFileSync(new URL('drives/'+spec.id+'.json',directory),JSON.stringify(buildCityRoute(spec,readMap(spec.area)))+'\n')
