import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Katajanokka and its ferry terminal (backlog B-98), from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const area = readAreas().find(a => a.id === 'katajanokka')

it('borders Keskusta on the west',()=>{
  const keskusta = readAreas().find(a => a.id === 'keskusta').bounds
  expect(area.bounds.minlon).toBe(keskusta.maxlon)
})

it('keeps the ferry terminal streets, the trams and the island shore',()=>{
  const map = JSON.parse(read('katajanokka-v1.json'))
  for (const name of ['Katajanokanlaituri','Katajanokan terminaali','Pohjoisranta','Kanavakatu']) expect(map.roads.some(r => r.name === name)).toBe(true)
  expect(map.tram.length).toBeGreaterThan(40)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(20)
  const report = JSON.parse(read('katajanokka-v1-report.json'))
  expect(map.roads.filter(r => !r.limit).map(r => r.id).sort()).toEqual([...report.missingLimit].sort())
  expect(area.smallLevels).toBe(60)
  const land = JSON.parse(read('katajanokka-landscape-v1.json'))
  expect(land.areas.filter(a => a.id.startsWith('sea')).length).toBeGreaterThan(10)
  expect(land.coast.length).toBeGreaterThan(0)
})
