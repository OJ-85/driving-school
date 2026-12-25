import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Pakila and Paloheinä (backlog B-129).
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('keeps Tuusulanväylä and the house streets',()=>{
  const map = read('pakila-paloheina-v1.json')
  const motorway = map.roads.filter(r => r.name === 'Tuusulanväylä')
  expect(motorway.length).toBeGreaterThan(10)
  expect(motorway.every(r => r.limit === '80' && r.forward.lanes >= 2)).toBe(true)
  for (const name of ['Pakilantie','Paloheinäntie','Yhdyskunnantie']) expect(map.roads.some(r => r.name === name)).toBe(true)
  expect(bounds('pakila-paloheina').minlat).toBe(bounds('keha-i').maxlat)
})

it('leaves the bus-only Paloheinä tunnel and bus streets out of the road network',()=>{
  const ids = new Set(read('pakila-paloheina-v1.json').roads.map(r => r.id))
  // highway=busway: both tunnel bores and the bus streets that lead to them.
  for (const id of [328664267,330062818,330062817,353023641,353024072,353026553,575076347]) expect(ids.has(id)).toBe(false)
})
