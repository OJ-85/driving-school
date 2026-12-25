import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { importArea, importDetails, importLandscape, importParts, readAreas } from '../scripts/import-helsinki.mjs'
import { regionIds } from '../src/content/helsinki-regions'
import { areas as views } from '../src/view/area-list'

// Checks every imported Helsinki area (backlog B-100). A new area needs no edit here;
// put facts about one area, such as its trams or bridges, in tests/helsinki-<id>-import.test.mjs.
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const areas = readAreas()

it('names each settings file after its area and gives every area a region',()=>{
  expect(readdirSync(new URL('areas/',dir)).filter(f => f.endsWith('.json')).sort()).toEqual(areas.map(a => a.id+'.json').sort())
  for (const area of areas) expect(regionIds,area.id).toContain(area.region)
})

it('lists every area with its own texts in the 3D view',()=>{
  // Kallio and Kamppi keep their street maps and drives.
  expect(views.map(v => v.id).sort()).toEqual(areas.filter(a => !a.base).map(a => a.id).sort())
  for (const language of ['fi','sv','en']) {
    const titles = views.map(v => v.title[language])
    expect(new Set(titles).size).toBe(titles.length)
    for (const view of views) for (const text of [view.title,view.scene,...(view.note ? [view.note] : [])]) expect(text[language],view.id).toBeTruthy()
  }
})

// Kallio has its own pipeline and tests.
describe.each(areas.filter(a => a.pipeline !== 'kallio').map(a => [a.id,a]))('%s',(id,area) => {
  const layers = [area,area.landscape,area.details,area.parts]

  it('pins its responses and packed sources',()=>{
    expect(layers.map(l => l.version.replace(/-v\d+$/,''))).toEqual([id,id+'-landscape',id+'-details',id+'-parts'])
    for (const layer of layers) {
      const packed = read(layer.version+'.osm.json.gz')
      expect(createHash('sha256').update(packed).digest('hex'),layer.version).toBe(layer.sourceSha256)
      expect(JSON.parse(gunzipSync(packed)).bounds).toEqual(area.bounds)
      if (!area.tiles) expect(layer.responseSha256).toMatch(/^[0-9a-f]{64}$/)
    }
    // Tiles share edges and together cover the box.
    if (area.tiles) {
      const size = ([w,s,e,n]) => (e-w)*(n-s), b = area.bounds
      const boxes = area.tiles.map(t => t.bbox.split(',').map(Number))
      expect(boxes.reduce((sum,box) => sum+size(box),0)).toBeCloseTo(size([b.minlon,b.minlat,b.maxlon,b.maxlat]),9)
      for (const tile of area.tiles) expect(tile.responseSha256).toMatch(/^[0-9a-f]{64}$/)
    }
  })

  it('rebuilds its network, landscape, details and parts byte for byte',()=>{
    const unpack = layer => JSON.parse(gunzipSync(read(layer.version+'.osm.json.gz')))
    // Compare strings with === first: a full diff of megabytes would hide the message.
    const check = (layer,{map,report}) => {
      expect(JSON.stringify(map)+'\n' === read(layer.version+'.json').toString(),layer.version+'.json').toBe(true)
      expect(JSON.stringify(report,null,1)+'\n').toBe(read(layer.version+'-report.json').toString())
      return map
    }
    const file = area.version+'-overrides.json'
    const overrides = existsSync(new URL(file,dir)) ? JSON.parse(read(file)) : undefined
    const network = check(area,importArea(unpack(area),area.version,overrides,{levelsByType:area.levelsByType,smallLevels:area.smallLevels,houseLevels:area.houseLevels}))
    const landscape = check(area.landscape,importLandscape(unpack(area.landscape),area.landscape.version))
    const details = check(area.details,importDetails(unpack(area.details),area.details.version))
    const parts = check(area.parts,importParts(unpack(area.parts),area.parts.version,network))
    for (const map of [landscape,details,parts]) expect(map.origin).toEqual(network.origin)
    // Every coordinate the map refers to is present.
    const ids = [...network.roads,...network.tram].flatMap(w => w.nodes).concat(network.controls.map(c => c.id))
    expect(ids.every(node => network.nodes[node])).toBe(true)
    // Roads without a posted limit are listed for the driving work.
    const report = JSON.parse(read(area.version+'-report.json'))
    expect(network.roads.filter(r => !r.limit).map(r => r.id).sort()).toEqual([...report.missingLimit].sort())
    // The browser check and the picker open on streets that exist.
    const names = new Set(network.roads.map(r => r.name))
    const view = views.find(v => v.id === id)
    if (view) for (const street of [view.street,...area.streets]) expect(names,id).toContain(street)
  },60_000)
})
