import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { importArea, importDetails, importLandscape, importParts, readAreas } from '../scripts/import-helsinki.mjs'

// Kallio–Hakaniemi (backlog B-82): one-way streets, trams and cyclists, from one dated API response.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const unpack = name => JSON.parse(gunzipSync(read(name)))
const area = readAreas().find(a => a.id === 'kallio-hakaniemi')

it('rebuilds the Kallio–Hakaniemi network, landscape, details and parts byte for byte',()=>{
  expect(area.version).toBe('kallio-hakaniemi-v1')
  for (const pinned of [area.landscape,area.details,area.parts]) expect(pinned.responseSha256).toBe(area.responseSha256)
  const check = (version,{map,report}) => {
    expect(JSON.stringify(map)+'\n').toBe(read(version+'.json').toString())
    expect(JSON.stringify(report,null,1)+'\n').toBe(read(version+'-report.json').toString())
    return map
  }
  const source = unpack('kallio-hakaniemi-v1.osm.json.gz')
  expect(source.bounds).toEqual(area.bounds)
  const network = check('kallio-hakaniemi-v1',importArea(source,'kallio-hakaniemi-v1',JSON.parse(read('kallio-hakaniemi-v1-overrides.json'))))
  const land = check('kallio-hakaniemi-landscape-v1',importLandscape(unpack('kallio-hakaniemi-landscape-v1.osm.json.gz'),'kallio-hakaniemi-landscape-v1'))
  check('kallio-hakaniemi-details-v1',importDetails(unpack('kallio-hakaniemi-details-v1.osm.json.gz'),'kallio-hakaniemi-details-v1'))
  check('kallio-hakaniemi-parts-v1',importParts(unpack('kallio-hakaniemi-parts-v1.osm.json.gz'),'kallio-hakaniemi-parts-v1',network))
  expect(land.origin).toEqual(network.origin)
})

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
