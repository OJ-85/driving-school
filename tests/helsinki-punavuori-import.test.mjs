import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Punavuori, Hietalahti and Bulevardi (backlog B-103), from one dated API response.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds
const map = read('punavuori-v1.json')
const signals = map.controls.filter(c => c.kind === 'signals').length

it('borders Kamppi on the south and Länsisatama on the east',()=>{
  expect(bounds('punavuori').maxlat).toBe(bounds('kamppi').minlat)
  expect(bounds('punavuori').minlon).toBe(bounds('lansisatama').maxlon)
})

it('keeps the tram streets, one-way streets and signals',()=>{
  for (const name of ['Bulevardi','Telakkakatu','Fredrikinkatu','Hietalahdenranta']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(map.tram.length).toBeGreaterThan(100)
  expect(signals).toBeGreaterThan(35)
  expect(map.roads.filter(r => r.direction).length).toBeGreaterThan(50)
})

it('gives every living street the statutory 20 km/h',()=>{
  const living = map.roads.filter(r => r.highway === 'living_street')
  expect(living.length).toBeGreaterThan(5)
  expect(living.every(r => r.limit === '20')).toBe(true)
})
