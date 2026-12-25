import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Töölönlahti and Mannerheimintie by Kiasma (backlog B-101), from one dated API response.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds
const map = read('toolonlahti-v1.json')
const signals = map.controls.filter(c => c.kind === 'signals').length

it('closes the gap between Kamppi, Keskusta and Kallio–Hakaniemi',()=>{
  expect(bounds('toolonlahti').minlat).toBe(bounds('kamppi').maxlat)
  expect(bounds('toolonlahti').maxlon).toBe(bounds('keskusta').minlon)
})

it('keeps Mannerheimintie with its trams and signals, and the bay',()=>{
  for (const name of ['Mannerheimintie','Töölönlahdenkatu','Eläintarhantie']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(map.tram.length).toBeGreaterThan(20)
  expect(signals).toBeGreaterThan(15)
  expect(read('toolonlahti-landscape-v1.json').areas.some(a => a.id.startsWith('sea'))).toBe(true)
})
