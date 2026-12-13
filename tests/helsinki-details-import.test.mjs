import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { extractDetailsSource, importDetails, readAreas } from '../scripts/import-helsinki.mjs'

// Footpaths, squares, benches and roof tags of Kamppi from a separate dated extract (backlog B-68).
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const packed = read('kamppi-details-v1.osm.json.gz')
const source = JSON.parse(gunzipSync(packed))

it('rebuilds the Kamppi details byte for byte on the network origin',()=>{
  const kamppi = readAreas().find(a => a.id === 'kamppi')
  expect(kamppi.details.version).toBe('kamppi-details-v1')
  expect(kamppi.details.responseSha256).toMatch(/^[0-9a-f]{64}$/)
  expect(source.bounds).toEqual(kamppi.bounds)
  expect(createHash('sha256').update(packed).digest('hex')).toBe('7e128bcb01917bbe7606c5216effeae2e49b03dac6b47f471e28a7507147c852')
  const {map,report} = importDetails(structuredClone(source),'kamppi-details-v1')
  expect(JSON.stringify(map)+'\n').toBe(read('kamppi-details-v1.json').toString())
  expect(JSON.stringify(report,null,1)+'\n').toBe(read('kamppi-details-v1-report.json').toString())
  const network = JSON.parse(read('kamppi-v1.json'))
  expect(map.origin).toEqual(network.origin)
  expect([map.width,map.height]).toEqual([network.width,network.height])
})

it('keeps Kamppi footpaths, benches and the roof tags of network buildings',()=>{
  const {map} = importDetails(structuredClone(source),'kamppi-details-v1')
  expect(map.paths.length).toBeGreaterThan(500)
  expect(map.paths.some(p => p.sidewalk)).toBe(true)
  expect(new Set(map.paths.map(p => p.kind))).toEqual(new Set(['footway','pedestrian','steps','cycleway','path']))
  expect(map.benches.length).toBeGreaterThan(40)
  expect(map.squares.length).toBeGreaterThan(10)
  const network = JSON.parse(read('kamppi-v1.json'))
  const ids = new Set(network.buildings.map(b => b.id))
  const pitched = Object.entries(map.roofs).filter(([,r]) => r.shape && !['flat','many'].includes(r.shape))
  expect(pitched.length).toBeGreaterThan(15)
  expect(pitched.every(([id]) => ids.has(id))).toBe(true)
})

it('drops indoor, underground and crossing paths and reads bench and roof tags',()=>{
  const bounds = {minlat:60,minlon:24,maxlat:60.01,maxlon:24.02}
  const node = (id,lat,lon,tags) => ({type:'node',id,version:1,lat,lon,user:'someone',...(tags ? {tags} : {})})
  const way = (id,nodes,tags) => ({type:'way',id,version:1,nodes,tags})
  const raw = {bounds,elements:[
    node(1,60.002,24.002),node(2,60.002,24.004),node(3,60.004,24.004),node(4,60.004,24.002),
    node(5,60.005,24.005,{amenity:'bench',direction:'E',material:'wood'}),node(6,60.02,24.005,{amenity:'bench'}),
    way(10,[1,2],{highway:'footway',footway:'sidewalk',surface:'paving_stones',operator:'x'}),
    way(11,[2,3],{highway:'footway',footway:'crossing'}),
    way(12,[3,4],{highway:'steps',indoor:'yes'}),
    way(13,[1,4],{highway:'footway',level:'-1'}),
    way(14,[1,2,3,4,1],{highway:'pedestrian',area:'yes',name:'Tori'}),
    way(15,[1,2,3,4,1],{building:'yes','roof:shape':'gabled','roof:colour':'red','roof:direction':'SW'}),
  ]}
  const extract = extractDetailsSource(raw)
  expect(extract.elements.map(e => e.type[0]+e.id)).toEqual(['n1','n2','n3','n4','n5','w10','w14','w15'])
  expect(extract.elements.find(e => e.id === 5).tags).toEqual({amenity:'bench',direction:'E'})
  expect(extract.elements.find(e => e.id === 15)).toEqual({type:'way',id:15,version:1,roof:true,
    tags:{building:'yes','roof:shape':'gabled','roof:colour':'red','roof:direction':'SW'}})
  const {map,report} = importDetails(extract,'test')
  expect(map.paths).toEqual([expect.objectContaining({id:10,kind:'footway',sidewalk:true})])
  expect(map.squares.map(s => s.id)).toEqual(['w14'])
  expect(map.benches).toHaveLength(1)
  // Facing east (+X): heading π/2 for rotation about Y.
  expect(map.benches[0].heading).toBeCloseTo(Math.PI/2)
  expect(map.roofs).toEqual({w15:{shape:'gabled',colour:'red',direction:225}})
  expect(report.roofs).toEqual({gabled:1})
})
