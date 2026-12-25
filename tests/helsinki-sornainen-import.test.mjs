import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Sörnäinen–Kalasatama and the start of Itäväylä (backlog B-99), from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const area = readAreas().find(a => a.id === 'sornainen')

it('borders Kallio–Hakaniemi on the east',()=>{
  const hakaniemi = readAreas().find(a => a.id === 'kallio-hakaniemi').bounds
  expect(area.bounds.minlon).toBe(hakaniemi.maxlon)
})

it('keeps Itäväylä as a multi-lane road and the Sörnäinen arterials',()=>{
  const map = JSON.parse(read('sornainen-v1.json'))
  const itavayla = map.roads.filter(r => r.name === 'Itäväylä')
  expect(itavayla.length).toBeGreaterThan(5)
  expect(itavayla.some(r => r.limit === '70')).toBe(true)
  expect(itavayla.every(r => (r.forward?.lanes ?? 0) >= 2 || (r.backward?.lanes ?? 0) >= 2)).toBe(true)
  for (const name of ['Sörnäisten rantatie','Hermannin rantatie','Hämeentie','Kulosaarensilta']) expect(map.roads.some(r => r.name === name)).toBe(true)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(30)
  expect(map.roads.some(r => r.forward?.turn)).toBe(true)
  const report = JSON.parse(read('sornainen-v1-report.json'))
  expect(map.roads.filter(r => !r.limit).map(r => r.id).sort()).toEqual([...report.missingLimit].sort())
  expect(area.smallLevels).toBe(60)
  const land = JSON.parse(read('sornainen-landscape-v1.json'))
  expect(land.areas.some(a => a.id.startsWith('sea'))).toBe(true)
  expect(land.coast.length).toBeGreaterThan(0)
})
