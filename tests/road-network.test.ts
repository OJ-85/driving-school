import { beforeAll, expect, it, vi } from 'vitest'
import type original from '../src/content/junctions.json'
import { junctionFile, junctionNetwork, readRoadScenarios } from '../src/content/road-scenarios'
import { approachMarkings, containsLanePoint, yieldsTo } from '../src/content/road-network'
import { neutral, start, step } from '../src/sim/intersection'
import { prepareCollisions } from '../src/sim/collisions'
import { startCycleTurn, stepCycleTurn, cycleTurn } from '../src/sim/cycle-turn'
import { leftTurn, startLeftTurn, stepLeftTurn } from '../src/sim/left-turn'
import { debugNetwork } from '../src/view/debug-network'

// Change the content file seen by the normal scenario loader, simulation and map.
vi.mock('../src/content/junctions.json', async load => {
  const { default: file } = await load<{ default: typeof original }>()
  const changed = structuredClone(file)
  changed.map.streets[0].width = 9
  changed.map.streets[1].width = 10
  changed.map.streets[1].limit = 18
  changed.map.lineZ = 7
  return { default: changed }
})

beforeAll(prepareCollisions)

it('changes both turning corridors and cyclist geometry with the authored road widths', () => {
  const right = { ...startCycleTurn(), x:3.4, z:18, speed:0 }
  expect(stepCycleTurn(right, neutral).outcome).toBe('driving')
  expect(stepCycleTurn({ ...right,x:3.7 }, neutral).outcome).toBe('off-route')
  expect(stepCycleTurn(right, neutral, 2).outcome).toBe('off-route')
  const west = { ...startLeftTurn(), x:-12, z:-3.7, heading:-Math.PI/2, speed:0 }
  expect(stepLeftTurn(west, neutral).outcome).toBe('driving')
  expect(stepLeftTurn({ ...west,z:-4.3 }, neutral).outcome).toBe('off-route')
  expect(leftTurn.map.laneX).toBeCloseTo(-2.05)
  expect(cycleTurn.map.trackX).toBe(5.65)
  const map = debugNetwork(right)
  const strips = map.filter(shape => shape.kind === 'cycleway')
  expect(strips).toHaveLength(2)
  expect(Math.min(...strips[1].points.map(p => p.z))).toBe(5)
  expect(map.filter(shape => shape.kind === 'road')).toEqual(debugNetwork(west).filter(shape => shape.kind === 'road'))
})

it('connects each of the four approaches to the junction in both directions', () => {
  const { incoming, outgoing, player, entryZ } = junctionNetwork
  expect(incoming.size).toBe(4)
  expect(entryZ).toBe(5)
  for (const [id, lane] of incoming) {
    const reverse = outgoing.get(player.to.id)!.get(id)!
    expect(reverse.to).toBe(lane.from)
    expect(reverse.start).not.toEqual(lane.end)
    expect(containsLanePoint(lane, lane.start)).toBe(true)
  }
  const right = incoming.get('itä')!, left = incoming.get('länsi')!
  expect(yieldsTo(player, right, 'equal')).toBe(true)
  expect(yieldsTo(player, left, 'equal')).toBe(false)
  expect(yieldsTo(player, left, 'B5')).toBe(true)
  expect(yieldsTo(player, left, 'B6')).toBe(true)
})

it('uses authored lane speeds and the edge of the crossing road in the simulation', () => {
  const cars = start(85, 'yield').traffic
  expect(cars.map(car => car.laneFrom)).toEqual(['länsi','itä','länsi','itä'])
  expect(cars.every(car => car.speed === 5 && car.cruiseSpeed === 5)).toBe(true)
  const nearEntry = { ...start(85, 'empty'), z:7.201, speed:1 }
  expect(step(nearEntry, neutral).events).toEqual([{tick:1, rule:'scan'}])
  const nearLine = { ...start(85, 'stop'), z:9.201, speed:1 }
  expect(step(nearLine, neutral, false).events).toContainEqual({tick:1, rule:'stop'})
})

it('imports road widths, curb positions and paint used by both views', () => {
  const { surfaces, pavements, player, lineZ } = junctionNetwork
  expect(surfaces.map(s => s.width)).toEqual([9,9,10,10])
  expect(pavements.some(p => p.x === 9/2+1.15 && p.z-p.length/2 === 5)).toBe(true)
  const map = debugNetwork(start(85, 'stop'))
  expect(map.filter(s => s.kind === 'road')).toHaveLength(4)
  expect(map[0].points.some(p => p.x === 4.5 && p.z === 122.5)).toBe(true)
  expect(map.at(-1)?.points).toEqual(approachMarkings('B6', player.street.width/2, lineZ)[0])
  const teeth = approachMarkings('B5', player.street.width/2, lineZ)
  expect(debugNetwork(start(85, 'yield')).slice(-teeth.length).map(s => s.points)).toEqual(teeth)
})

it('rejects broken connections and traffic that would spawn outside its lane', () => {
  const file = structuredClone(junctionFile)
  file.map.streets[0].nodes[2] = 'unknown'
  expect(() => readRoadScenarios(file)).toThrow('Koivukatu.nodes')
  file.map.streets[0].nodes[2] = file.map.approach
  expect(() => readRoadScenarios(file)).toThrow('Koivukatu.nodes')
  const wrongLane = structuredClone(junctionFile)
  wrongLane.scenarios.right.traffic[0].z = 1.8
  expect(() => readRoadScenarios(wrongLane)).toThrow('koivula-right.traffic')
  const spread = structuredClone(junctionFile)
  spread.scenarios.right.traffic[0].spawnSpread = 150
  expect(() => readRoadScenarios(spread)).toThrow('koivula-right.traffic')
})
