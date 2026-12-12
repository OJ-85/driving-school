import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { churchApproach, crossingGeometry, drivingNetwork, extractCrossings, importMap } from '../scripts/import-helsinki.mjs'

const dir = new URL('../data/osm/', import.meta.url)
const packed = readFileSync(new URL('kallio-v1.osm.json.gz',dir))
const source = JSON.parse(gunzipSync(packed))

it('rebuilds the versioned Kallio geometry byte for byte without the OSM API', () => {
  expect(createHash('sha256').update(packed).digest('hex')).toBe('f78225e54ebd1830c7374e11ccb27c2d4e10d93d4bd495c7450826b51c738f12')
  const map = importMap(source)
  expect(JSON.stringify(map)+'\n').toBe(readFileSync(new URL('kallio-v1.json',dir),'utf8'))
  expect(map.width).toBeCloseTo(248.79)
  expect(map.height).toBeCloseTo(200.15)
  expect(new Set(map.roads.map(r=>r.name)).size).toBe(8)
  expect(map.roads.filter(r=>r.name === 'Viides linja').map(r=>r.direction)).toEqual([1,1,1])
  expect(map.buildings.find(b=>b.id === 'r6518')).toMatchObject({outer:[expect.any(Array)],inner:[expect.any(Array)]})
  const architecture=JSON.parse(readFileSync(new URL('kallio-buildings-v1.osm.json',dir),'utf8'))
  const block = churchApproach(map,architecture)
  expect(JSON.stringify(drivingNetwork(map,architecture,block))+'\n').toBe(readFileSync(new URL('kallio-drive-network-v1.json',dir),'utf8'))
  expect(JSON.stringify(block)+'\n').toBe(readFileSync(new URL('kallio-church-approach-v1.json',dir),'utf8'))
  expect(block.buildings.some(b=>b.id==='w20013689')).toBe(true)
  expect(block.buildings.every(b=>b.outer.length===1)).toBe(true)
  expect(block.parts.find(p=>p.id===485546770)).toMatchObject({base:60,height:70,roof:'pyramidal'})
})

it('rebuilds mapped crossings from the offline extract and preserves shared streets and construction status',()=>{
  const map=importMap(source)
  const records=JSON.parse(readFileSync(new URL('kallio-crossings-v1.osm.json',dir)))
  const crossings=crossingGeometry(records,map)
  expect(JSON.stringify(crossings)+'\n').toBe(readFileSync(new URL('kallio-crossings-v1.json',dir),'utf8'))
  expect(new Set(crossings.map(c=>c.id)).size).toBe(15)
  expect(crossings.filter(c=>c.marked)).toHaveLength(8)
  expect(crossings.filter(c=>c.construction).map(c=>c.id)).toEqual([431463282,431463290])
  expect(crossings.find(c=>c.id===1525997449)?.roads).toEqual([24786093,37101067])
  expect(crossings.find(c=>c.id===315726910)).toMatchObject({point:[1.01,47.21],axis:[0.80464,0.59377],marked:true,construction:false})
  const node={type:'node',id:10,version:3,tags:{highway:'crossing',crossing:'uncontrolled'}}
  const way={type:'way',id:99,version:1,tags:{highway:'footway'},nodes:[12,10,14]}
  const raw={elements:[node,{...node,id:11},{...node,id:15},way,...[12,14].map(id=>({type:'node',id,lon:id,lat:0}))]}
  const area={nodes:{10:[0,0],11:[55,0],15:[3,3]},width:100,height:90,roads:[{id:1,nodes:[10,11]}]}
  expect(extractCrossings(raw,area)).toMatchObject([{id:10,version:3,markings:null,path:{id:99,neighbours:[{id:12},{id:14}]}}])
})

it('joins split outer rings, preserves reverse travel, and rejects broken references', () => {
  const elements = [
    ...[[1,0,0],[2,0,0.001],[3,0.001,0.001]].map(([id,lat,lon])=>({type:'node',id,lat,lon})),
    {type:'way',id:10,nodes:[1,2],tags:{highway:'residential',oneway:'-1'}},
    {type:'way',id:11,nodes:[1,3,2],tags:{}},
    {type:'relation',id:12,members:[10,11].map(ref=>({type:'way',ref,role:'outer'}))},
  ]
  const bounds = {minlat:0,minlon:0,maxlat:0.001,maxlon:0.001}
  const map = importMap({elements,bounds})
  const [ring] = map.buildings[0].outer
  expect(new Set(ring)).toEqual(new Set([1,2,3]))
  expect(ring[0]).toBe(ring.at(-1))
  expect(map.nodes[2][0]).toBeGreaterThan(map.nodes[1][0])
  expect(map.nodes[3][1]).toBeLessThan(map.nodes[2][1])
  expect(map.roads[0]).toMatchObject({direction:-1,nodes:[1,2],limit:null})
  expect(()=>importMap({elements:elements.filter(e=>e.id!==2),bounds})).toThrow('Incomplete OSM way')
})
