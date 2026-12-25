import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Puistola and the Kehä III–Lahdenväylä interchange (backlog B-128), fetched as three tiles.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('keeps the fastest motorway of the data and its interchange with Kehä III',()=>{
  const map = read('puistola-keha-iii-v1.json')
  const motorway = map.roads.filter(r => r.name === 'Lahdenväylä')
  expect(motorway.length).toBeGreaterThan(30)
  expect(motorway.every(r => r.highway === 'motorway' && r.direction === 1 && r.forward.lanes >= 2)).toBe(true)
  expect([...new Set(motorway.map(r => r.limit))].sort()).toEqual(['100','120'])
  const ring = map.roads.filter(r => r.name === 'Kehä III')
  expect(ring.length).toBeGreaterThan(40)
  expect(ring.every(r => r.highway === 'trunk' && r.limit === '80' && r.forward.lanes >= 2)).toBe(true)
  // Slip roads meet both roads, so the interchange is connected.
  const slips = new Set(map.roads.filter(r => r.highway.endsWith('_link')).flatMap(r => r.nodes))
  for (const road of [motorway,ring]) expect(road.flatMap(r => r.nodes).some(node => slips.has(node))).toBe(true)
})

it('borders Suutarila–Tapanila on the east',()=>{
  expect(bounds('puistola-keha-iii').minlon).toBe(bounds('suutarila-tapanila').maxlon)
})
