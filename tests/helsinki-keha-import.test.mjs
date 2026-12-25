import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mergeTiles } from '../scripts/import-helsinki.mjs'

// Kehä I between Tuusulanväylä and Lahdenväylä (backlog B-82): too large for one OSM API call,
// so it is fetched as four bbox tiles whose responses are pinned in order and merged.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))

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
