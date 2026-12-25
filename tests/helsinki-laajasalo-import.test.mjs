import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Laajasalo and Kruunuvuorenranta (backlog B-119).
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('has the Kruunusillat tram line and its stops',()=>{
  const map = read('laajasalo-v1.json')
  expect(map.tram.length).toBeGreaterThan(50)
  const stops = map.stops.filter(s => s.kind === 'tram').map(s => s.name)
  for (const name of ['Kruunuvuori','Haakoninlahdenpuisto','Yliskylän keskusta']) expect(stops).toContain(name)
})

it('is an island joined to Herttoniemi in the north',()=>{
  expect(bounds('laajasalo').maxlat).toBe(bounds('kulosaari-herttoniemi').minlat)
  const land = read('laajasalo-landscape-v1.json')
  expect(land.areas.some(a => a.id.startsWith('sea'))).toBe(true)
  expect(land.coast.length).toBeGreaterThan(20)
  const living = read('laajasalo-v1.json').roads.filter(r => r.highway === 'living_street')
  expect(living.every(r => r.limit)).toBe(true)
})
