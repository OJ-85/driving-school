import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Roihuvuori, Tammisalo and Marjaniemi (backlog B-132).
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds

it('fills the box between Herttoniemi, Itäkeskus and Laajasalo',()=>{
  const box = bounds('roihuvuori-marjaniemi')
  expect(box.minlon).toBe(bounds('kulosaari-herttoniemi').maxlon)
  expect(box.maxlat).toBe(bounds('itakeskus').minlat)
  expect(box.minlat).toBe(bounds('laajasalo').maxlat)
})

it('is residential streets by the sea',()=>{
  const map = read('roihuvuori-marjaniemi-v1.json')
  for (const name of ['Roihuvuorentie','Tammisalontie','Marjaniementie']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  expect(map.roads.every(r => !r.limit || Number(r.limit) <= 40)).toBe(true)
  expect(read('roihuvuori-marjaniemi-landscape-v1.json').areas.some(a => a.id.startsWith('sea'))).toBe(true)
})
