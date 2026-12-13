import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { importArea, importDetails, importLandscape, importParts, mergeTiles, readAreas } from '../scripts/import-helsinki.mjs'

// Kehä I between Tuusulanväylä and Lahdenväylä (backlog B-82): too large for one OSM API call,
// so it is fetched as four bbox tiles whose responses are pinned in order and merged.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const unpack = name => JSON.parse(gunzipSync(read(name)))
const area = readAreas().find(a => a.id === 'keha-i')

it('pins every tile and rebuilds the network, landscape, details and parts byte for byte',()=>{
  expect(area.version).toBe('keha-i-v1')
  expect(area.tiles).toHaveLength(4)
  // The tiles cover the box edge to edge, west to east.
  const boxes = area.tiles.map(t => t.bbox.split(',').map(Number))
  expect(boxes[0][0]).toBe(area.bounds.minlon)
  expect(boxes.at(-1)[2]).toBe(area.bounds.maxlon)
  for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBe(boxes[i-1][2])
  const check = (version,{map,report}) => {
    expect(JSON.stringify(map)+'\n').toBe(read(version+'.json').toString())
    expect(JSON.stringify(report,null,1)+'\n').toBe(read(version+'-report.json').toString())
    return map
  }
  const network = check('keha-i-v1',importArea(unpack('keha-i-v1.osm.json.gz'),'keha-i-v1',JSON.parse(read('keha-i-v1-overrides.json')),{levelsByType:area.levelsByType}))
  const land = check('keha-i-landscape-v1',importLandscape(unpack('keha-i-landscape-v1.osm.json.gz'),'keha-i-landscape-v1'))
  check('keha-i-details-v1',importDetails(unpack('keha-i-details-v1.osm.json.gz'),'keha-i-details-v1'))
  check('keha-i-parts-v1',importParts(unpack('keha-i-parts-v1.osm.json.gz'),'keha-i-parts-v1',network))
  expect(land.origin).toEqual(network.origin)
})

it('merges overlapping tiles once, keeping the newest version',()=>{
  const node = (id,version) => ({type:'node',id,version,lat:60,lon:25})
  const merged = mergeTiles([
    {elements:[node(2,1),{type:'way',id:5,version:1,nodes:[1,2]},node(1,1)]},
    {elements:[node(2,3),{type:'relation',id:1,version:1,members:[]},node(3,1)]},
  ],{minlat:0})
  expect(merged.bounds).toEqual({minlat:0})
  expect(merged.elements.map(e => e.type+e.id)).toEqual(['node1','node2','node3','way5','relation1'])
  expect(merged.elements[1].version).toBe(3)
})

it('keeps Kehä I as a multi-lane 80 km/h trunk with its interchanges',()=>{
  const map = JSON.parse(read('keha-i-v1.json'))
  const ring = map.roads.filter(r => r.name === 'Kehä I')
  expect(ring.length).toBeGreaterThan(50)
  expect(ring.every(r => r.limit === '80' && r.forward.lanes >= 2)).toBe(true)
  for (const name of ['Tuusulanväylä','Lahdenväylä']) expect(map.roads.some(r => r.name === name)).toBe(true)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(20)
  // Roads without a posted limit are listed for the driving work (default urban limit applies there).
  const report = JSON.parse(read('keha-i-v1-report.json'))
  expect(map.roads.filter(r => !r.limit).map(r => r.id).sort()).toEqual([...report.missingLimit].sort())
  expect(report.laneIssues).toEqual([])
  expect(map.buildings.length).toBeGreaterThan(1000)
  // Untagged sheds and garages get one storey from their type, not the city-centre default of six.
  expect(report.levelsByType).toBeGreaterThan(500)
  expect(map.buildings.filter(b => b.levels === 1).length).toBeGreaterThan(500)
})
