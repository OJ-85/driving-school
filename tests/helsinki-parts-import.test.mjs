import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { extractPartsSource, importParts, readAreas } from '../scripts/import-helsinki.mjs'
import { withParts } from '../src/content/city-tiles'

// Building parts (building:part) with their own bases, heights and roofs (backlog B-68).
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))

it.each(['kamppi','lansisatama'])('rebuilds the %s building parts byte for byte on the network origin',id => {
  const area = readAreas().find(a => a.id === id)
  const version = area.parts.version
  expect(version).toBe(id+'-parts-v1')
  const packed = read(version+'.osm.json.gz'), source = JSON.parse(gunzipSync(packed))
  expect(source.bounds).toEqual(area.bounds)
  const network = JSON.parse(read(area.version+'.json'))
  const {map,report} = importParts(structuredClone(source),version,network)
  expect(JSON.stringify(map)+'\n').toBe(read(version+'.json').toString())
  expect(JSON.stringify(report,null,1)+'\n').toBe(read(version+'-report.json').toString())
  expect(map.origin).toEqual(network.origin)
  // Every host is a network building, and every part it holds names it.
  const ids = new Set(network.buildings.map(b => b.id))
  expect(map.hosts.every(h => ids.has(h))).toBe(true)
  expect(map.hosts.every(h => map.parts.some(p => p.host === h))).toBe(true)
  expect(map.parts.every(p => !p.base || p.height > p.base)).toBe(true)
  expect(createHash('sha256').update(packed).digest('hex')).toMatch(/^[0-9a-f]{64}$/)
})

it('keeps raised parts, roof shapes and colours of the Kamppi parts',()=>{
  const map = JSON.parse(read('kamppi-parts-v1.json'))
  expect(map.parts.length).toBeGreaterThan(300)
  expect(map.parts.filter(p => p.base).length).toBeGreaterThan(50)
  expect(map.parts.some(p => p.roof?.shape === 'dome')).toBe(true)
  expect(map.parts.some(p => p.colour)).toBe(true)
})

it('reads part heights, drops hidden parts and hides only the buildings its parts cover',()=>{
  const bounds = {minlat:60,minlon:24,maxlat:60.001,maxlon:24.002}
  const node = (id,lat,lon) => ({type:'node',id,version:1,lat,lon})
  const raw = {bounds,elements:[
    node(1,60.0002,24.0002),node(2,60.0002,24.0008),node(3,60.0008,24.0008),node(4,60.0008,24.0002),
    node(5,60.0002,24.0012),node(6,60.0002,24.0018),node(7,60.0008,24.0018),node(8,60.0008,24.0012),
    node(9,60.0004,24.0014),node(10,60.0004,24.0016),node(11,60.0006,24.0016),
    {type:'way',id:20,version:1,nodes:[1,2,3,4,1],tags:{'building:part':'yes','building:levels':'8','building:min_level':'2','roof:shape':'flat','building:colour':'#aa3322',name:'x'}},
    {type:'way',id:21,version:1,nodes:[1,2,3,4,1],tags:{'building:part':'yes',height:'4',location:'underground'}},
    {type:'way',id:22,version:1,nodes:[9,10,11,9],tags:{'building:part':'tower',height:'30',min_height:'12','roof:shape':'pyramidal'}},
  ]}
  const source = extractPartsSource(raw)
  expect(source.elements.filter(e => e.type === 'way').map(e => e.id)).toEqual([20,22])
  // The network: one building under part 20 (fully covered) and a wider one with a small tower on it.
  const origin = {lat:60.0005,lon:24.001}
  const at = (lat,lon) => [(lon-origin.lon)*111195*Math.cos(origin.lat*Math.PI/180),(origin.lat-lat)*111195]
  const ring = points => [...points,points[0]].map(([lat,lon]) => at(lat,lon))
  const network = {buildings:[
    {id:'w1',outer:[ring([[60.0002,24.0002],[60.0002,24.0008],[60.0008,24.0008],[60.0008,24.0002]])],inner:[]},
    {id:'w2',outer:[ring([[60.0002,24.0012],[60.0002,24.0018],[60.0008,24.0018],[60.0008,24.0012]])],inner:[]},
  ]}
  const {map,report} = importParts(source,'test',network)
  expect(map.parts.map(p => [p.id,p.base,p.height,p.roof?.shape,p.host])).toEqual([
    ['pw20',6.4,25.6,'flat','w1'],['pw22',12,30,'pyramidal','w2']])
  expect(map.parts[0].colour).toBe('#aa3322')
  expect(map.hosts).toEqual(['w1'])
  expect(report).toMatchObject({parts:2,raised:2,hosts:1,partial:1,outside:0})
  const district = withParts({nodes:{},roads:[],tram:[],buildings:network.buildings},map)
  expect(district.buildings.map(b => b.id)).toEqual(['w2','pw20','pw22'])
})
