import { readFileSync, writeFileSync } from 'node:fs'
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
    const one = tags.oneway ?? (tags.junction === 'roundabout' ? 'yes' : 'no')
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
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
