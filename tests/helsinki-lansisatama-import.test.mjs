import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { clipLine, coastChains, importArea, importDetails, importLandscape, laneProfile, readAreas, seaPieces, seaRings, seaTile } from '../scripts/import-helsinki.mjs'
import { partitionDistrict, tileOf } from '../src/content/city-tiles'

// Länsisatama–Jätkäsaari, Ruoholahti and Länsiväylä to the Lauttasaari bridge (backlog B-82).
const dir = new URL('../data/osm/', import.meta.url)
const read = name => readFileSync(new URL(name,dir))
const unpack = name => JSON.parse(gunzipSync(read(name)))
const area = readAreas().find(a => a.id === 'lansisatama')
const network = unpack('lansisatama-v1.osm.json.gz')
const landscape = unpack('lansisatama-landscape-v1.osm.json.gz')
const details = unpack('lansisatama-details-v1.osm.json.gz')

it('rebuilds the Länsisatama network, landscape and details byte for byte from one dated API response',()=>{
  expect(area.version).toBe('lansisatama-v1')
  for (const pinned of [area,area.landscape,area.details]) expect(pinned.responseSha256).toBe(area.responseSha256)
  for (const source of [network,landscape,details]) expect(source.bounds).toEqual(area.bounds)
  const overrides = JSON.parse(read('lansisatama-v1-overrides.json'))
  const built = importArea(structuredClone(network),'lansisatama-v1',overrides)
  expect(JSON.stringify(built.map)+'\n').toBe(read('lansisatama-v1.json').toString())
  expect(JSON.stringify(built.report,null,1)+'\n').toBe(read('lansisatama-v1-report.json').toString())
  const land = importLandscape(structuredClone(landscape),'lansisatama-landscape-v1')
  expect(JSON.stringify(land.map)+'\n').toBe(read('lansisatama-landscape-v1.json').toString())
  expect(JSON.stringify(land.report,null,1)+'\n').toBe(read('lansisatama-landscape-v1-report.json').toString())
  const extra = importDetails(structuredClone(details),'lansisatama-details-v1')
  expect(JSON.stringify(extra.map)+'\n').toBe(read('lansisatama-details-v1.json').toString())
  expect(land.map.origin).toEqual(built.map.origin)
  expect(extra.map.origin).toEqual(built.map.origin)
})

it('keeps Länsiväylä as a one-way motorway pair and the bridges to Lauttasaari',()=>{
  const map = JSON.parse(read('lansisatama-v1.json'))
  const motorway = map.roads.filter(r => r.name === 'Länsiväylä' && r.highway === 'motorway')
  expect(motorway.length).toBeGreaterThan(10)
  expect(motorway.every(r => r.direction === 1 || r.direction === -1)).toBe(true)
  expect(map.roads.some(r => r.highway === 'motorway_link')).toBe(true)
  expect(map.roads.filter(r => r.name === 'Lauttasaaren silta').every(r => r.bridge)).toBe(true)
  expect(laneProfile({highway:'motorway',lanes:'3'})).toMatchObject({direction:1,forward:{lanes:3},backward:null})
  // Lapinrinne is a living street: the law sets its 20 km/h limit (overrides file).
  expect(map.roads.filter(r => r.name === 'Lapinrinne' && r.highway === 'living_street').every(r => r.limit === '20')).toBe(true)
  expect(map.tram.length).toBeGreaterThan(50)
})

it('builds the sea from the coastline, cut into the 250 m view tiles',()=>{
  const map = JSON.parse(read('lansisatama-landscape-v1.json'))
  const sea = map.areas.filter(a => a.id.startsWith('sea'))
  expect(sea.length).toBeGreaterThan(30)
  expect(map.coast.length).toBeGreaterThan(5)
  expect(seaTile).toBe(250)
  // Each piece lies within one tile and starts in it, so the tile that owns it draws all of it.
  for (const piece of sea) {
    const [c,r] = tileOf(piece.outer[0][0][0],piece.outer[0][0][1])
    for (const [x,z] of piece.outer[0]) {
      expect(x).toBeGreaterThanOrEqual(c*250-0.01); expect(x).toBeLessThanOrEqual((c+1)*250+0.01)
      expect(z).toBeGreaterThanOrEqual(r*250-0.01); expect(z).toBeLessThanOrEqual((r+1)*250+0.01)
    }
  }
  const network = JSON.parse(read('lansisatama-v1.json'))
  const wet = ([x,z]) => sea.some(a => {
    let inside = false
    const ring = a.outer[0]
    for (let i = 0, j = ring.length-1; i < ring.length; j = i++)
      if ((ring[i][1] > z) !== (ring[j][1] > z) && x < (ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) inside = !inside
    return inside
  })
  const middle = road => network.nodes[road.nodes[Math.floor(road.nodes.length/2)]]
  // The Lauttasaari bridge crosses water; the streets of Jätkäsaari stay on land except on their bridges.
  expect(network.roads.filter(r => r.name === 'Lauttasaaren silta').some(r => wet(middle(r)))).toBe(true)
  for (const name of ['Tyynenmerenkatu','Atlantinkatu','Porkkalankatu'])
    expect(network.roads.filter(r => r.name === name && !r.bridge).some(r => wet(middle(r)))).toBe(false)
  // The shoreline is split per tile segment by the view, so no tile misses its quay.
  const tiles = partitionDistrict({nodes:{},roads:[],tram:[],buildings:[],coast:map.coast})
  const pieces = [...tiles.values()].flatMap(t => t.coast)
  expect(pieces.reduce((n,l) => n+l.points.length-1,0)).toBeGreaterThanOrEqual(map.coast.reduce((n,l) => n+l.points.length-1,0))
})

it('closes the sea along the box edge on the water side of the coastline',()=>{
  const box = {minx:0,maxx:100,minz:0,maxz:100}
  // A shore running east across the middle: the land (left of travel) is north, the sea south.
  const runs = clipLine([[-20,50],[50,40],[120,50]],box)
  expect(runs).toEqual([[[0,47.14],[50,40],[100,47.14]]])
  const [ring] = seaRings(runs,box)
  expect(ring).toEqual([[0,47.14],[50,40],[100,47.14],[100,100],[0,100],[0,47.14]])
  // A bay: the coast comes in through the north edge and leaves through it again further west.
  const [bay] = seaRings(clipLine([[70,-10],[70,60],[30,60],[30,-10]],box),box)
  expect(bay).toEqual([[70,0],[70,60],[30,60],[30,0],[70,0]])
  // Chains follow the ways end to start, and an islet stays a closed ring.
  const chains = coastChains([{id:2,nodes:[3,4]},{id:1,nodes:[1,2,3]},{id:9,nodes:[7,8,9,7]}])
  expect(chains).toEqual([{ids:[1,2],nodes:[1,2,3,4],closed:false},{ids:[9],nodes:[7,8,9,7],closed:true}])
  const pieces = seaPieces([[[0,0],[300,0],[300,100],[0,100],[0,0]]],[[[10,10],[20,10],[20,20],[10,10]]])
  expect(pieces.map(p => p.id)).toEqual(['sea0:0,0','sea0:1,0'])
  expect(pieces[0].inner).toHaveLength(1)
})
