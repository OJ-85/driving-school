import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Kallio–Hakaniemi (backlog B-82): one-way streets, trams and cyclists, from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))

it('keeps the trams, one-way streets and the Hakaniemi shore',()=>{
  const map = JSON.parse(read('kallio-hakaniemi-v1.json'))
  expect(map.tram.length).toBeGreaterThan(50)
  expect(map.roads.filter(r => r.name === 'Helsinginkatu').some(r => r.direction)).toBe(true)
  expect(map.roads.some(r => r.forward?.turn)).toBe(true)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(30)
  // Every road has a limit: the one unnamed living street gets the statutory 20 km/h.
  expect(map.roads.every(r => r.limit)).toBe(true)
  const land = JSON.parse(read('kallio-hakaniemi-landscape-v1.json'))
  expect(land.areas.some(a => a.id.startsWith('sea'))).toBe(true)
  expect(land.coast.length).toBeGreaterThan(0)
})
