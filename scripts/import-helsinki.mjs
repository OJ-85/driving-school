import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'

const directory = new URL('../data/osm/', import.meta.url)
const sourceFile = new URL('kallio-v1.osm.json.gz', directory)
const mapFile = new URL('kallio-v1.json', directory)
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
  const metres = Math.PI * 6371008.8 / 180
  const longitudeScale = metres * Math.cos(origin.lat*Math.PI/180)
  const cm = value => Math.round(value*100)/100
  const nodes = Object.fromEntries(source.elements.filter(e => e.type === 'node').map(n => {
    if (!Number.isFinite(n.lon) || !Number.isFinite(n.lat)) throw Error('Invalid OSM node ' + n.id)
    return [n.id,[cm((n.lon-origin.lon)*longitudeScale),cm((origin.lat-n.lat)*metres)]]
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = process.argv[2]
  const bytes = input && readFileSync(input)
  if (bytes && createHash('sha256').update(bytes).digest('hex') !== 'd8c8543f6aa5b6a1fec65bb79b1ab764ef64829f0a32ceddd10743ac89a258b1')
    throw Error('This API response differs from the pinned Kallio v1 extract. Use a new map version for updated data.')
  const source = bytes ? extractSource(JSON.parse(bytes)) : JSON.parse(gunzipSync(readFileSync(sourceFile)).toString())
  const result = importMap(source)
  if (input) writeFileSync(sourceFile,gzipSync(JSON.stringify(source),{level:9}))
  writeFileSync(mapFile,JSON.stringify(result)+'\n')
}
