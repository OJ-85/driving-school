import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { parking, parkingPosition, startParking, stepParking } from '../src/sim/parking'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { assess } from '../src/learning/assessment'
import { readParkingRoads } from '../src/content/parking-road'

beforeAll(prepareCollisions)
const maneuvers = {
  square:[200,392,414], angled:[201,302,442], parallel:[10,245,393],
}
function drive(key:keyof typeof maneuvers, prepare = true) {
  const variant = parking.scenarios[key]
  let s = startParking(variant)
  const recording = newRecording(85,variant.id)
  const [startTurn,straighten,stop] = maneuvers[key]
  const reverse = variant.reverseEntry
  while (s.outcome === 'driving') {
    const t = s.tick
    const input:Input = {...neutral,
      gas:t>=10 && t<stop && (t<75 || t%60<(reverse?23:12)),
      steer:t>=startTurn && t<straighten ? 1 : reverse && t>=straighten && t<stop ? -1 : 0,
      brake:t>=stop || (reverse && t===3)}
    if (t===0 && prepare) input.signal = 'right'
    if (t===2 && prepare) input.check = 'mirror-center'
    if (reverse && t===3) input.selectGear = 'R'
    if (t>=stop && s.speed===0) input.selectGear = 'P'
    recording.inputs.push(input)
    s = stepParking(s,input)
  }
  return {s,recording}
}
it.each(['square','angled','parallel'] as const)('drives the %s maneuver, parks and reproduces the complete drive', key => {
  const {s,recording} = drive(key)
  expect(s).toMatchObject({outcome:'finished',gear:'P',speed:0,events:[],reversedIntoSpace:key==='parallel'})
  expect(parkingPosition(s)).toEqual({inside:true,aligned:true})
  expect(reconstruct(recording).at(-1)).toEqual(s)
})
it('grades the missing signal and rear observation even when the final parallel position is correct', () => {
  const {s,recording} = drive('parallel',false)
  expect(s.events.map(e=>e.rule)).toEqual(['rear','signal'])
  expect(assess(s).suggestion).toBe(s.scenarioId)
  for (const event of s.events) expect(reconstruct(recording)[event.tick].eventTick).not.toBeNull()
})
it('requires the full vehicle inside the marked space, correct heading and actual reverse entry', () => {
  const v = parking.scenarios.parallel, s = startParking(v)
  const commit = {...neutral,brake:true,selectGear:'P' as const}
  const grade = (x:number,heading:number) => stepParking({...s,beganTurn:true,x,z:v.space.z,heading},commit)
  expect(grade(v.space.x-0.7,0).events.map(e=>e.rule)).toContain('position')
  expect(grade(v.space.x,Math.PI).events.map(e=>e.rule)).toContain('alignment')
  expect(grade(v.space.x,0)).toMatchObject({outcome:'off-route',events:[{rule:'reverse'}]})
  expect(stepParking({...s,speed:1},commit)).toMatchObject({gear:'D',outcome:'driving'})
})
it('distinguishes contact with a parked car from contact with the pavement', () => {
  const v = parking.scenarios.angled, s = startParking(v)
  const hit = stepParking({...s,...v.traffic[0],heading:Math.PI/4},neutral)
  expect(hit).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'contact'}])})
  const kerb = stepParking({...s,x:parking.map.roadHalfWidth+v.bayWidth,z:0},neutral)
  expect(kerb).toMatchObject({outcome:'collision',events:expect.arrayContaining([{tick:1,rule:'kerb'}])})
})
it('rejects overlapping spaces or a painted space protruding over the kerb', () => {
  const overlap = structuredClone(parking)
  overlap.scenarios.parallel.traffic[0].z = -4
  expect(() => readParkingRoads(overlap)).toThrow('.traffic')
  const bad = structuredClone(parking)
  bad.scenarios.angled.bayWidth -= 2
  expect(() => readParkingRoads(bad)).toThrow('.space')
})
