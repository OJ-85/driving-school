import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { extractLandscapeSource, importLandscape, landscapeKind, readAreas } from '../scripts/import-helsinki.mjs'

// Trees, green areas, water and shoreline of Kamppi from a separate dated extract (backlog B-68).
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const packed = read('kamppi-landscape-v1.osm.json.gz')
const source = JSON.parse(gunzipSync(packed))

it('rebuilds the Kamppi landscape byte for byte on the network origin',()=>{
  const kamppi = readAreas().find(a => a.id === 'kamppi')
  expect(kamppi.landscape.version).toBe('kamppi-landscape-v1')
  expect(kamppi.landscape.responseSha256).toMatch(/^[0-9a-f]{64}$/)
  expect(source.bounds).toEqual(kamppi.bounds)
  expect(createHash('sha256').update(packed).digest('hex')).toBe('8424215bb0efb67fd6710dbcd114d7873016f76370fe31eeee20364209278eb9')
  const {map,report} = importLandscape(structuredClone(source),'kamppi-landscape-v1')
  expect(JSON.stringify(map)+'\n').toBe(read('kamppi-landscape-v1.json').toString())
  expect(JSON.stringify(report,null,1)+'\n').toBe(read('kamppi-landscape-v1-report.json').toString())
  const network = JSON.parse(read('kamppi-v1.json'))
  expect(map.origin).toEqual(network.origin)
  expect([map.width,map.height]).toEqual([network.width,network.height])
})

it('keeps the street trees, named parks and pools of Kamppi',()=>{
  const {map,report} = importLandscape(structuredClone(source),'kamppi-landscape-v1')
  expect(map.trees.length).toBeGreaterThan(400)
  expect(map.trees.some(t => t.needle)).toBe(true)
  expect(map.trees.every(t => Math.abs(t.point[0]) <= map.width/2 && Math.abs(t.point[1]) <= map.height/2)).toBe(true)
  const names = map.areas.filter(a => a.kind === 'park').map(a => a.name)
  expect(names).toEqual(expect.arrayContaining(['Vanha kirkkopuisto','Lastenlehto','Simonpuistikko']))
  expect(report.water).toBeGreaterThan(0)
  // Larger areas come first, so lawns inside a park are drawn over it.
  const park = map.areas.findIndex(a => a.name === 'Vanha kirkkopuisto')
  expect(park).toBeLessThan(map.areas.findIndex(a => a.kind === 'flowerbed'))
  // The Kamppi box has no sea shore; Hietalahti lies just outside it.
  expect(map.coast).toEqual([])
})

it('keeps only landscape tags and elements, spaces tree rows and draws the shoreline',()=>{
  const bounds = {minlat:60,minlon:24,maxlat:60.01,maxlon:24.02}
  const node = (id,lat,lon,tags) => ({type:'node',id,version:1,lat,lon,user:'someone',...(tags ? {tags} : {})})
  const raw = {bounds,elements:[
    node(1,60.002,24.002),node(2,60.002,24.004),node(3,60.004,24.004),node(4,60.004,24.002),
    node(5,60.005,24.005,{natural:'tree',leaf_type:'needleleaved',height:'14',species:'Picea abies'}),
    node(6,60.02,24.005,{natural:'tree'}),node(7,60.006,24.001),node(8,60.006,24.0013),node(9,60.008,24.01),
    node(10,60.008,24.012),node(11,60.007,24.012),
    {type:'way',id:20,version:2,nodes:[1,2,3,4,1],tags:{leisure:'park',name:'Puisto',operator:'x'}},
    {type:'way',id:21,version:1,nodes:[1,2,3,1],tags:{landuse:'grass',location:'roof'}},
    {type:'way',id:22,version:1,nodes:[7,8],tags:{natural:'tree_row'}},
    {type:'way',id:23,version:1,nodes:[9,10,11],tags:{natural:'coastline'}},
    {type:'way',id:24,version:1,nodes:[9,10,11,9],tags:{amenity:'parking'}},
  ]}
  expect(landscapeKind({landuse:'grass',leisure:'park'})).toBe('grass')
  expect(landscapeKind({natural:'water',layer:'-1'})).toBe(null)
  const extract = extractLandscapeSource(raw)
  expect(extract.elements.map(e => e.type[0]+e.id)).toEqual(['n1','n2','n3','n4','n5','n7','n8','n9','n10','n11','w20','w22','w23'])
  expect(extract.elements.find(e => e.id === 5).tags).toEqual({natural:'tree',leaf_type:'needleleaved',height:'14'})
  expect(extract.elements.find(e => e.id === 20).tags).toEqual({leisure:'park',name:'Puisto'})
  const {map,report} = importLandscape(extract,'test')
  expect(map.areas.filter(a => !a.id.startsWith('sea')).map(a => [a.id,a.kind,a.outer[0].length])).toEqual([['w20','park',5]])
  // The short shore ends inside the box, so it is carried to the edge and the sea closed behind it.
  expect(map.areas.some(a => a.id.startsWith('sea') && a.kind === 'water')).toBe(true)
  expect(report.coastIssues).toEqual(['coast starts inside the box','coast ends inside the box'])
  // A 16.6 m row gets trees at 0, 8 and 16 m.
  expect(map.trees.length).toBe(4)
  expect(map.trees[0]).toMatchObject({needle:true,height:14})
  expect(map.coast).toEqual([{id:23,points:expect.any(Array)}])
  expect(report).toMatchObject({trees:1,treeRows:1,green:{park:1},water:0,coast:1,skipped:[]})
})
