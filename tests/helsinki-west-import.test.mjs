import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Facts about the western areas (backlog B-108, B-114, B-115, B-120, B-122, B-130).
// tests/helsinki-areas.test.mjs checks the pins and rebuilds.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name+'.json',import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds
const roads = (id,name) => read(id+'-v1').roads.filter(r => r.name === name)
const limits = list => new Set(list.map(r => r.limit))

it('continues Kehä I west from the first Kehä I area',()=>{
  expect(bounds('keha-i-west').maxlon).toBe(bounds('keha-i').minlon)
  const ring = roads('keha-i-west','Kehä I')
  expect(ring.length).toBeGreaterThan(50)
  expect(limits(ring)).toContain('80')
  expect(ring.every(r => r.forward.lanes >= 3)).toBe(true)
})

it('keeps the Haaga roundabout with several lanes and its light rail',()=>{
  const ring = roads('ruskeasuo-haaga','Haagan liikenneympyrä')
  expect(ring.length).toBeGreaterThan(5)
  expect(ring.every(r => r.roundabout && !r.backward && r.forward.lanes >= 2)).toBe(true)
  expect(read('ruskeasuo-haaga-v1').tram.length).toBeGreaterThan(0)
})

it('keeps the motorways out of the city with their limits',()=>{
  expect(limits(roads('lauttasaari','Länsiväylä'))).toEqual(new Set(['80']))
  expect(roads('lauttasaari','Länsiväylä').some(r => r.forward.bus)).toBe(true)
  expect(limits(roads('pitajanmaki','Turunväylä'))).toEqual(new Set(['60','80','100']))
  expect(limits(roads('malminkartano-hakuninmaa','Hämeenlinnanväylä'))).toEqual(new Set(['80']))
})

it('has the sea around Lauttasaari and Kuusisaari',()=>{
  for (const id of ['lauttasaari','munkkiniemi']) {
    const land = read(id+'-landscape-v1')
    expect(land.areas.some(a => a.id.startsWith('sea')),id).toBe(true)
    expect(land.coast.length,id).toBeGreaterThan(0)
  }
})
