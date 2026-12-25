import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Facts about the inner north areas (backlog B-104, B-105, B-106, B-111, B-113).
// tests/helsinki-areas.test.mjs checks what every area has in common.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url),'utf8'))
const bounds = id => readAreas().find(a => a.id === id).bounds
const named = (map,name) => map.roads.filter(r => r.name === name)
const signals = map => map.controls.filter(c => c.kind === 'signals').length
const hasSea = id => read(id+'-landscape-v1.json').areas.some(a => String(a.id).startsWith('sea'))

it('joins the inner north areas edge to edge',()=>{
  expect(bounds('pasila').minlat).toBe(bounds('alppila-vallila').maxlat)
  expect(bounds('alppila-vallila').minlon).toBe(bounds('taka-toolo-meilahti').maxlon)
  expect(bounds('kapyla-koskela').minlat).toBe(bounds('pasila').maxlat)
  expect(bounds('kapyla-koskela').minlat).toBe(bounds('kumpula-arabia').maxlat)
  expect(bounds('kumpula-arabia').minlon).toBe(bounds('pasila').maxlon)
  expect(bounds('kumpula-arabia').minlat).toBe(bounds('sornainen').maxlat)
})

it('keeps the lanes, trams and signals of Alppila and Vallila',()=>{
  const map = read('alppila-vallila-v1.json')
  for (const name of ['Sturenkatu','Teollisuuskatu']) expect(named(map,name).some(r => (r.forward?.lanes ?? 0) >= 2)).toBe(true)
  expect(map.roads.some(r => r.forward?.tram || r.backward?.tram)).toBe(true)
  expect(map.roads.some(r => r.forward?.bus || r.backward?.bus)).toBe(true)
  expect(signals(map)).toBeGreaterThan(60)
})

it('leaves out the closed carriageway of Mäkelänkatu and lists its unclear lanes',()=>{
  // Roadworks on 25 December 2026: one carriageway is closed, the other carries both directions.
  const works = named(read('alppila-vallila-v1.json'),'Mäkelänkatu')
  const unclear = new Set(read('alppila-vallila-v1-report.json').laneIssues.map(i => i.way))
  const twoWay = works.filter(r => r.direction === 0 && r.forward.lanes + r.backward.lanes === 3)
  expect(twoWay.length).toBeGreaterThan(0)
  expect(twoWay.every(r => unclear.has(r.id))).toBe(true)
})

it('keeps Mannerheimintie, its turn lanes and the shore in Taka-Töölö and Meilahti',()=>{
  const map = read('taka-toolo-meilahti-v1.json')
  expect(named(map,'Mannerheimintie').some(r => r.forward?.turn)).toBe(true)
  expect(map.tram.length).toBeGreaterThan(100)
  expect(signals(map)).toBeGreaterThan(100)
  expect(hasSea('taka-toolo-meilahti')).toBe(true)
})

it('keeps Hakamäentie at 60 km/h and the building parts of Pasila',()=>{
  const map = read('pasila-v1.json')
  expect(named(map,'Hakamäentie').some(r => r.limit === '60')).toBe(true)
  for (const name of ['Veturitie','Ratapihantie','Pasilansilta']) expect(named(map,name).length).toBeGreaterThan(0)
  expect(read('pasila-parts-v1.json').parts.length).toBeGreaterThan(200)
})

it('starts two motorways in Käpylä and Koskela',()=>{
  const map = read('kapyla-koskela-v1.json')
  for (const name of ['Tuusulanväylä','Lahdenväylä']) expect(named(map,name).some(r => Number(r.limit) >= 80),name).toBe(true)
})

it('keeps the Hämeentie trams and the Arabianranta shore',()=>{
  const map = read('kumpula-arabia-v1.json')
  expect(map.tram.length).toBeGreaterThan(30)
  for (const name of ['Hämeentie','Kustaa Vaasan tie','Hermannin rantatie']) expect(named(map,name).length).toBeGreaterThan(10)
  expect(hasSea('kumpula-arabia')).toBe(true)
})
