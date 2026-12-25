import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Itäkeskus and Puotinharju (backlog B-112).
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('has the junction of Itäväylä and Kehä I with its signals',()=>{
  expect(bounds('itakeskus').minlat).toBe(bounds('kulosaari-herttoniemi').maxlat)
  const map = read('itakeskus-v1.json')
  for (const name of ['Itäväylä','Kehä I','Turunlinnantie','Kauppakartanonkatu']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(50)
  expect(map.roads.some(r => r.forward?.turn)).toBe(true)
})

it('has the Raide-Jokeri light rail and its terminus',()=>{
  const map = read('itakeskus-v1.json')
  expect(map.tram.length).toBeGreaterThan(20)
  expect(map.stops.some(s => s.kind === 'tram' && s.name === 'Itäkeskus (M)')).toBe(true)
})
