import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'

const directory = new URL('../data/osm/', import.meta.url)
const sourceFile = new URL('kallio-v1.osm.json.gz', directory)
const mapFile = new URL('kallio-v1.json', directory)
const architectureFile = new URL('kallio-buildings-v1.osm.json',directory)
const turnsFile = new URL('kallio-turns-v1.osm.json',directory)
const crossingsFile = new URL('kallio-crossings-v1.osm.json',directory)
const signsFile = new URL('kallio-crossing-signs-v1.osm.json',directory)
const sharedPathsFile = new URL('kallio-shared-paths-v1.osm.json',directory)
const busStopsFile = new URL('kallio-bus-stops-v1.osm.json',directory)
const tramTracksFile = new URL('kallio-tram-tracks-v1.osm.json',directory)
const roadClasses = new Set(['primary','secondary','tertiary','unclassified','residential','living_street'])
// Area extracts also keep motorways, trunk roads and slip roads (Länsiväylä in Länsisatama).
const areaRoadClasses = new Set([...roadClasses,'motorway','motorway_link','trunk','trunk_link','primary_link','secondary_link','tertiary_link'])

// Keep geometry, object versions and the tags used by this street map.
// The API also supplies editing-account metadata and unrelated amenities.
export function extractSource(raw) {
  const buildings = raw.elements.filter(e => e.tags?.building && e.tags.building !== 'no')
  const relations = buildings.filter(e => e.type === 'relation' && e.tags.type === 'multipolygon')
  const outlines = new Set(relations.flatMap(r => r.members.filter(m => m.type === 'way').map(m => m.ref)))
  const ways = raw.elements.filter(e => e.type === 'way' && (roadClasses.has(e.tags?.highway) ||
    (e.tags?.building && e.tags.building !== 'no') || outlines.has(e.id)))
  const nodeIds = new Set(ways.flatMap(w => w.nodes))
  const tags = ['highway','name','name:sv','building','maxspeed','oneway','lanes','junction','type']
  const features = [...ways,...relations].map(e => ({
    type:e.type, id:e.id, version:e.version, ...(e.nodes ? {nodes:e.nodes} : {members:e.members}),
    tags:Object.fromEntries(tags.filter(k => e.tags?.[k] !== undefined).map(k => [k,e.tags[k]])),
  }))
  const nodes = raw.elements.filter(e => e.type === 'node' && nodeIds.has(e.id))
    .map(({type,id,version,lat,lon}) => ({type,id,version,lat,lon}))
  return {bounds:raw.bounds, elements:[...nodes,...features]}
}

export function extractTurns(raw, roads) {
  const included = new Set(roads.map(road => road.id))
  const turns = []
  for (const relation of raw.elements.filter(e => e.type === 'relation' && e.tags?.type === 'restriction')) {
    const member = (role,type) => relation.members.find(m => m.role === role && m.type === type)?.ref
    const from = member('from','way'), to = member('to','way'), via = member('via','node')
    if (!included.has(from) || !included.has(to)) continue
    if (!via || relation.members.length !== 3 || relation.tags.restriction !== 'no_left_turn')
      throw Error('Unsupported turn restriction ' + relation.id)
    turns.push({id:relation.id, version:relation.version, restriction:relation.tags.restriction, from, via, to})
  }
  return turns
}

export function extractCrossings(raw,map) {
  const nodes = new Map(raw.elements.filter(e=>e.type==='node').map(n=>[n.id,n]))
  const paths = raw.elements.filter(e=>e.type==='way' && ['footway','cycleway','construction'].includes(e.tags?.highway))
  const records = []
  for (const n of nodes.values()) {
    if (n.tags?.highway!=='crossing' || !map.nodes[n.id]) continue
    const [x,z]=map.nodes[n.id]
    if (Math.abs(x)>map.width/2 || Math.abs(z)>map.height/2 || !map.roads.some(r=>r.nodes.includes(n.id))) continue
    const matches=paths.filter(w=>w.nodes.includes(n.id))
    if (matches.length!==1) throw Error('Ambiguous crossing path at '+n.id)
    const path=matches[0], index=path.nodes.indexOf(n.id)
    if (!index || index===path.nodes.length-1) throw Error('Incomplete crossing path at '+n.id)
    const neighbours=[path.nodes[index-1],path.nodes[index+1]].map(id=>{
      const {lon,lat}=nodes.get(id)
      return {id,lon,lat}
    })
    records.push({id:n.id,version:n.version,crossing:n.tags.crossing,markings:n.tags['crossing:markings']??null,
      path:{id:path.id,version:path.version,highway:path.tags.highway,construction:path.tags.construction??null,neighbours}})
  }
  return records
}

export function crossingGeometry(records,map) {
  return records.map(r=>{
    const [a,b]=r.path.neighbours
    const dx=(b.lon-a.lon)*Math.cos(map.origin.lat*Math.PI/180), dz=a.lat-b.lat
    const length=Math.hypot(dx,dz)
    const roads=map.roads.filter(w=>w.nodes.includes(r.id)).map(w=>w.id)
    if (!length || !roads.length) throw Error('Invalid crossing geometry at '+r.id)
    return {id:r.id,point:map.nodes[r.id],axis:[dx/length,dz/length].map(v=>Number(v.toFixed(5))),roads,
      marked:r.crossing==='marked' || ['yes','zebra'].includes(r.markings),construction:r.path.highway==='construction'}
  })
}

const metres = Math.PI * 6371008.8 / 180
const cm = value => Math.round(value*100)/100
function project(node,origin) {
  const longitudeScale = metres * Math.cos(origin.lat*Math.PI/180)
  return [cm((node.lon-origin.lon)*longitudeScale),cm((origin.lat-node.lat)*metres)]
}

export function extractSharedPaths(raw) {
  const ways=raw.elements.filter(w=>w.type==='way' && w.tags?.highway==='cycleway' &&
    w.tags.foot==='designated' && w.tags.bicycle==='designated' && w.tags.segregated==='no')
  const nodeIds=new Set(ways.flatMap(w=>w.nodes))
  const nodes=raw.elements.filter(n=>n.type==='node' && nodeIds.has(n.id))
    .map(({id,version,lon,lat})=>({id,version,lon,lat}))
  const keys=['highway','foot','bicycle','segregated','surface','name','name:sv']
  return {nodes,ways:ways.map(({id,version,nodes,tags})=>({id,version,nodes,
    tags:Object.fromEntries(keys.filter(k=>tags[k]!==undefined).map(k=>[k,tags[k]]))}))}
}

export function extractBusStops(raw) {
  const {minlat,maxlat,minlon,maxlon}=raw.bounds
  const nodes=new Map(raw.elements.filter(n=>n.type==='node').map(n=>[n.id,n]))
  const sidewalks=raw.elements.filter(w=>w.type==='way' && w.tags?.footway==='sidewalk')
  return raw.elements.filter(n=>n.type==='node' && n.tags?.highway==='bus_stop' && n.tags.bus==='yes' &&
    n.tags.public_transport==='platform' && n.lat>=minlat && n.lat<=maxlat && n.lon>=minlon && n.lon<=maxlon)
    .map(({id,version,lat,lon,tags})=>{
      const ways=sidewalks.filter(w=>w.nodes.includes(id))
      if (ways.length!==1) throw Error('Expected one mapped sidewalk at stop '+id)
      const [way]=ways
      return {id,version,lat,lon,tags:Object.fromEntries(
        ['highway','bus','public_transport','name','name:sv','ref','bench','shelter'].filter(k=>tags[k]!==undefined).map(k=>[k,tags[k]])),
        sidewalk:{id:way.id,version:way.version,surface:way.tags.surface,nodes:way.nodes.map(key=>{
          const {id,version,lat,lon}=nodes.get(key)
          return {id,version,lat,lon}
        })}}
    })
}

export function extractTramTracks(raw) {
  const nodes=new Map(raw.elements.filter(n=>n.type==='node').map(n=>[n.id,n]))
  const {minlat,maxlat,minlon,maxlon}=raw.bounds
  const overlaps=(a,b)=>Math.max(a.lon,b.lon)>=minlon && Math.min(a.lon,b.lon)<=maxlon &&
    Math.max(a.lat,b.lat)>=minlat && Math.min(a.lat,b.lat)<=maxlat
  return raw.elements.filter(w=>w.type==='way' && w.tags?.railway==='tram' &&
    w.nodes.slice(1).some((id,i)=>overlaps(nodes.get(id),nodes.get(w.nodes[i])))).map(w=>({
      id:w.id,version:w.version,gauge:w.tags.gauge,railway:w.tags.railway,nodes:w.nodes.map(id=>{
        const {lat,lon,version}=nodes.get(id)
        return {id,version,lat,lon}
      })}))
}
export function tramTrackGeometry(tracks,map) {
  return {width:map.width,height:map.height,tracks:tracks.map(t=>{
    if (t.gauge!=='1000') throw Error('Unreviewed tram track gauge on '+t.id)
    return {id:t.id,gauge:Number(t.gauge)/1000,points:t.nodes.map(n=>project(n,map.origin))}
  })}
}

export function busStopGeometry(records,map) {
  // The mapped waiting point is on a sidewalk. Its stop name is not the street name.
  // This association was checked against the pinned street and sidewalk geometry.
  const stopRoads=new Map([[12651679830,75731410]])
  const stops=records.map(n=>{
    const road=map.roads.find(r=>r.id===stopRoads.get(n.id))
    if (!road) throw Error('Unreviewed bus stop '+n.id)
    const point=project(n,map.origin),[x,z]=point
    const candidates=road.nodes.slice(1).flatMap((id,i)=>{
      const a=map.nodes[road.nodes[i]],b=map.nodes[id]
      const length=Math.hypot(b[0]-a[0],b[1]-a[1])
      if (!length) return []
      const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
      const u=(x-a[0])*dx+(z-a[1])*dz,right=(z-a[1])*dx-(x-a[0])*dz,side=Math.sign(right)
      if (u<0 || u>length || !side || (road.direction && road.direction!==side)) return []
      return [{gap:Math.abs(right),roadPoint:[cm(a[0]+u*dx),cm(a[1]+u*dz)],travel:[dx*side,dz*side]}]
    }).sort((a,b)=>a.gap-b.gap)
    const nearest=candidates[0]
    if (!nearest || nearest.gap>12) throw Error('Bus stop is not beside its assigned road: '+n.id)
    return {id:n.id,ref:n.tags.ref,name:n.tags.name,sv:n.tags['name:sv'],point,road:road.id,street:road.name,streetSv:road.sv,
      roadPoint:nearest.roadPoint,travel:nearest.travel.map(v=>Number(v.toFixed(7))),sidewalk:n.sidewalk.nodes.map(node=>project(node,map.origin))}
  })
  return {width:map.width,height:map.height,stops}
}

export function sharedPathGeometry(source,map) {
  const nodes=new Map(source.nodes.map(n=>[n.id,project(n,map.origin)]))
  const paths=source.ways.map(w=>{
    if (w.nodes.length<2 || !w.nodes.every(id=>nodes.has(id))) throw Error('Incomplete shared path '+w.id)
    return {id:w.id,points:w.nodes.map(id=>nodes.get(id))}
  })
  return {width:map.width,height:map.height,paths}
}

export function extractCrossingSigns(raw,map) {
  const {minlat,maxlat,minlon,maxlon}=raw.bounds
  const nodes=raw.elements.filter(n=>n.type==='node')
  const signs=nodes.filter(n=>n.tags?.traffic_sign?.split(/[;,]/).some(code=>code.trim()==='FI:511')
    && n.lat>=minlat && n.lat<=maxlat && n.lon>=minlon && n.lon<=maxlon)
  const location=({id,version,lat,lon})=>({id,version,lat,lon})
  const positions=signs.map(n=>project(n,map.origin))
  // Nearby crossings on paths outside the driving network also compete for a pole at a corner.
  const candidates=nodes.filter(n=>{
    if (n.tags?.highway!=='crossing') return false
    const [x,z]=project(n,map.origin)
    return positions.some(([sx,sz])=>Math.hypot(sx-x,sz-z)<=14)
  })
  return {signs:signs.map(n=>({...location(n),code:'FI:511'})),candidates:candidates.map(location)}
}

export function crossingSignGeometry(source,map,crossings) {
  const candidates=source.candidates.map(n=>({id:n.id,point:project(n,map.origin)}))
  return source.signs.map(n=>{
    const point=project(n,map.origin)
    const nearest=candidates.map(c=>({id:c.id,distance:Math.hypot(point[0]-c.point[0],point[1]-c.point[1])}))
      .sort((a,b)=>a.distance-b.distance)
    const first=nearest[0]
    const crossing=crossings.find(c=>c.id===first?.id)
    if (crossing && first.distance<=12 && (!nearest[1] || nearest[1].distance-first.distance>=2)) {
      const [dx,dz]=crossing.axis
      const x=point[0]-crossing.point[0], z=point[1]-crossing.point[1]
      const side=x*dx+z*dz
      if (Math.abs(side)>=3 && Math.abs(x*dz-z*dx)<=4.5) {
        // The original nodes have no facing tag. Model the face seen by right-hand traffic.
        const yaw=Math.atan2(-dz*Math.sign(side),dx*Math.sign(side))
        return {id:n.id,point,crossing:crossing.id,yaw:Number(yaw.toFixed(5))}
      }
    }
    return {id:n.id,point,crossing:null,yaw:null}
  })
}

function joinRings(ways) {
  const remaining = ways.map(w => [...w.nodes])
  const rings = []
  while (remaining.length) {
    const ring = remaining.pop()
    while (ring.at(-1) !== ring[0]) {
      const end = ring.at(-1)
      const i = remaining.findIndex(w => w[0] === end || w.at(-1) === end)
      if (i < 0) throw Error('Open building outline at OSM node ' + end)
      const [next] = remaining.splice(i,1)
      if (next[0] !== end) next.reverse()
      ring.push(...next.slice(1))
    }
    if (new Set(ring).size < 3) throw Error('Degenerate building outline')
    rings.push(ring)
  }
  return rings
}

export function importMap(source) {
  const {minlat,minlon,maxlat,maxlon} = source.bounds
  if (!(minlat < maxlat && minlon < maxlon)) throw Error('Invalid map bounds')
  const origin = {lat:(minlat + maxlat)/2, lon:(minlon + maxlon)/2}
  const longitudeScale = metres * Math.cos(origin.lat*Math.PI/180)
  const nodes = Object.fromEntries(source.elements.filter(e => e.type === 'node').map(n => {
    if (!Number.isFinite(n.lon) || !Number.isFinite(n.lat)) throw Error('Invalid OSM node ' + n.id)
    return [n.id,project(n,origin)]
  }))
  const ways = new Map(source.elements.filter(e => e.type === 'way').map(w => [w.id,w]))
  for (const w of ways.values()) {
    if (w.nodes.length < 2 || w.nodes.some(id => !nodes[id])) throw Error('Incomplete OSM way ' + w.id)
  }
  const roads = []
  for (const {id,nodes,tags} of ways.values()) {
    if (!roadClasses.has(tags.highway)) continue
    // Roundabouts and motorways are one-way unless tagged otherwise.
  const one = tags.oneway ?? (tags.junction === 'roundabout' || ['motorway','motorway_link'].includes(tags.highway) ? 'yes' : 'no')
    if (!['yes','true','1','-1','no','false','0'].includes(one)) throw Error('Unsupported oneway on ' + id)
    roads.push({id,nodes,name:tags.name ?? null,sv:tags['name:sv'] ?? null,
      direction:one === '-1' ? -1 : ['yes','true','1'].includes(one) ? 1 : 0,
      limit:tags.maxspeed ?? null,lanes:tags.lanes ?? null})
  }
  const buildings = [], members = new Set()
  for (const r of source.elements.filter(e => e.type === 'relation')) {
    const rings = role => joinRings(r.members.filter(m => m.type === 'way' && (m.role || 'outer') === role).map(m => {
      const w = ways.get(m.ref)
      if (!w) throw Error('Missing member ' + m.ref + ' of OSM relation ' + r.id)
      members.add(w.id)
      return w
    }))
    const outer = rings('outer')
    if (!outer.length) throw Error('Missing outer ring in OSM relation ' + r.id)
    buildings.push({id:'r'+r.id,outer,inner:rings('inner')})
  }
  for (const w of ways.values()) {
    if (w.tags.building && w.tags.building !== 'no' && !members.has(w.id))
      buildings.push({id:'w'+w.id,outer:joinRings([w]),inner:[]})
  }
  return {version:'kallio-v1',origin,width:cm((maxlon-minlon)*longitudeScale),height:cm((maxlat-minlat)*metres),
    nodes,roads,buildings}
}

// A replay pins the route as well as the map. Only ship the surrounding block with this exercise.
function buildingSource(raw) {
  const nodes = new Map(raw.elements.filter(e=>e.type==='node').map(n=>[n.id,n]))
  const buildings = raw.elements.filter(e=>e.type==='way' && e.tags?.building && (e.tags.height || e.tags['building:levels']))
    .map(w=>({id:'w'+w.id,version:w.version,height:w.tags.height,levels:w.tags['building:levels']}))
  const parts = [438660865,485546769,485546770,485546771].map(id=>{
    const w=raw.elements.find(e=>e.type==='way' && e.id===id)
    if (!w?.tags?.height || w.nodes[0]!==w.nodes.at(-1)) throw Error('Incomplete church building part '+id)
    return {id,version:w.version,height:w.tags.height,minHeight:w.tags.min_height,roof:w.tags['roof:shape'],
      roofHeight:w.tags['roof:height'],nodes:w.nodes.map(id=>{const n=nodes.get(id);return [id,n.lon,n.lat]})}
  })
  return {buildings,parts}
}

export function churchApproach(map,architecture) {
  const wayIds = [139217739,74314737,37101068,37101066,37101067]
  const route = []
  for (const id of wayIds) {
    const way = map.roads.find(r=>r.id===id)
    if (!way || way.name!=='Itäinen Papinkatu' || way.limit!=='30' || way.direction < 0 ||
      (route.length && route.at(-1)!==way.nodes[0])) throw Error('Kallio approach has changed at way '+id)
    route.push(...way.nodes.slice(route.length ? 1 : 0))
  }
  const points = ids => ids.map(id=>map.nodes[id])
  const centerline = points(route)
  const near = coords => [0,1].every(axis =>
    Math.min(...coords.map(p=>p[axis])) <= Math.max(...centerline.map(p=>p[axis]))+45 &&
    Math.max(...coords.map(p=>p[axis])) >= Math.min(...centerline.map(p=>p[axis]))-45)
  const streets = map.roads.filter(r=>!wayIds.includes(r.id) && near(points(r.nodes))).map(r=>points(r.nodes))
  const buildings = map.buildings.filter(b=>near(points(b.outer.flat()))).map(b=>driveBuilding(b,map,architecture))
  const metres = Math.PI*6371008.8/180
  const parts = architecture.parts.map(p=>({id:p.id,height:Number(p.height),base:Number(p.minHeight ?? 0),
    roof:p.roof ?? null,roofHeight:Number(p.roofHeight ?? 0),ring:p.nodes.map(([,lon,lat])=>[
      Math.round((lon-map.origin.lon)*metres*Math.cos(map.origin.lat*Math.PI/180)*100)/100,
      Math.round((map.origin.lat-lat)*metres*100)/100,
    ])}))
  return {map:map.version,wayIds,limit:30,centerline,streets,buildings,parts}
}

function driveBuilding(b,map,architecture) {
  const record = architecture.buildings.find(r=>r.id===b.id)
  // Missing heights and storey-to-metre conversions are visual estimates.
  const height = Number(record?.height) || Number(record?.levels)*3 || (b.id==='w20013689' ? 18 : 12)
  const points = ids => ids.map(id=>map.nodes[id])
  return {id:b.id,height,outer:b.outer.map(points),inner:b.inner.map(points)}
}

export function drivingNetwork(map,architecture,church) {
  const ids = new Set(map.roads.flatMap(r=>r.nodes))
  const buildings = map.buildings.filter(b=>!church.buildings.some(c=>c.id===b.id))
  return {width:map.width,height:map.height,roads:map.roads,nodes:Object.fromEntries([...ids].map(id=>[id,map.nodes[id]])),
    buildings:buildings.map(b=>driveBuilding(b,map,architecture))}
}

// ---------------------------------------------------------------------------
// Area extracts (one settings file each in data/osm/areas/). Kallio above keeps its own pinned pipeline.
// An area extract keeps the tags a lane-level network needs (B-67): lane counts per
// direction, turn lanes, bus and tram lanes, signals, crossings, stops, tram track
// and turn restrictions. The importer also writes a validation report.

const areaRoadTags = ['highway','name','name:sv','maxspeed','oneway','junction','lanes','lanes:forward','lanes:backward',
  'turn:lanes','turn:lanes:forward','turn:lanes:backward','tram:lanes','tram:lanes:forward','tram:lanes:backward',
  'lanes:bus','lanes:bus:forward','lanes:bus:backward','lanes:psv','lanes:psv:forward','lanes:psv:backward',
  'access','vehicle','motor_vehicle','psv','bus','tram','embedded_rails','cycleway','cycleway:left','cycleway:right',
  'cycleway:both','bridge','layer','oneway:psv','oneway:bus']
const areaNodeTags = ['highway','crossing','crossing:markings','traffic_signals','traffic_signals:direction','direction',
  'railway','public_transport','bus','tram','light_rail','name','name:sv']
const areaBuildingTags = ['building','height','building:levels','name','type']
const controlKinds = {traffic_signals:'signals',crossing:'crossing',give_way:'give_way',stop:'stop'}
const pick = (tags,keys) => Object.fromEntries(keys.filter(k => tags?.[k] !== undefined).map(k => [k,tags[k]]))
const isBuilding = e => e.tags?.building && e.tags.building !== 'no'
// Line 15 (Raide-Jokeri) and the Kruunusillat tram are light_rail in OSM, on the same metre gauge as the
// trams. Depot yards and tunnels are left out.
const isTram = e => e.type === 'way' && (e.tags?.railway === 'tram' ||
  (e.tags?.railway === 'light_rail' && e.tags.service !== 'yard' && e.tags.tunnel !== 'yes'))
const isTramStop = n => n.tags?.railway === 'tram_stop' || n.tags?.tram === 'yes' ||
  (['station','halt'].includes(n.tags?.railway) && n.tags.light_rail === 'yes')
const isStop = n => n.tags?.railway === 'tram_stop' || (n.tags?.light_rail === 'yes' && isTramStop(n)) || n.tags?.highway === 'bus_stop' ||
  (n.tags?.public_transport === 'platform' && (n.tags.bus === 'yes' || n.tags.tram === 'yes'))
const inside = (n,b) => n.lat >= b.minlat && n.lat <= b.maxlat && n.lon >= b.minlon && n.lon <= b.maxlon

export function extractAreaSource(raw,bounds=raw.bounds) {
  const roads = raw.elements.filter(e => e.type === 'way' && areaRoadClasses.has(e.tags?.highway))
  const roadIds = new Set(roads.map(w => w.id))
  const relations = raw.elements.filter(e => e.type === 'relation' && isBuilding(e) && e.tags.type === 'multipolygon')
  const outlines = new Set(relations.flatMap(r => r.members.filter(m => m.type === 'way').map(m => m.ref)))
  const restrictions = raw.elements.filter(e => e.type === 'relation' && e.tags?.type === 'restriction' &&
    e.members.some(m => m.role === 'from' && roadIds.has(m.ref)) && e.members.some(m => m.role === 'to' && roadIds.has(m.ref)))
  const ways = raw.elements.filter(e => e.type === 'way' && (roadIds.has(e.id) || isTram(e) || isBuilding(e) || outlines.has(e.id)))
  const wayNodes = new Set(ways.flatMap(w => w.nodes))
  const nodes = raw.elements.filter(e => e.type === 'node' && (wayNodes.has(e.id) || (inside(e,bounds) && isStop(e))))
  return {bounds,elements:[
    ...nodes.map(({id,version,lat,lon,tags}) => {
      const kept = pick(tags,areaNodeTags)
      return {type:'node',id,version,lat,lon,...(Object.keys(kept).length ? {tags:kept} : {})}
    }),
    ...ways.map(({id,version,nodes,tags}) => ({type:'way',id,version,nodes,
      tags:pick(tags,roadIds.has(id) ? areaRoadTags : isTram({type:'way',tags}) ? ['railway','name','embedded'] : areaBuildingTags)})),
    ...[...relations,...restrictions].map(({id,version,members,tags}) => ({type:'relation',id,version,
      members:members.map(({type,ref,role}) => ({type,ref,role})),
      tags:pick(tags,tags.type === 'restriction' ? ['type','restriction','except'] : areaBuildingTags)})),
  ]}
}

const count = value => value === undefined ? null : /^\d+$/.test(value) ? Number(value) : NaN
const split = value => value === undefined ? null : value.split('|')

// Per-direction lanes. "forward" follows the OSM way's node order.
export function laneProfile(tags) {
  // Roundabouts and motorways are one-way unless tagged otherwise.
  const one = tags.oneway ?? (tags.junction === 'roundabout' || ['motorway','motorway_link'].includes(tags.highway) ? 'yes' : 'no')
  if (!['yes','true','1','-1','no','false','0','reversible'].includes(one)) throw Error('Unsupported oneway '+one)
  const direction = one === '-1' ? -1 : ['yes','true','1'].includes(one) ? 1 : one === 'reversible' ? null : 0
  const issues = []
  const total = count(tags.lanes)
  if (Number.isNaN(total)) issues.push('lanes='+tags.lanes)
  let forward = count(tags['lanes:forward']), backward = count(tags['lanes:backward'])
  const estimated = !tags.lanes && forward === null && backward === null
  let shared = false
  if (direction === 1 || direction === -1) {
    const lanes = (direction === 1 ? forward : backward) ?? (Number.isNaN(total) ? null : total) ?? 1
    ;[forward,backward] = direction === 1 ? [lanes,0] : [0,lanes]
  } else if (direction === 0) {
    if (forward === null && backward === null) {
      const n = Number.isNaN(total) || total === null ? 2 : total
      // lanes=1 on a two-way street is a single shared lane: both directions use it.
      if (n === 1) { forward = 1; backward = 1; shared = true }
      else {
        if (n % 2) issues.push('odd lanes='+n+' without lanes:forward/backward')
        forward = Math.ceil(n/2); backward = Math.floor(n/2)
      }
    }
    else if (forward === null) forward = total !== null && !Number.isNaN(total) ? total-backward : 1
    else if (backward === null) backward = total !== null && !Number.isNaN(total) ? total-forward : 1
    if (!shared && total !== null && !Number.isNaN(total) && forward+backward !== total)
      issues.push('lanes='+total+' but forward '+forward+' + backward '+backward)
  } else { forward = 0; backward = 0 }
  const oneTag = (base,side) => direction === 1 && side === 'forward' || direction === -1 && side === 'backward'
    ? tags[base+':'+side] ?? tags[base] : tags[base+':'+side]
  const side = name => {
    const lanes = name === 'forward' ? forward : backward
    if (!lanes) return null
    const turn = split(oneTag('turn:lanes',name)), tram = split(oneTag('tram:lanes',name))
    for (const [key,list] of [['turn:lanes',turn],['tram:lanes',tram]])
      if (list && list.length !== lanes) issues.push(key+' '+name+' has '+list.length+' entries for '+lanes+' lanes')
    const bus = count(oneTag('lanes:bus',name) ?? oneTag('lanes:psv',name)) ?? 0
    if (Number.isNaN(bus) || bus > lanes) issues.push('bus lanes '+name+' exceed '+lanes+' lanes')
    return {lanes,turn:turn?.map(t => t || 'none') ?? null,tram:tram?.map(t => ['designated','yes','1'].includes(t)) ?? null,
      bus:Number.isNaN(bus) ? 0 : bus}
  }
  return {direction,estimated,shared,forward:side('forward'),backward:side('backward'),issues}
}

function closedRings(ways,report,id) {
  try { return joinRings(ways) }
  catch (error) { report.skippedBuildings.push({id,reason:error.message}); return null }
}

// Overrides fix OSM tags that are wrong or missing for the game, way by way, each with a reason.
// A null value removes a tag. The report lists every way an override touched.
export function applyOverrides(ways,overrides) {
  const applied = []
  for (const [id,{tags}] of Object.entries(overrides?.ways ?? {})) {
    const way = ways.get(Number(id))
    if (!way) throw Error('Override for a way outside the extract: '+id)
    way.tags = Object.fromEntries(Object.entries({...way.tags,...tags}).filter(([,v]) => v !== null))
    applied.push(Number(id))
  }
  return applied
}

// The same for turn restrictions. OSM tags some with a time or a vehicle class (restriction:conditional,
// restriction:bus), which the network has no form for; an override states what holds for a car.
export function applyTurnOverrides(relations,overrides) {
  const applied = []
  for (const [id,{tags}] of Object.entries(overrides?.relations ?? {})) {
    const relation = relations.find(r => r.id === Number(id))
    if (!relation) throw Error('Override for a restriction outside the extract: '+id)
    relation.tags = Object.fromEntries(Object.entries({...relation.tags,...tags}).filter(([,v]) => v !== null))
    applied.push(Number(id))
  }
  return applied
}

// A street segment without maxspeed takes the limit of a connected segment of the same street,
// when every such neighbour agrees. Unnamed roads and conflicting neighbours stay unknown.
export function inheritLimits(roads) {
  const inherited = []
  let changed = true
  while (changed) {
    changed = false
    for (const road of roads) {
      if (road.limit || !road.name) continue
      const ends = new Set([road.nodes[0],road.nodes.at(-1)])
      const limits = new Set(roads.filter(r => r !== road && r.name === road.name && r.limit &&
        (ends.has(r.nodes[0]) || ends.has(r.nodes.at(-1)))).map(r => r.limit))
      if (limits.size !== 1) continue
      road.limit = [...limits][0]
      road.limitInherited = true
      inherited.push(road.id)
      changed = true
    }
  }
  return inherited
}

// With `houseLevels` (m²), an untagged building of an unspecific type below that footprint has two storeys.
// Suburbs hold thousands of `building=yes` houses, which would otherwise stand six storeys high.
const unspecificTypes = new Set(['yes','residential','duplex'])

// Suburban areas are mostly sheds, garages and small houses; with `levelsByType` an untagged
// building gets a storey count from its building type instead of the city-centre six storeys.
export const levelsByType = {shed:1,garage:1,garages:1,carport:1,roof:1,canopy:1,hut:1,kiosk:1,toilets:1,
  greenhouse:1,service:1,storage_tank:1,transformer_tower:1,shelter:1,bunker:1,
  house:2,detached:2,semidetached_house:2,terrace:2,bungalow:1,cabin:1,farm_auxiliary:1,barn:1,kindergarten:2}

export function importArea(source,version,overrides,options = {}) {
  const {minlat,minlon,maxlat,maxlon} = source.bounds
  if (!(minlat < maxlat && minlon < maxlon)) throw Error('Invalid map bounds')
  const origin = {lat:(minlat + maxlat)/2, lon:(minlon + maxlon)/2}
  const longitudeScale = metres * Math.cos(origin.lat*Math.PI/180)
  const width = cm((maxlon-minlon)*longitudeScale), height = cm((maxlat-minlat)*metres)
  const osmNodes = new Map(source.elements.filter(e => e.type === 'node').map(n => [n.id,n]))
  const ways = new Map(source.elements.filter(e => e.type === 'way').map(w => [w.id,w]))
  const report = {version,overridden:[],inheritedLimit:[],laneIssues:[],estimatedLanes:[],missingLimit:[],deadEnds:[],skippedBuildings:[],unsupportedTurns:[]}
  if (options.levelsByType) report.levelsByType = 0
  if (options.smallLevels) report.smallLevels = 0
  if (options.houseLevels) report.houseLevels = 0
  report.overridden = applyOverrides(ways,overrides)
  const used = new Set()
  const point = id => { used.add(id); return project(osmNodes.get(id),origin) }
  for (const w of ways.values()) if (w.nodes.some(id => !osmNodes.has(id))) throw Error('Incomplete OSM way '+w.id)

  const roads = []
  for (const w of ways.values()) {
    if (!areaRoadClasses.has(w.tags.highway)) continue
    const t = w.tags, lanes = laneProfile(t)
    for (const issue of lanes.issues) report.laneIssues.push({way:w.id,issue})
    if (lanes.estimated) report.estimatedLanes.push(w.id)
    w.nodes.forEach(point)
    const access = t.motor_vehicle ?? t.vehicle ?? t.access
    const noCars = ['no','private'].includes(access)
    roads.push({id:w.id,nodes:w.nodes,name:t.name ?? null,sv:t['name:sv'] ?? null,highway:t.highway,
      direction:lanes.direction,limit:t.maxspeed ?? null,forward:lanes.forward,backward:lanes.backward,
      ...(lanes.estimated ? {estimatedLanes:true} : {}),...(lanes.shared ? {sharedLane:true} : {}),
      ...(noCars ? {cars:false,transit:['yes','designated'].includes(t.psv ?? t.bus)} : {}),
      ...(['destination','delivery'].includes(access) ? {access} : {}),
      ...(t.junction==='roundabout' ? {roundabout:true} : {}),
      ...(t.embedded_rails ? {rails:t.embedded_rails} : {}),
      ...(t.bridge && t.bridge !== 'no' ? {bridge:true} : {}), ...(t.layer ? {layer:Number(t.layer)} : {})})
  }
  report.inheritedLimit = inheritLimits(roads)
  report.missingLimit = roads.filter(r => !r.limit).map(r => r.id)
  const roadNodes = new Map()
  for (const r of roads) for (const id of r.nodes) roadNodes.set(id,(roadNodes.get(id) ?? 0)+1)
  // An end that no other road shares, well inside the extract, is a dead end or a gap in the data.
  for (const r of roads) for (const id of [r.nodes[0],r.nodes.at(-1)]) {
    const n = osmNodes.get(id), [x,z] = project(n,origin)
    if (roadNodes.get(id) === 1 && Math.abs(x) < width/2-10 && Math.abs(z) < height/2-10 &&
      n.tags?.highway !== 'turning_circle') report.deadEnds.push({way:r.id,node:id})
  }

  const tram = [...ways.values()].filter(isTram).map(w => {
    w.nodes.forEach(point)
    return {id:w.id,nodes:w.nodes,...(w.tags.embedded ? {embedded:w.tags.embedded} : {})}
  })
  const controls = [...osmNodes.values()].filter(n => controlKinds[n.tags?.highway] && roadNodes.has(n.id)).map(n => ({
    id:n.id,kind:controlKinds[n.tags.highway],
    ...(n.tags.crossing ? {crossing:n.tags.crossing} : {}),
    ...(n.tags['crossing:markings'] ? {markings:n.tags['crossing:markings']} : {}),
    ...(n.tags['traffic_signals:direction'] ?? n.tags.direction ? {facing:n.tags['traffic_signals:direction'] ?? n.tags.direction} : {}),
  }))
  controls.forEach(c => point(c.id))
  const stops = [...osmNodes.values()].filter(isStop).map(n => ({id:n.id,
    kind:isTramStop(n) ? 'tram' : 'bus',
    name:n.tags.name ?? null,sv:n.tags['name:sv'] ?? null,point:project(n,origin)}))

  const roadIds = new Set(roads.map(r => r.id))
  const turns = []
  const restrictions = source.elements.filter(e => e.type === 'relation' && e.tags.type === 'restriction')
  const correctedTurns = applyTurnOverrides(restrictions,overrides)
  if (correctedTurns.length) report.overriddenTurns = correctedTurns
  for (const r of restrictions) {
    const from = r.members.filter(m => m.role === 'from'), to = r.members.filter(m => m.role === 'to')
    const via = r.members.filter(m => m.role === 'via')
    const ok = from.length === 1 && to.length === 1 && via.length > 0 && roadIds.has(from[0].ref) && roadIds.has(to[0].ref) &&
      (via.length === 1 && via[0].type === 'node' ? roadNodes.has(via[0].ref) : via.every(m => m.type === 'way' && roadIds.has(m.ref)))
    if (!ok || !/^(no|only)_/.test(r.tags.restriction ?? '')) { report.unsupportedTurns.push(r.id); continue }
    turns.push({id:r.id,restriction:r.tags.restriction,from:from[0].ref,
      via:via[0].type === 'node' ? {node:via[0].ref} : {ways:via.map(m => m.ref)},to:to[0].ref,
      ...(r.tags.except ? {except:r.tags.except} : {})})
  }

  const buildings = [], members = new Set()
  const footprint = (id,tags,outer,inner) => {
    let levels = Number(tags['building:levels'])
    const h = parseFloat(tags.height)
    if (options.levelsByType && !Number.isFinite(levels) && !Number.isFinite(h) && levelsByType[tags.building]) {
      levels = levelsByType[tags.building]
      report.levelsByType++
    }
    const ring = ids => ids.map(point)
    // With `smallLevels` (m²), an untagged kiosk, toilet or pavilion below that footprint is one storey.
    const unknown = !Number.isFinite(levels) && !Number.isFinite(h)
    const size = unknown ? outer.reduce((sum,ids) => sum + Math.abs(ringArea(ring(ids))),0) : 0
    if (options.smallLevels && unknown && size < options.smallLevels) {
      levels = 1
      report.smallLevels++
    } else if (options.houseLevels && unknown && size < options.houseLevels && unspecificTypes.has(tags.building)) {
      levels = 2
      report.houseLevels++
    }
    buildings.push({id,outer:outer.map(ring),inner:inner.map(ring),
      ...(Number.isFinite(h) ? {height:h} : {}),...(Number.isFinite(levels) ? {levels} : {})})
  }
  for (const r of source.elements.filter(e => e.type === 'relation' && e.tags.type === 'multipolygon')) {
    const parts = r.members.filter(m => m.type === 'way')
    if (parts.some(m => !ways.has(m.ref))) { report.skippedBuildings.push({id:'r'+r.id,reason:'members outside the extract'}); continue }
    parts.forEach(m => members.add(m.ref))
    const rings = role => closedRings(parts.filter(m => (m.role || 'outer') === role).map(m => ways.get(m.ref)),report,'r'+r.id)
    const outer = rings('outer'), inner = outer && rings('inner')
    if (outer?.length && inner) footprint('r'+r.id,r.tags,outer,inner)
  }
  for (const w of ways.values()) {
    if (!isBuilding(w) || members.has(w.id)) continue
    const outer = closedRings([w],report,'w'+w.id)
    if (outer) footprint('w'+w.id,w.tags,outer,[])
  }
  const nodes = Object.fromEntries([...used].sort((a,b) => a-b).map(id => [id,project(osmNodes.get(id),origin)]))
  return {map:{version,origin,width,height,nodes,roads,tram,controls,stops,turns,buildings},report}
}

// ---------------------------------------------------------------------------
// Landscape (backlog B-68): trees, green areas, water and shoreline. A separate extract keeps
// the area's network version unchanged, so replays and drives on it stay the same. It uses
// the same bounds, so its coordinates share the network's origin.

const landscapeTags = ['natural','leisure','landuse','water','leaf_type','height','denotation','name','type','location','layer']
const greenKinds = {
  leisure:{park:'park',garden:'garden',playground:'playground'},
  landuse:{grass:'grass',flowerbed:'flowerbed',meadow:'grass',village_green:'grass',forest:'wood'},
  natural:{scrub:'scrub',wood:'wood',grassland:'grass',heath:'scrub'},
}
// A grass roof or an underground pond is not seen from the street.
const onGround = tags => !['roof','underground','indoor'].includes(tags?.location) && !(Number(tags?.layer) < 0 || Number(tags?.layer) > 0)
export function landscapeKind(tags) {
  if (!tags || !onGround(tags)) return null
  if (tags.natural === 'water') return 'water'
  // A park is drawn under the grass, flowerbeds and playgrounds inside it.
  for (const key of ['landuse','natural','leisure']) if (greenKinds[key][tags[key]]) return greenKinds[key][tags[key]]
  return null
}
const isTree = n => n.type === 'node' && n.tags?.natural === 'tree'
const isLine = w => w.type === 'way' && ['coastline','tree_row'].includes(w.tags?.natural)

export function extractLandscapeSource(raw,bounds=raw.bounds) {
  const relations = raw.elements.filter(e => e.type === 'relation' && e.tags?.type === 'multipolygon' && landscapeKind(e.tags))
  const members = new Set(relations.flatMap(r => r.members.filter(m => m.type === 'way').map(m => m.ref)))
  const ways = raw.elements.filter(e => e.type === 'way' && (landscapeKind(e.tags) || isLine(e) || members.has(e.id)))
  const wayNodes = new Set(ways.flatMap(w => w.nodes))
  const nodes = raw.elements.filter(e => e.type === 'node' && (wayNodes.has(e.id) || (isTree(e) && inside(e,bounds))))
  const kept = tags => { const t = pick(tags,landscapeTags); return Object.keys(t).length ? {tags:t} : {} }
  return {bounds,elements:[
    ...nodes.map(({id,version,lat,lon,tags}) => ({type:'node',id,version,lat,lon,...(isTree({type:'node',tags}) ? kept(tags) : {})})),
    ...ways.map(({id,version,nodes,tags}) => ({type:'way',id,version,nodes,...kept(tags)})),
    ...relations.map(({id,version,members,tags}) => ({type:'relation',id,version,
      members:members.map(({type,ref,role}) => ({type,ref,role})),...kept(tags)})),
  ]}
}

// Sea (backlog B-82): OSM maps the shore as natural=coastline lines with the land on their left,
// not as water areas. The importer joins the lines, clips them to the extract box and closes the
// sea along the box edge. The sea is cut into the 250 m view tiles of src/content/city-tiles.ts,
// so each tile draws its own piece of it; the quay edge follows the clipped shoreline.
export const seaTile = 250

/** Joins coastline ways end to start into chains of node ids; closed chains are islands. */
export function coastChains(ways) {
  const byStart = new Map(ways.map(w => [w.nodes[0],w]))
  const ends = new Set(ways.map(w => w.nodes.at(-1)))
  const used = new Set(), chains = []
  const follow = first => {
    const nodes = [...first.nodes], ids = [first.id]
    used.add(first.id)
    for (let next = byStart.get(nodes.at(-1)); next && !used.has(next.id) && nodes[0] !== nodes.at(-1); next = byStart.get(nodes.at(-1))) {
      used.add(next.id); ids.push(next.id); nodes.push(...next.nodes.slice(1))
    }
    chains.push({ids,nodes,closed:nodes[0] === nodes.at(-1)})
  }
  // Chains that begin outside the extract first, then the remaining rings.
  for (const w of ways) if (!ends.has(w.nodes[0]) || w.nodes[0] === w.nodes.at(-1)) if (!used.has(w.id)) follow(w)
  for (const w of ways) if (!used.has(w.id)) follow(w)
  return chains
}

/** The parts of a polyline inside the box, each with the points where it crosses the edge. */
export function clipLine(points,box) {
  const runs = []
  let run = null
  for (let i = 1; i < points.length; i++) {
    const [ax,az] = points[i-1], [bx,bz] = points[i], dx = bx-ax, dz = bz-az
    let t0 = 0, t1 = 1, ok = true
    for (const [p,q] of [[-dx,ax-box.minx],[dx,box.maxx-ax],[-dz,az-box.minz],[dz,box.maxz-az]]) {
      if (p === 0) { if (q < 0) ok = false; continue }
      const t = q/p
      if (p < 0) t0 = Math.max(t0,t); else t1 = Math.min(t1,t)
    }
    if (!ok || t0 > t1) { run = null; continue }
    const at = t => [cm(ax+dx*t),cm(az+dz*t)]
    if (!run || t0 > 0) runs.push(run = [at(t0)])
    run.push(at(t1))
    if (t1 < 1) run = null
  }
  return runs.filter(r => r.length > 1)
}

// Position along the box edge, clockwise as seen on a map (north up): along the north edge to the
// east, down the east edge, west along the south edge and up the west edge. Z grows to the south.
function edgeParam([x,z],box) {
  const w = box.maxx-box.minx, h = box.maxz-box.minz, e = 0.05
  if (Math.abs(z-box.minz) < e) return x-box.minx
  if (Math.abs(x-box.maxx) < e) return w+(z-box.minz)
  if (Math.abs(z-box.maxz) < e) return w+h+(box.maxx-x)
  return 2*w+h+(box.maxz-z)
}
// A run that ends inside the box (a gap in the data) is carried straight to the nearest edge.
function toEdge([x,z],box) {
  const d = [[x-box.minx,[box.minx,z]],[box.maxx-x,[box.maxx,z]],[z-box.minz,[x,box.minz]],[box.maxz-z,[x,box.maxz]]]
  return d.sort((a,b) => a[0]-b[0])[0][1]
}
const onEdge = ([x,z],box) => [x-box.minx,box.maxx-x,z-box.minz,box.maxz-z].some(d => Math.abs(d) < 0.05)

/**
 * Sea rings from coastline runs: travel along each run (land on the left, sea on the right), then
 * clockwise along the box edge to the next run that starts there, until back at the first run.
 */
export function seaRings(runs,box,report) {
  const open = runs.map(r => {
    const points = [...r]
    if (!onEdge(points[0],box)) { report?.push('coast starts inside the box'); points.unshift(toEdge(points[0],box)) }
    if (!onEdge(points.at(-1),box)) { report?.push('coast ends inside the box'); points.push(toEdge(points.at(-1),box)) }
    return {points,start:edgeParam(points[0],box),end:edgeParam(points.at(-1),box)}
  })
  const w = box.maxx-box.minx, h = box.maxz-box.minz, perimeter = 2*(w+h)
  const corners = [[w,[box.maxx,box.minz]],[w+h,[box.maxx,box.maxz]],[2*w+h,[box.minx,box.maxz]],[perimeter,[box.minx,box.minz]]]
  const ahead = (from,to) => ((to-from) % perimeter + perimeter) % perimeter
  const rings = [], used = new Set()
  for (const first of open) {
    if (used.has(first)) continue
    const ring = []
    for (let run = first; ;) {
      used.add(run)
      ring.push(...run.points)
      const next = open.filter(r => r === first || !used.has(r))
        .sort((a,b) => ahead(run.end,a.start)-ahead(run.end,b.start))[0]
      const gap = ahead(run.end,next.start)
      // The box corners passed on the way, in order.
      ring.push(...corners.map(([at,c]) => [ahead(run.end,at % perimeter),c]).filter(([d]) => d > 0 && d < gap)
        .sort((a,b) => a[0]-b[0]).map(([,c]) => c))
      if (next === first) break
      run = next
    }
    ring.push(ring[0])
    rings.push(ring)
  }
  return rings
}

/** Sutherland–Hodgman clip of a closed ring to an axis-aligned cell. */
function clipRing(ring,[minx,minz,maxx,maxz]) {
  let out = ring.slice(0,-1)
  for (const [inside,cross] of [
    [p => p[0] >= minx, (a,b) => [minx,a[1]+(b[1]-a[1])*(minx-a[0])/(b[0]-a[0])]],
    [p => p[0] <= maxx, (a,b) => [maxx,a[1]+(b[1]-a[1])*(maxx-a[0])/(b[0]-a[0])]],
    [p => p[1] >= minz, (a,b) => [a[0]+(b[0]-a[0])*(minz-a[1])/(b[1]-a[1]),minz]],
    [p => p[1] <= maxz, (a,b) => [a[0]+(b[0]-a[0])*(maxz-a[1])/(b[1]-a[1]),maxz]],
  ]) {
    const input = out
    out = []
    input.forEach((p,i) => {
      const prev = input.at(i-1)
      if (inside(p)) { if (!inside(prev)) out.push(cross(prev,p)); out.push(p) }
      else if (inside(prev)) out.push(cross(prev,p))
    })
    if (!out.length) return null
  }
  const ring2 = out.map(([x,z]) => [cm(x),cm(z)])
  return ring2.length > 2 ? [...ring2,ring2[0]] : null
}
function insideRing([x,z],ring) {
  let inside = false
  for (let i = 0, j = ring.length-1; i < ring.length; j = i++) {
    const [xi,zi] = ring[i], [xj,zj] = ring[j]
    if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi)+xi) inside = !inside
  }
  return inside
}
const mid = (a,b) => [cm((a[0]+b[0])/2),cm((a[1]+b[1])/2)]
const ringArea = ring => { let s = 0; for (let i = 1; i < ring.length; i++) s += ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1]; return s/2 }

/** Cuts sea rings (with island holes) into tile cells; each piece starts at a point of its own cell. */
export function seaPieces(rings,islands,size = seaTile) {
  const pieces = []
  rings.forEach((ring,n) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    for (let c = Math.floor(Math.min(...xs)/size); c*size < Math.max(...xs); c++)
      for (let r = Math.floor(Math.min(...zs)/size); r*size < Math.max(...zs); r++) {
        const cell = [c*size,r*size,(c+1)*size,(r+1)*size]
        const outer = clipRing(ring,cell)
        if (!outer || Math.abs(ringArea(outer)) < 1) continue
        // Start the ring at a point the view assigns to this cell: not on its east or south edge.
        const body = outer.slice(0,-1)
        const own = p => Math.floor(p[0]/size) === c && Math.floor(p[1]/size) === r
        let k = body.findIndex(own)
        if (k < 0) {
          // Only edge points: start at the middle of a side that crosses the cell instead.
          const i = body.findIndex((p,j) => own(mid(p,body[(j+1) % body.length])))
          if (i < 0) continue
          body.splice(i+1,0,mid(body[i],body[(i+1) % body.length]))
          k = i+1
        }
        const start = [...body.slice(k),...body.slice(0,k)]
        const inner = islands.filter(i => insideRing(i[0],ring)).map(i => clipRing(i,cell)).filter(i => i && Math.abs(ringArea(i)) >= 1)
        pieces.push({id:'sea'+n+':'+c+','+r,kind:'water',outer:[[...start,start[0]]],inner})
      }
  })
  return pieces
}

const treeSpacing = 8
export function importLandscape(source,version) {
  const {minlat,minlon,maxlat,maxlon} = source.bounds
  if (!(minlat < maxlat && minlon < maxlon)) throw Error('Invalid map bounds')
  const origin = {lat:(minlat + maxlat)/2, lon:(minlon + maxlon)/2}
  const nodes = new Map(source.elements.filter(e => e.type === 'node').map(n => [n.id,n]))
  const ways = new Map(source.elements.filter(e => e.type === 'way').map(w => [w.id,w]))
  const at = id => project(nodes.get(id),origin)
  const report = {version,trees:0,treeRows:0,green:{},water:0,coast:0,skipped:[]}
  const tree = (point,tags) => {
    const height = parseFloat(tags?.height)
    return {point,...(tags?.leaf_type === 'needleleaved' ? {needle:true} : {}),...(height > 0 ? {height} : {})}
  }
  const trees = [...nodes.values()].filter(n => n.tags?.natural === 'tree').map(n => tree(project(n,origin),n.tags))
  report.trees = trees.length
  const areas = [], coast = [], shore = [], members = new Set()
  const area = (id,tags,outer,inner) => {
    const kind = landscapeKind(tags), ring = ids => ids.map(at)
    if (kind === 'water') report.water++
    else report.green[kind] = (report.green[kind] ?? 0)+1
    areas.push({id,kind,outer:outer.map(ring),inner:inner.map(ring),...(tags.name ? {name:tags.name} : {})})
  }
  for (const r of source.elements.filter(e => e.type === 'relation')) {
    const parts = r.members.filter(m => m.type === 'way')
    if (parts.some(m => !ways.has(m.ref))) { report.skipped.push({id:'r'+r.id,reason:'members outside the extract'}); continue }
    parts.forEach(m => members.add(m.ref))
    const rings = role => {
      try { return joinRings(parts.filter(m => (m.role || 'outer') === role).map(m => ways.get(m.ref))) }
      catch (error) { report.skipped.push({id:'r'+r.id,reason:error.message}); return null }
    }
    const outer = rings('outer'), inner = outer && rings('inner')
    if (outer?.length && inner) area('r'+r.id,r.tags,outer,inner)
  }
  for (const w of ways.values()) {
    if (w.nodes.some(id => !nodes.has(id))) throw Error('Incomplete OSM way '+w.id)
    if (w.tags?.natural === 'coastline') { shore.push(w); continue }
    if (w.tags?.natural === 'tree_row') {
      // A row of street trees: one tree every 8 m along the mapped line.
      const points = w.nodes.map(at)
      let carried = 0
      for (let i = 1; i < points.length; i++) {
        const [ax,az] = points[i-1], [bx,bz] = points[i], length = Math.hypot(bx-ax,bz-az)
        for (let s = (treeSpacing-carried) % treeSpacing; s <= length; s += treeSpacing)
          trees.push(tree([cm(ax+(bx-ax)*s/length),cm(az+(bz-az)*s/length)],w.tags))
        carried = (carried+length) % treeSpacing
      }
      report.treeRows++
      continue
    }
    if (members.has(w.id) || !landscapeKind(w.tags)) continue
    if (w.nodes[0] !== w.nodes.at(-1) || w.nodes.length < 4) { report.skipped.push({id:'w'+w.id,reason:'open outline'}); continue }
    area('w'+w.id,w.tags,[w.nodes],[])
  }
  const width = cm((maxlon-minlon)*metres*Math.cos(origin.lat*Math.PI/180)), height = cm((maxlat-minlat)*metres)
  if (shore.length) {
    const box = {minx:-width/2,maxx:width/2,minz:-height/2,maxz:height/2}, issues = [], runs = [], islands = []
    for (const chain of coastChains(shore)) {
      const points = chain.nodes.map(at)
      if (chain.closed && points.every(([x,z]) => x > box.minx && x < box.maxx && z > box.minz && z < box.maxz)) {
        islands.push(points); coast.push({id:chain.ids[0],points}); continue
      }
      for (const run of clipLine(points,box)) { runs.push(run); coast.push({id:chain.ids[0],points:run}) }
    }
    const pieces = seaPieces(seaRings(runs,box,issues),islands)
    areas.push(...pieces)
    report.sea = pieces.length
    report.islands = islands.length
    if (issues.length) report.coastIssues = issues
  }
  report.coast = coast.length
  // Larger areas first, so a park lies under the lawns and playgrounds drawn inside it.
  const size = a => { let s = 0; const r = a.outer[0]; for (let i = 1; i < r.length; i++) s += r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1]; return Math.abs(s/2) }
  areas.sort((a,b) => size(b)-size(a) || (a.id < b.id ? -1 : 1))
  return {map:{version,origin,width,height,trees,areas,coast},report}
}

// ---------------------------------------------------------------------------
// Street details (backlog B-68): footpaths, pedestrian squares, benches and roof shapes.
// A separate extract on the network's bounds, like the landscape, so kamppi-v1 stays pinned.
// Roofs are keyed by the network's building ids ('w'/'r' + OSM id) and carry no geometry.

const pathKinds = new Set(['footway','path','pedestrian','steps','cycleway'])
const roofKeys = ['roof:shape','roof:height','roof:levels','roof:colour','roof:orientation','roof:direction']
// Crossings are part of the road network. Tunnels, covered or indoor corridors, escalators and the
// floors of the Kamppi centre and metro (any level other than the street's 0) are not seen from the street.
const isPath = w => {
  const t = w.tags
  return w.type === 'way' && pathKinds.has(t?.highway) && t.footway !== 'crossing' && t.cycleway !== 'crossing' &&
    !(t.tunnel && t.tunnel !== 'no') && !(t.indoor && t.indoor !== 'no') && !['underground','indoor'].includes(t.location) &&
    t.covered !== 'yes' && !t.conveying && !(Number(t.layer) < 0) && (t.level === undefined || t.level === '0')
}
const isBench = e => e.tags?.amenity === 'bench' && ['node','way'].includes(e.type)
const isRoofed = e => e.tags?.building && e.tags.building !== 'no' && roofKeys.some(k => e.tags[k] !== undefined)

export function extractDetailsSource(raw,bounds=raw.bounds) {
  const ways = raw.elements.filter(e => isPath(e) || (e.type === 'way' && isBench(e)))
  const wayNodes = new Set(ways.flatMap(w => w.nodes))
  const nodes = raw.elements.filter(e => e.type === 'node' && (wayNodes.has(e.id) || (isBench(e) && inside(e,bounds))))
  const pathTags = ['highway','footway','area','surface','width','bridge','layer','name']
  const benchTags = ['amenity','backrest','direction']
  return {bounds,elements:[
    ...nodes.map(({id,version,lat,lon,tags}) => ({type:'node',id,version,lat,lon,...(isBench({type:'node',tags}) ? {tags:pick(tags,benchTags)} : {})})),
    ...ways.map(({id,version,nodes,tags}) => ({type:'way',id,version,nodes,tags:pick(tags,isBench({type:'way',tags}) ? benchTags : pathTags)})),
    ...raw.elements.filter(e => e.type !== 'node' && isRoofed(e)).map(({type,id,version,tags}) => ({type,id,version,roof:true,tags:pick(tags,['building','height','building:levels',...roofKeys])})),
  ]}
}

const pathWidths = {footway:2,path:1.5,pedestrian:4,steps:2,cycleway:2.2}
// roof:direction is the compass direction the slope faces, in degrees or as a compass point.
const compass = {N:0,NNE:22.5,NE:45,ENE:67.5,E:90,ESE:112.5,SE:135,SSE:157.5,S:180,SSW:202.5,SW:225,WSW:247.5,W:270,WNW:292.5,NW:315,NNW:337.5}
const degrees = value => { const n = parseFloat(value); return Number.isFinite(n) ? n : compass[String(value ?? '').toUpperCase()] }

const tagNumber = (t,key) => { const n = parseFloat(t[key]); return Number.isFinite(n) && n >= 0 ? n : undefined }
/** The roof tags the view uses (src/view/city-roofs.ts RoofTags). */
function roofOf(t) {
  const shape = t['roof:shape'] ?? null
  return {...(shape ? {shape} : {}),
    ...(tagNumber(t,'roof:height') !== undefined ? {height:tagNumber(t,'roof:height')} : {}),
    ...(tagNumber(t,'roof:levels') !== undefined ? {levels:tagNumber(t,'roof:levels')} : {}),
    ...(t['roof:colour'] ? {colour:t['roof:colour']} : {}),
    ...(t['roof:orientation'] === 'across' ? {across:true} : {}),
    ...(degrees(t['roof:direction']) !== undefined ? {direction:degrees(t['roof:direction'])} : {})}
}

export function importDetails(source,version) {
  const {minlat,minlon,maxlat,maxlon} = source.bounds
  if (!(minlat < maxlat && minlon < maxlon)) throw Error('Invalid map bounds')
  const origin = {lat:(minlat + maxlat)/2, lon:(minlon + maxlon)/2}
  const nodes = new Map(source.elements.filter(e => e.type === 'node').map(n => [n.id,n]))
  const at = id => project(nodes.get(id),origin)
  const report = {version,paths:{},squares:0,benches:0,roofs:{},skipped:[]}
  const paths = [], squares = [], benches = [], roofs = {}
  for (const w of source.elements.filter(e => e.type === 'way' && !e.roof)) {
    if (w.nodes.some(id => !nodes.has(id))) throw Error('Incomplete OSM way '+w.id)
    const points = w.nodes.map(at)
    if (w.tags.amenity === 'bench') {
      // A bench drawn as a line: its middle, facing across the line.
      const [ax,az] = points[0], [bx,bz] = points.at(-1)
      benches.push({point:[cm((ax+bx)/2),cm((az+bz)/2)],heading:Number((Math.atan2(bx-ax,bz-az)+Math.PI/2).toFixed(4))})
      continue
    }
    const closed = w.nodes.length >= 4 && w.nodes[0] === w.nodes.at(-1)
    if (w.tags.area === 'yes') {
      if (!closed) { report.skipped.push({id:'w'+w.id,reason:'open area'}); continue }
      squares.push({id:'w'+w.id,outer:[points],inner:[]})
      report.squares++
      continue
    }
    const kind = w.tags.highway, width = parseFloat(w.tags.width)
    paths.push({id:w.id,kind,points,...(w.tags.footway === 'sidewalk' ? {sidewalk:true} : {}),
      ...(width > 0 && width < 30 ? {width} : {})})
    report.paths[kind] = (report.paths[kind] ?? 0)+1
  }
  for (const n of nodes.values()) {
    if (n.tags?.amenity !== 'bench') continue
    const facing = degrees(n.tags.direction)
    // A tagged direction is where the sitter looks: compass degrees, X east and Z south.
    benches.push({point:project(n,origin),...(facing !== undefined ? {heading:Number((Math.PI-facing*Math.PI/180).toFixed(4))} : {}),
      ...(n.tags.backrest === 'no' ? {backrest:false} : {})})
  }
  report.benches = benches.length
  for (const e of source.elements.filter(e => e.roof)) {
    const shape = e.tags['roof:shape'] ?? null
    roofs[e.type[0]+e.id] = roofOf(e.tags)
    report.roofs[shape ?? 'untagged'] = (report.roofs[shape ?? 'untagged'] ?? 0)+1
  }
  const width = cm((maxlon-minlon)*metres*Math.cos(origin.lat*Math.PI/180)), height = cm((maxlat-minlat)*metres)
  return {map:{version,origin,width,height,paths,squares,benches,roofs},report}
}

// ---------------------------------------------------------------------------
// Building parts (backlog B-68): `building:part` volumes with their own heights, raised bases
// and roofs, such as towers, stepped blocks and spires. A separate extract on the network's
// bounds, like the landscape, so the network version stays pinned. A network building that holds
// parts is drawn through its parts only (OSM Simple 3D Buildings), so the importer lists those hosts.

const isPart = e => e.tags?.['building:part'] && e.tags['building:part'] !== 'no' &&
  !['underground','indoor'].includes(e.tags.location) && !(Number(e.tags['building:min_level']) < 0) && !(Number(e.tags.layer) < 0)
const partTags = ['building:part','height','min_height','building:levels','building:min_level','building:colour','type',...roofKeys]

export function extractPartsSource(raw,bounds=raw.bounds) {
  const relations = raw.elements.filter(e => e.type === 'relation' && e.tags?.type === 'multipolygon' && isPart(e))
  const members = new Set(relations.flatMap(r => r.members.filter(m => m.type === 'way').map(m => m.ref)))
  const ways = raw.elements.filter(e => e.type === 'way' && (isPart(e) || members.has(e.id)))
  const wayNodes = new Set(ways.flatMap(w => w.nodes))
  const nodes = raw.elements.filter(e => e.type === 'node' && wayNodes.has(e.id))
  const kept = tags => { const t = pick(tags,partTags); return Object.keys(t).length ? {tags:t} : {} }
  return {bounds,elements:[
    ...nodes.map(({id,version,lat,lon}) => ({type:'node',id,version,lat,lon})),
    ...ways.map(({id,version,nodes,tags}) => ({type:'way',id,version,nodes,...kept(tags)})),
    ...relations.map(({id,version,members,tags}) => ({type:'relation',id,version,
      members:members.map(({type,ref,role}) => ({type,ref,role})),...kept(tags)})),
  ]}
}

const storey = 3.2
function insideRingPoint([x,z],ring) {
  let inside = false
  for (let i = 0, j = ring.length-1; i < ring.length; j = i++) {
    const [xi,zi] = ring[i], [xj,zj] = ring[j]
    if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi)+xi) inside = !inside
  }
  return inside
}

/** Parts in metres on the network origin, and the ids of the network buildings that hold them. */
export function importParts(source,version,network) {
  const {minlat,minlon,maxlat,maxlon} = source.bounds
  if (!(minlat < maxlat && minlon < maxlon)) throw Error('Invalid map bounds')
  const origin = {lat:(minlat + maxlat)/2, lon:(minlon + maxlon)/2}
  const nodes = new Map(source.elements.filter(e => e.type === 'node').map(n => [n.id,n]))
  const ways = new Map(source.elements.filter(e => e.type === 'way').map(w => [w.id,w]))
  const at = id => project(nodes.get(id),origin)
  const report = {version,parts:0,raised:0,roofs:{},hosts:0,partial:0,outside:0,skipped:[]}
  const parts = [], members = new Set()
  const part = (id,t,outer,inner) => {
    const height = tagNumber(t,'height'), levels = tagNumber(t,'building:levels')
    const base = tagNumber(t,'min_height') ?? (tagNumber(t,'building:min_level') !== undefined ? tagNumber(t,'building:min_level')*storey : 0)
    // Storeys count from the ground, so a part with levels and min_level reaches levels storeys up.
    const top = height ?? (levels !== undefined ? levels*storey+(base ? 0 : 1.2) : undefined)
    if (top !== undefined && top <= base) { report.skipped.push({id,reason:'top below base'}); return }
    const roof = roofOf(t), shape = roof.shape ?? 'untagged'
    report.roofs[shape] = (report.roofs[shape] ?? 0)+1
    if (base > 0) report.raised++
    parts.push({id,outer:outer.map(r => r.map(at)),inner:inner.map(r => r.map(at)),
      ...(top !== undefined ? {height:cm(top)} : {}),...(base > 0 ? {base:cm(base)} : {}),
      ...(Object.keys(roof).length ? {roof} : {}),...(t['building:colour'] ? {colour:t['building:colour']} : {})})
  }
  for (const r of source.elements.filter(e => e.type === 'relation')) {
    const list = r.members.filter(m => m.type === 'way')
    if (list.some(m => !ways.has(m.ref))) { report.skipped.push({id:'r'+r.id,reason:'members outside the extract'}); continue }
    list.forEach(m => members.add(m.ref))
    try {
      const outer = joinRings(list.filter(m => (m.role || 'outer') === 'outer').map(m => ways.get(m.ref)))
      const inner = joinRings(list.filter(m => m.role === 'inner').map(m => ways.get(m.ref)))
      if (outer.length) part('pr'+r.id,r.tags,outer,inner)
    } catch (error) { report.skipped.push({id:'r'+r.id,reason:error.message}) }
  }
  for (const w of ways.values()) {
    if (members.has(w.id) || !isPart(w)) continue
    if (w.nodes.some(id => !nodes.has(id))) throw Error('Incomplete OSM way '+w.id)
    if (w.nodes[0] !== w.nodes.at(-1) || w.nodes.length < 4) { report.skipped.push({id:'w'+w.id,reason:'open outline'}); continue }
    part('pw'+w.id,w.tags,[w.nodes],[])
  }
  parts.sort((a,b) => a.id < b.id ? -1 : 1)
  // A host is a network building whose outline holds the middle of one of the parts' outlines. Only a
  // host its parts cover (90 % of a 1 m sample grid) is left out of the view; otherwise the parts rise
  // from the building, like a tower on a block.
  const middle = ring => { const n = ring.length-1; return [ring.slice(0,n).reduce((s,p) => s+p[0],0)/n,ring.slice(0,n).reduce((s,p) => s+p[1],0)/n] }
  const held = new Map()
  for (const p of parts) {
    const point = middle(p.outer[0])
    const host = network.buildings.find(b => b.outer.some(ring => insideRingPoint(point,ring)) && !b.inner.some(ring => insideRingPoint(point,ring)))
    if (host) { held.set(host,[...(held.get(host) ?? []),p]); p.host = host.id } else report.outside++
  }
  const hosts = []
  for (const [building,list] of held) {
    const ring = building.outer[0], xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    let total = 0, covered = 0
    for (let x = Math.floor(Math.min(...xs))+0.5; x < Math.max(...xs); x++)
      for (let z = Math.floor(Math.min(...zs))+0.5; z < Math.max(...zs); z++) {
        if (!insideRingPoint([x,z],ring)) continue
        total++
        if (list.some(p => p.outer.some(r => insideRingPoint([x,z],r)))) covered++
      }
    if (total && covered >= 0.9*total) hosts.push(building.id); else report.partial++
  }
  hosts.sort()
  report.parts = parts.length
  report.hosts = hosts.length
  const width = cm((maxlon-minlon)*metres*Math.cos(origin.lat*Math.PI/180)), height = cm((maxlat-minlat)*metres)
  return {map:{version,origin,width,height,parts,hosts},report}
}

export function readAreas() {
  const areas = new URL('areas/',directory)
  return readdirSync(areas).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(new URL(f,areas),'utf8')))
}

// Keep the playable station corridor independent of the full lazy-loaded map.
export function stationCorridor(map) {
  const way=id=>map.roads.find(r=>r.id===id)
  const roads=[29690379,4247504,33971193].map(way)
  if (roads.some((r,i)=>r.direction!==1 || r.limit!=='30' || r.forward.lanes!==(i ? 1 : 2) ||
      i && r.nodes[0]!==roads[i-1].nodes.at(-1)) || roads[0].forward.turn.join('|')!=='through|right')
    throw Error('Review Kaivokatu lane layout')
  const nodes=roads.flatMap((r,i)=>r.nodes.slice(i ? 1 : 0))
  const points=nodes.map(id=>map.nodes[id])
  const controls=map.controls.filter(c=>nodes.includes(c.id))
  const near=([x,z])=>points.some(([a,b])=>Math.hypot(a-x,b-z)<65)
  const buildings=map.buildings.filter(b=>b.outer.some(ring=>ring.some(near)))
    .map(b=>({id:b.id,outer:b.outer,inner:b.inner,height:b.height ?? (b.levels || 5)*3.2}))
  const tram=map.tram.map(w=>w.nodes.map(id=>map.nodes[id])).filter(line=>line.some(near))
  const street=id=>way(id).nodes.map(n=>map.nodes[n])
  return {nodes,points,controls,fork:roads[1].nodes[0],straight:street(27265277),postikatu:street(28684237),buildings,tram}
}

// An area larger than one OSM API map call (50,000 nodes) is fetched as bbox tiles. Each tile's
// response hash is pinned in order; the elements are merged by type and id. `input` is one response
// file, or a directory whose *.json files (sorted by name) are the tile responses.
export function mergeTiles(responses,bounds) {
  const elements = new Map()
  for (const raw of responses) for (const e of raw.elements) {
    const key = e.type+e.id, seen = elements.get(key)
    if (!seen || e.version > seen.version) elements.set(key,e)
  }
  const order = {node:0,way:1,relation:2}
  return {bounds,elements:[...elements.values()].sort((a,b) => order[a.type]-order[b.type] || a.id-b.id)}
}
function readResponse(input,hashes,bounds,label) {
  const files = statSync(input).isDirectory() ? readdirSync(input).filter(f => f.endsWith('.json')).sort().map(f => join(input,f)) : [input]
  if (files.length !== hashes.length) throw Error('Expected '+hashes.length+' API responses for '+label+', got '+files.length)
  const responses = files.map((file,i) => {
    const bytes = readFileSync(file)
    if (createHash('sha256').update(bytes).digest('hex') !== hashes[i])
      throw Error('API response '+file+' differs from the pinned '+label+' extract. Use a new version for updated data.')
    return JSON.parse(bytes)
  })
  return responses.length === 1 ? responses[0] : mergeTiles(responses,bounds)
}
const pinnedHashes = pinned => pinned.tiles ? pinned.tiles.map(t => t.responseSha256) : [pinned.responseSha256]

// A side extract of an area: `--area kamppi --landscape|--details|--parts [api-response]`.
function runLandscape(area,input,layer='landscape') {
  const pinned = area[layer]
  if (!pinned?.version) throw Error('No '+layer+' extract for area '+area.id)
  const packed = new URL(pinned.version+'.osm.json.gz',directory)
  let source
  if (input) {
    const raw = readResponse(input,pinnedHashes(area.tiles ? area : pinned),area.bounds,pinned.version)
    source = {details:extractDetailsSource,parts:extractPartsSource,landscape:extractLandscapeSource}[layer](raw,area.bounds)
    writeFileSync(packed,gzipSync(JSON.stringify(source),{level:9}))
  } else source = JSON.parse(gunzipSync(readFileSync(packed)).toString())
  const network = layer === 'parts' ? JSON.parse(readFileSync(new URL(area.version+'.json',directory),'utf8')) : null
  const {map,report} = layer === 'parts' ? importParts(source,pinned.version,network) :
    (layer === 'details' ? importDetails : importLandscape)(source,pinned.version)
  writeFileSync(new URL(pinned.version+'.json',directory),JSON.stringify(map)+'\n')
  writeFileSync(new URL(pinned.version+'-report.json',directory),JSON.stringify(report,null,1)+'\n')
}

function runArea(name,input) {
  const area = readAreas().find(a => a.id === name)
  if (!area?.version) throw Error('Unknown or unimported area '+name)
  if (process.argv.includes('--landscape')) return runLandscape(area,process.argv[process.argv.indexOf('--landscape')+1])
  if (process.argv.includes('--details')) return runLandscape(area,process.argv[process.argv.indexOf('--details')+1],'details')
  if (process.argv.includes('--parts')) return runLandscape(area,process.argv[process.argv.indexOf('--parts')+1],'parts')
  const packed = new URL(area.version+'.osm.json.gz',directory)
  let source
  if (input) {
    source = extractAreaSource(readResponse(input,pinnedHashes(area),area.bounds,area.version),area.bounds)
    writeFileSync(packed,gzipSync(JSON.stringify(source),{level:9}))
  } else source = JSON.parse(gunzipSync(readFileSync(packed)).toString())
  const overrideFile = new URL(area.version+'-overrides.json',directory)
  const overrides = existsSync(overrideFile) ? JSON.parse(readFileSync(overrideFile,'utf8')) : undefined
  const {map,report} = importArea(source,area.version,overrides,{levelsByType:area.levelsByType,smallLevels:area.smallLevels,houseLevels:area.houseLevels})
  if (area.version==='kamppi-v1')
    writeFileSync(new URL('kamppi-station-v1.json',directory),JSON.stringify(stationCorridor(map))+'\n')
  writeFileSync(new URL(area.version+'.json',directory),JSON.stringify(map)+'\n')
  writeFileSync(new URL(area.version+'-report.json',directory),JSON.stringify(report,null,1)+'\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const areaFlag = process.argv.indexOf('--area')
  if (areaFlag > 0) { runArea(process.argv[areaFlag+1],process.argv[areaFlag+2]); process.exit(0) }
  const input = process.argv[2]
  const bytes = input && readFileSync(input)
  if (bytes && createHash('sha256').update(bytes).digest('hex') !== 'd8c8543f6aa5b6a1fec65bb79b1ab764ef64829f0a32ceddd10743ac89a258b1')
    throw Error('This API response differs from the pinned Kallio v1 extract. Use a new map version for updated data.')
  const raw = bytes && JSON.parse(bytes)
  const source = raw ? extractSource(raw) : JSON.parse(gunzipSync(readFileSync(sourceFile)).toString())
  const architecture = raw ? buildingSource(raw) : JSON.parse(readFileSync(architectureFile,'utf8'))
  const result = importMap(source)
  const crossings=raw ? extractCrossings(raw,result) : JSON.parse(readFileSync(crossingsFile,'utf8'))
  const signs=raw ? extractCrossingSigns(raw,result) : JSON.parse(readFileSync(signsFile,'utf8'))
  const sharedPaths=raw ? extractSharedPaths(raw) : JSON.parse(readFileSync(sharedPathsFile,'utf8'))
  const busStops=raw ? extractBusStops(raw) : JSON.parse(readFileSync(busStopsFile,'utf8'))
  const tramTracks=raw ? extractTramTracks(raw) : JSON.parse(readFileSync(tramTracksFile,'utf8'))
  if (input) {
    writeFileSync(tramTracksFile,JSON.stringify(tramTracks)+'\n')
    writeFileSync(busStopsFile,JSON.stringify(busStops)+'\n')
    writeFileSync(sharedPathsFile,JSON.stringify(sharedPaths)+'\n')
    writeFileSync(signsFile,JSON.stringify(signs)+'\n')
    writeFileSync(crossingsFile,JSON.stringify(crossings)+'\n')
    writeFileSync(turnsFile,JSON.stringify(extractTurns(raw,result.roads))+'\n')
    writeFileSync(sourceFile,gzipSync(JSON.stringify(source),{level:9}))
    writeFileSync(architectureFile,JSON.stringify(architecture)+'\n')
  }
  writeFileSync(mapFile,JSON.stringify(result)+'\n')
  writeFileSync(new URL('kallio-tram-tracks-v1.json',directory),JSON.stringify(tramTrackGeometry(tramTracks,result))+'\n')
  writeFileSync(new URL('kallio-bus-stops-v1.json',directory),JSON.stringify(busStopGeometry(busStops,result))+'\n')
  writeFileSync(new URL('kallio-shared-paths-v1.json',directory),JSON.stringify(sharedPathGeometry(sharedPaths,result))+'\n')
  const geometry=crossingGeometry(crossings,result)
  writeFileSync(new URL('kallio-crossings-v1.json',directory),JSON.stringify(geometry)+'\n')
  writeFileSync(new URL('kallio-crossing-signs-v1.json',directory),JSON.stringify(crossingSignGeometry(signs,result,geometry))+'\n')
  const church=churchApproach(result,architecture)
  writeFileSync(new URL('kallio-church-approach-v1.json',directory),JSON.stringify(church)+'\n')
  writeFileSync(new URL('kallio-drive-network-v1.json',directory),JSON.stringify(drivingNetwork(result,architecture,church))+'\n')
}
