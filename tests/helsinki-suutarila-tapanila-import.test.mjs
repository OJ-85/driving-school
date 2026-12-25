import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Suutarila, Siltamäki and Tapanila (backlog B-127), fetched as two tiles.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('keeps the Tuusulanväylä junctions and the suburban main streets',()=>{
  const map = read('suutarila-tapanila-v1.json')
  const motorway = map.roads.filter(r => r.name === 'Tuusulanväylä')
  expect(motorway.length).toBeGreaterThan(20)
  expect(motorway.every(r => r.highway === 'motorway' && r.direction === 1 && r.limit === '80' && r.forward.lanes >= 2)).toBe(true)
  expect(map.roads.some(r => r.highway === 'motorway_link')).toBe(true)
  for (const name of ['Suutarilantie','Tapaninkyläntie']) expect(map.roads.some(r => r.name === name)).toBe(true)
  expect(map.roads.filter(r => r.highway === 'living_street').every(r => r.limit === '20')).toBe(true)
  expect(bounds('suutarila-tapanila').minlat).toBeGreaterThan(bounds('keha-i').maxlat)
})

it('draws houses without a mapped height as houses, not six-storey blocks',()=>{
  const map = read('suutarila-tapanila-v1.json')
  expect(read('suutarila-tapanila-v1-report.json').houseLevels).toBeGreaterThan(1500)
  expect(map.buildings.filter(b => !b.height && !b.levels).length/map.buildings.length).toBeLessThan(0.15)
})
