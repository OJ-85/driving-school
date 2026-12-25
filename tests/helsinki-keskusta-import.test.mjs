import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Keskusta: Kluuvi, Kaartinkaupunki, Kauppatori and Eteläsatama (backlog B-97), from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const area = readAreas().find(a => a.id === 'keskusta')

it('borders Kamppi and Hakaniemi without a gap',()=>{
  const byId = Object.fromEntries(readAreas().map(a => [a.id,a.bounds]))
  expect(area.bounds.minlon).toBe(byId.kamppi.maxlon)
  expect(area.bounds.maxlat).toBe(byId['kallio-hakaniemi'].minlat)
})

it('keeps the trams, the one-way Esplanadi pair and the harbour shore',()=>{
  const map = JSON.parse(read('keskusta-v1.json'))
  expect(map.tram.length).toBeGreaterThan(150)
  for (const name of ['Pohjoisesplanadi','Eteläesplanadi']) expect(map.roads.filter(r => r.name === name).every(r => r.direction)).toBe(true)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(50)
  // Roads without a posted limit are listed for the driving work.
  const report = JSON.parse(read('keskusta-v1-report.json'))
  expect(map.roads.filter(r => !r.limit).map(r => r.id).sort()).toEqual([...report.missingLimit].sort())
  expect(map.buildings.length).toBeGreaterThan(700)
  // Untagged kiosks, toilets, pavilions and canopies are one storey, not six.
  expect(area.smallLevels).toBe(60)
  expect(report.levelsByType + report.smallLevels).toBeGreaterThan(100)
  const land = JSON.parse(read('keskusta-landscape-v1.json'))
  expect(land.areas.some(a => a.id.startsWith('sea'))).toBe(true)
  expect(land.coast.length).toBeGreaterThan(0)
})
