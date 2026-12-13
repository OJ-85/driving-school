import { expect, it } from 'vitest'
import { pitched, pitchedRoof, roofRise } from '../src/view/city-roofs'

// Pitched roofs from OSM roof tags (backlog B-68): a 20 × 10 m box with its long side along X.
const box = [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]]
const heights = (list: number[]) => list.filter((_, i) => i % 3 === 1)
const area = (list: number[]) => {
  let sum = 0
  for (let i = 0; i < list.length; i += 9) {
    const [ax, , az, bx, , bz, cx, , cz] = list.slice(i, i + 9)
    sum += Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2
  }
  return sum
}
/** Area of upright wall triangles (a gable has no area seen from above). */
const wall = (list: number[]) => {
  let sum = 0
  for (let i = 0; i < list.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = list.slice(i, i + 9)
    const u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az]
    sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
  }
  return sum
}

it('builds a gabled roof with its ridge along the long side and filled gable ends', () => {
  const {rise, roofs, gables} = pitchedRoof(box, {shape: 'gabled', height: 4})
  expect(rise).toBe(4)
  // The roof covers the footprint seen from above, rising from the eaves to the ridge.
  expect(area(roofs)).toBeCloseTo(200)
  expect(Math.max(...heights(roofs))).toBeCloseTo(4)
  expect(Math.min(...heights(roofs))).toBeCloseTo(0)
  for (let i = 0; i < roofs.length; i += 3) expect(roofs[i + 1]).toBeCloseTo(4 * (1 - Math.abs(roofs[i + 2] - 5) / 5))
  // Two triangular gable ends of 10 m × 4 m on the short walls (as two half-wall quads each).
  expect(wall(gables)).toBeCloseTo(40)
})

it('hips, pyramids, skillions and domes', () => {
  const hipped = pitchedRoof(box, {shape: 'hipped', height: 4})
  expect(area(hipped.roofs)).toBeCloseTo(200)
  expect(wall(hipped.gables)).toBeCloseTo(0)
  const pyramid = pitchedRoof(box, {shape: 'pyramidal', height: 5})
  expect(Math.max(...heights(pyramid.roofs))).toBeCloseTo(5)
  expect(area(pyramid.roofs)).toBeCloseTo(200)
  // A skillion facing south (+Z) is high at the north wall.
  const skillion = pitchedRoof(box, {shape: 'skillion', height: 2, direction: 180})
  for (let i = 0; i < skillion.roofs.length; i += 3) expect(skillion.roofs[i + 1]).toBeCloseTo(2 * (1 - skillion.roofs[i + 2] / 10))
  expect(area(pitchedRoof(box, {shape: 'dome'}).roofs)).toBeCloseTo(200)
  // Across: the ridge runs along the short side.
  const across = pitchedRoof(box, {shape: 'gabled', height: 4, across: true})
  for (let i = 0; i < across.roofs.length; i += 3) expect(across.roofs[i + 1]).toBeCloseTo(4 * (1 - Math.abs(across.roofs[i] - 10) / 10))
})

it('reads the rise from tags or the span and leaves flat roofs alone', () => {
  expect(roofRise({shape: 'gabled', levels: 1}, box)).toBeCloseTo(2.8)
  expect(roofRise({shape: 'gabled'}, box)).toBeCloseTo(3.5)
  expect(pitched({shape: 'flat'})).toBe(false)
  expect(pitched({shape: 'many'})).toBe(false)
  expect(pitched(undefined)).toBe(false)
  expect(pitched({shape: 'gambrel'})).toBe(true)
})

it('roofs an L-shaped footprint without gaps', () => {
  const l = [[0, 0], [20, 0], [20, 8], [8, 8], [8, 20], [0, 20], [0, 0]]
  expect(area(pitchedRoof(l, {shape: 'gabled'}).roofs)).toBeCloseTo(20 * 8 + 8 * 12)
  expect(area(pitchedRoof(l, {shape: 'hipped'}).roofs)).toBeCloseTo(20 * 8 + 8 * 12)
})

it('winds roof triangles to face up', () => {
  const {roofs} = pitchedRoof(box, {shape: 'hipped', height: 4})
  for (let i = 0; i < roofs.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = roofs.slice(i, i + 9)
    // three.js face normal: (c − b) × (a − b)
    const cb = [cx - bx, cy - by, cz - bz], ab = [ax - bx, ay - by, az - bz]
    expect(cb[2] * ab[0] - cb[0] * ab[2]).toBeGreaterThan(0)
  }
})
