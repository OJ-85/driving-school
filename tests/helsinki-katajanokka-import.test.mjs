import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { importArea, importDetails, importLandscape, importParts, readAreas } from '../scripts/import-helsinki.mjs'

// Katajanokka and its ferry terminal (backlog B-98), from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const unpack = name => JSON.parse(gunzipSync(read(name)))
const area = readAreas().find(a => a.id === 'katajanokka')

it('rebuilds the Katajanokka network, landscape, details and parts byte for byte',()=>{
  expect(area.version).toBe('katajanokka-v1')
  for (const pinned of [area.landscape,area.details,area.parts]) expect(pinned.responseSha256).toBe(area.responseSha256)
  const check = (version,{map,report}) => {
    expect(JSON.stringify(map)+'\n').toBe(read(version+'.json').toString())
    expect(JSON.stringify(report,null,1)+'\n').toBe(read(version+'-report.json').toString())
    return map
  }
  const source = unpack('katajanokka-v1.osm.json.gz')
  expect(source.bounds).toEqual(area.bounds)
  const network = check('katajanokka-v1',importArea(source,'katajanokka-v1',undefined,{levelsByType:area.levelsByType,smallLevels:area.smallLevels}))
  const land = check('katajanokka-landscape-v1',importLandscape(unpack('katajanokka-landscape-v1.osm.json.gz'),'katajanokka-landscape-v1'))
  check('katajanokka-details-v1',importDetails(unpack('katajanokka-details-v1.osm.json.gz'),'katajanokka-details-v1'))
  check('katajanokka-parts-v1',importParts(unpack('katajanokka-parts-v1.osm.json.gz'),'katajanokka-parts-v1',network))
  expect(land.origin).toEqual(network.origin)
})

it('borders Keskusta on the west',()=>{
  const keskusta = readAreas().find(a => a.id === 'keskusta').bounds
  expect(area.bounds.minlon).toBe(keskusta.maxlon)
})

it('keeps the ferry terminal streets, the trams and the island shore',()=>{
  const map = JSON.parse(read('katajanokka-v1.json'))
  for (const name of ['Katajanokanlaituri','Katajanokan terminaali','Pohjoisranta','Kanavakatu']) expect(map.roads.some(r => r.name === name)).toBe(true)
  expect(map.tram.length).toBeGreaterThan(40)
  expect(map.controls.filter(c => c.kind === 'signals').length).toBeGreaterThan(20)
  const report = JSON.parse(read('katajanokka-v1-report.json'))
  expect(map.roads.filter(r => !r.limit).map(r => r.id).sort()).toEqual([...report.missingLimit].sort())
  expect(area.smallLevels).toBe(60)
  const land = JSON.parse(read('katajanokka-landscape-v1.json'))
  expect(land.areas.filter(a => a.id.startsWith('sea')).length).toBeGreaterThan(10)
  expect(land.coast.length).toBeGreaterThan(0)
})
