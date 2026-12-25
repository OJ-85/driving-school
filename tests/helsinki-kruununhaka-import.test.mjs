import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Kruununhaka shore and Tervasaari (backlog B-116), from one dated API response.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds
const map = read('kruununhaka-v1.json')
const signals = map.controls.filter(c => c.kind === 'signals').length

it('joins Katajanokka to Kallio–Hakaniemi',()=>{
  expect(bounds('kruununhaka').minlat).toBe(bounds('katajanokka').maxlat)
  expect(bounds('kruununhaka').minlon).toBe(bounds('katajanokka').minlon)
})

it('keeps the shore streets, their signals and the sea',()=>{
  for (const name of ['Pohjoisranta','Siltavuorenranta','Tervasaarenkannas','Hakaniemensilta']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(signals).toBeGreaterThan(8)
  expect(read('kruununhaka-landscape-v1.json').areas.filter(a => a.id.startsWith('sea')).length).toBeGreaterThan(10)
})

it('keeps untagged shore pavilions at one storey',()=>{
  expect(map.buildings.find(b => b.id === 'w34714712').levels).toBe(1)
})
