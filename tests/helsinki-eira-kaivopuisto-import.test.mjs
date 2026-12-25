import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readAreas } from '../scripts/import-helsinki.mjs'

// Eira, Kaivopuisto and the Hernesaari shore (backlog B-123), from one dated API response.
const read = name => JSON.parse(readFileSync(new URL('../data/osm/'+name,import.meta.url)))
const bounds = id => readAreas().find(a => a.id === id).bounds
const map = read('eira-kaivopuisto-v1.json')

it('borders Punavuori and Keskusta on the south',()=>{
  expect(bounds('eira-kaivopuisto').maxlat).toBe(bounds('punavuori').minlat)
  expect(bounds('eira-kaivopuisto').maxlat).toBe(bounds('keskusta').minlat)
})

it('keeps the seaside streets, the sea and the islands',()=>{
  for (const name of ['Merisatamanranta','Ehrenströmintie','Eiranranta','Hernesaarenranta']) expect(map.roads.some(r => r.name === name),name).toBe(true)
  const report = read('eira-kaivopuisto-landscape-v1-report.json')
  expect(report.sea).toBeGreaterThan(20)
  expect(report.islands).toBeGreaterThan(5)
})

it('keeps the untagged seaside café at one storey',()=>{
  expect(map.buildings.find(b => b.id === 'w123825329').levels).toBe(1)
})
