import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Kulosaari, Herttoniemi and Itäväylä (backlog B-107).
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('continues Itäväylä east from Sörnäinen–Kalasatama',()=>{
  expect(bounds('kulosaari-herttoniemi').minlon).toBe(bounds('sornainen').maxlon)
  const map = read('kulosaari-herttoniemi-v1.json')
  const itavayla = map.roads.filter(r => r.name === 'Itäväylä')
  expect(itavayla.length).toBeGreaterThan(20)
  expect(new Set(itavayla.map(r => r.limit))).toEqual(new Set(['70','80']))
  for (const name of ['Kulosaarentie','Laajasalontie','Hiihtomäentie']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(40)
})

it('gives its living streets the legal limit and keeps the sea',()=>{
  const living = read('kulosaari-herttoniemi-v1.json').roads.filter(r => r.highway === 'living_street')
  expect(living.length).toBeGreaterThan(0)
  expect(living.every(r => r.limit === '20')).toBe(true)
  expect(read('kulosaari-herttoniemi-landscape-v1.json').areas.some(a => a.id.startsWith('sea'))).toBe(true)
})
