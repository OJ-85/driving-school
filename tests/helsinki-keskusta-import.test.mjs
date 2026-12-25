import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { importArea, importDetails, importLandscape, importParts, readAreas } from '../scripts/import-helsinki.mjs'

// Keskusta: Kluuvi, Kaartinkaupunki, Kauppatori and Eteläsatama (backlog B-97), from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const unpack = name => JSON.parse(gunzipSync(read(name)))
const area = readAreas().find(a => a.id === 'keskusta')

it('rebuilds the Keskusta network, landscape, details and parts byte for byte',()=>{
  expect(area.version).toBe('keskusta-v1')
  for (const pinned of [area.landscape,area.details,area.parts]) expect(pinned.responseSha256).toBe(area.responseSha256)
  const check = (version,{map,report}) => {
    expect(JSON.stringify(map)+'\n').toBe(read(version+'.json').toString())
    expect(JSON.stringify(report,null,1)+'\n').toBe(read(version+'-report.json').toString())
    return map
  }
  const source = unpack('keskusta-v1.osm.json.gz')
  expect(source.bounds).toEqual(area.bounds)
  const network = check('keskusta-v1',importArea(source,'keskusta-v1',undefined,{levelsByType:area.levelsByType,smallLevels:area.smallLevels}))
  const land = check('keskusta-landscape-v1',importLandscape(unpack('keskusta-landscape-v1.osm.json.gz'),'keskusta-landscape-v1'))
  check('keskusta-details-v1',importDetails(unpack('keskusta-details-v1.osm.json.gz'),'keskusta-details-v1'))
  check('keskusta-parts-v1',importParts(unpack('keskusta-parts-v1.osm.json.gz'),'keskusta-parts-v1',network))
  expect(land.origin).toEqual(network.origin)
})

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
