import { beforeAll, expect, it, vi } from 'vitest'
import type schoolFile from '../src/content/school-zone.json'
import type narrowFile from '../src/content/narrow-street.json'
import { narrowRoad, schoolRoad, schoolFile as school, steeredFiles } from '../src/content/road-scenarios'
import { readNarrowRoad, readSchoolRoad } from '../src/content/residential-roads'
import { eventsFor } from '../src/learning/assessment'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral } from '../src/sim/vehicle'
import { startNarrowStreet, stepNarrowStreet } from '../src/sim/narrow-street'
import { postedLimit, startSchool, stepSchool } from '../src/sim/school-zone'
import { debugNetwork } from '../src/view/debug-network'

vi.mock('../src/content/school-zone.json', async load => {
  const {default:file} = await load<{default:typeof schoolFile}>()
  return {default:{...file, map:{...file.map, roadHalfWidth:3.7, pavementWidth:3.8, entryZ:19, exitZ:-18, schoolLimit:25}}}
})
vi.mock('../src/content/narrow-street.json', async load => {
  const {default:file} = await load<{default:typeof narrowFile}>()
  return {default:{...file, map:{...file.map, roadHalfWidth:3.55, southZ:90, northZ:-110, limit:35}}}
})
beforeAll(prepareCollisions)

it('derives school signs, pavement, cockpit limit and speeding events from the same three lanes', () => {
  const start = startSchool()
  expect(schoolRoad.lanes.map(lane => [lane.from.z,lane.to.z,lane.street.limit])).toEqual([[100,19,40],[19,-18,25],[-18,-100,40]])
  expect(schoolRoad.signs.map(s => [s.z,s.limit])).toEqual([[44,40],[19,25],[-18,40]])
  expect(schoolRoad.pavement.width).toBe(3.8)
  const map = debugNetwork(start)
  expect(map.filter(s => s.kind === 'road')).toHaveLength(3)
  expect(map.filter(s => s.kind === 'pavement')).toHaveLength(6)
  expect(map.filter(s => s.kind === 'speed-limit')).toEqual(schoolRoad.signs.map(({x,z,limit}) => ({
    kind:'speed-limit', points:[{x,z}], width:0, limit,
  })))
  expect(postedLimit(21.201)).toBe(40)
  expect(postedLimit(21.2)).toBe(25)
  const entry=stepSchool({...start,z:21.201,speed:8},neutral)
  expect(entry.events).toEqual([{tick:1,rule:'limit',segment:1,limit:25,speed:entry.speed}])
  expect(eventsFor(entry,'en')[0].tip).toContain('Your speed 28.8 km/h · Speed limit 25 km/h.')
  expect(postedLimit(-15.8)).toBe(40)
})

it('moves parked vehicles, contact checks and the curb with the narrow road width', () => {
  const start = startNarrowStreet()
  const [parked] = narrowRoad.parked
  expect(parked.x).toBeCloseTo(2.53)
  expect(narrowRoad.lane.street.limit).toBe(35)
  expect(narrowRoad.markings).toHaveLength(0)
  const map = debugNetwork(start)
  const surface = map.find(s => s.kind === 'road')!
  expect(surface.points[0]).toEqual({x:-3.55,z:-110})
  const obstacle = map.find(s => s.kind === 'obstacle')!
  expect(Math.max(...obstacle.points.map(p => p.x))).toBeCloseTo(3.43)
  const pose = {...start, x:0.5,z:parked.z,speed:0}
  expect(stepNarrowStreet(pose,neutral).outcome).toBe('driving')
  expect(stepNarrowStreet({...pose,x:1},neutral).events).toContainEqual({tick:1,rule:'parked',parkedIndex:0})
  expect(stepNarrowStreet({...start,x:2.6},neutral).outcome).toBe('driving')
  expect(stepNarrowStreet({...start,x:2.7},neutral).events.some(e => e.rule==='edge')).toBe(true)
})

it('rejects overlapping parked bodies, traffic beyond the road and children beyond the sidewalk', () => {
  const narrow = structuredClone(steeredFiles['narrow-street'])
  narrow.map.parkedZ[1] = narrow.map.parkedZ[0] - 4
  expect(() => readNarrowRoad(narrow)).toThrow('.map.parkedZ')
  const beyond = structuredClone(steeredFiles['narrow-street'])
  beyond.scenarios.standard.traffic[0].spawnSpread = 100
  expect(() => readNarrowRoad(beyond)).toThrow('.traffic')
  const schoolMap = structuredClone(school)
  schoolMap.map.pavementWidth = 1
  expect(() => readSchoolRoad(schoolMap)).toThrow('.traffic')
})
