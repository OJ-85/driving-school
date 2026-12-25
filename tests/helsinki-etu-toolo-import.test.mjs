import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Etu-Töölö and Hietaniemi (backlog B-102), from one dated API response.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds
const map = read('etu-toolo-v1.json')
const signals = map.controls.filter(c => c.kind === 'signals').length

it('borders Kamppi and Töölönlahti on the west',()=>{
  expect(bounds('etu-toolo').maxlon).toBe(bounds('kamppi').minlon)
  expect(bounds('etu-toolo').maxlon).toBe(bounds('toolonlahti').minlon)
})

it('keeps the tram streets, turn lanes and signals',()=>{
  for (const name of ['Runeberginkatu','Mechelininkatu','Arkadiankatu','Hietaniemenkatu']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(map.tram.length).toBeGreaterThan(60)
  expect(signals).toBeGreaterThan(70)
  expect(map.roads.some(r => r.forward?.turn)).toBe(true)
})

it('gives every living street the statutory 20 km/h',()=>{
  const living = map.roads.filter(r => r.highway === 'living_street')
  expect(living.length).toBeGreaterThan(10)
  expect(living.every(r => r.limit === '20')).toBe(true)
})
