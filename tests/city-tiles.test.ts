import { describe, expect, it } from 'vitest'
import kamppi from '../data/osm/kamppi-v1.json'
import { buildingHeight, clearCorridor, groundLevels, partitionDistrict, tileOf, tilesAround, withDetails } from '../src/content/city-tiles'

it('splits roads per tile, keeps each building once and finds nearby tiles nearest first', () => {
  const map = {
    nodes: {1: [10, 10], 2: [300, 10], 3: [310, 20], 4: [20, 20]},
    roads: [{id: 7, nodes: [1, 4, 2, 3]}],
    tram: [],
    buildings: [{id: 'w1', outer: [[[260, 5], [270, 5], [270, 15], [260, 15], [260, 5]]]}],
  }
  const tiles = partitionDistrict(map)
  expect([...tiles.keys()].sort()).toEqual(['0,0', '1,0'])
  // The segment 4→2 crosses the tile edge, so both tiles hold it; 1→4 stays one polyline with it.
  expect(tiles.get('0,0')!.roads.map(r => r.nodes)).toEqual([[1, 4, 2]])
  expect(tiles.get('1,0')!.roads.map(r => r.nodes)).toEqual([[4, 2, 3]])
  expect(tiles.get('1,0')!.buildings.map(b => b.id)).toEqual(['w1'])
  expect(tileOf(-1, 249)).toEqual([-1, 0])
  expect(tilesAround(10, 10, 100)).toEqual(['0,0', '-1,0', '0,-1', '-1,-1'])
  expect(tilesAround(125, 125, 100)).toEqual(['0,0'])
  expect(buildingHeight({height: 24})).toBe(24)
  expect(buildingHeight({levels: 5})).toBeCloseTo(17.2)
  expect(buildingHeight({})).toBeCloseTo(20.4)
})

it('covers every Kamppi road segment and building in tiles of 250 m', () => {
  const tiles = [...partitionDistrict(kamppi).values()]
  expect(tiles.length).toBeGreaterThan(6)
  expect(tiles.length).toBeLessThan(30)
  expect(tiles.reduce((n, t) => n + t.buildings.length, 0)).toBe(kamppi.buildings.length)
  expect(tiles.reduce((n, t) => n + t.stops.length, 0)).toBe(kamppi.stops.length)
  const segments = new Set(tiles.flatMap(t => t.roads.flatMap(r => r.nodes.slice(1).map((n, i) => r.id + ':' + r.nodes[i] + '>' + n))))
  for (const road of kamppi.roads) for (let i = 1; i < road.nodes.length; i++)
    expect(segments.has(road.id + ':' + road.nodes[i - 1] + '>' + road.nodes[i])).toBe(true)
})

it('puts each Kamppi tree, green area and pool in exactly one tile', async () => {
  const landscape = (await import('../data/osm/kamppi-landscape-v1.json')).default
  const tiles = [...partitionDistrict({...kamppi, ...landscape}).values()]
  expect(tiles.reduce((n, t) => n + t.trees.length, 0)).toBe(landscape.trees.length)
  expect(tiles.reduce((n, t) => n + t.areas.length, 0)).toBe(landscape.areas.length)
  for (const tile of tiles) for (const tree of tile.trees)
    expect(tileOf(tree.point[0], tree.point[1])).toEqual([tile.col, tile.row])
})

describe('clearCorridor', () => {
  it('drops trees and areas on a modelled street and keeps the rest', () => {
    const map = {nodes: {}, roads: [], tram: [], buildings: [],
      trees: [{point: [0, 3]}, {point: [0, 30]}],
      areas: [
        {id: 'verge', outer: [[[-5, 4], [5, 4], [5, 8], [-5, 8]]]},
        {id: 'square', outer: [[[-50, -50], [50, -50], [50, 50], [-50, 50]]]},
        {id: 'park', outer: [[[-10, 40], [10, 40], [10, 60], [-10, 60]]]}]}
    const cleared = clearCorridor(map, [[[-20, 0], [20, 0]]], 6)
    expect(cleared.trees).toEqual([{point: [0, 30]}])
    expect(cleared.areas?.map(a => a.id)).toEqual(['park'])
  })

  it('drops footpaths, squares and benches near the drive and keeps the rest', () => {
    const map = {nodes: {}, roads: [], tram: [], buildings: [],
      paths: [{id: 1, points: [[-30, 4], [30, 4]]}, {id: 2, points: [[-30, 40], [30, 40]]}],
      squares: [{id: 'w1', outer: [[[-5, 2], [5, 2], [5, 6], [-5, 6]]]}],
      benches: [{point: [0, 2]}, {point: [0, 42]}]}
    const cleared = clearCorridor(map, [[[-20, 0], [20, 0]]], 6)
    expect(cleared.paths?.map(p => p.id)).toEqual([2])
    expect(cleared.squares).toEqual([])
    expect(cleared.benches).toEqual([{point: [0, 42]}])
  })
})

it('puts each Kamppi footpath, square and bench in one tile and gives buildings their roof tags', async () => {
  const details = (await import('../data/osm/kamppi-details-v1.json')).default
  const map = withDetails(kamppi, details)
  const tiles = [...partitionDistrict(map).values()]
  expect(tiles.reduce((n, t) => n + t.paths.length, 0)).toBe(details.paths.length)
  expect(tiles.reduce((n, t) => n + t.squares.length, 0)).toBe(details.squares.length)
  expect(tiles.reduce((n, t) => n + t.benches.length, 0)).toBe(details.benches.length)
  const roofed = map.buildings.filter(b => 'roof' in b)
  expect(roofed.length).toBe(Object.keys(details.roofs).length)
})

it('lifts a ground area above every area it overlaps, but not above its neighbours', () => {
  const box = (x: number, z: number, w: number, d: number) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]]
  const park = {outer: [box(0, 0, 100, 100)], inner: [box(60, 60, 30, 30)]}
  const beside = {outer: [box(100, 0, 50, 50)], inner: []}
  const across = {outer: [box(-10, 40, 120, 10)], inner: []}
  const lawn = {outer: [box(20, 42, 10, 5)], inner: []}
  const inHole = {outer: [box(65, 65, 10, 10)], inner: []}
  const levels = groundLevels([park, beside, across, lawn, inHole])
  expect([park, beside, across, lawn, inHole].map(area => levels.get(area))).toEqual([0, 0, 1, 2, 0])
})
