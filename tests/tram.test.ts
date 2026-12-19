import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import { junctionFile, readRoadScenarios, tramRoad } from '../src/content/road-scenarios'
import { tramHalfLength } from '../src/content/tram-road'
import { prepareCollisions } from '../src/sim/collisions'
import { junctions, neutral, start, step } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { tramCleared } from '../src/sim/tram'

beforeAll(prepareCollisions)

it.each([
  {wait:600, boost:9999, outcome:'finished', rules:[]},
  {wait:0, boost:9999, outcome:'finished', rules:['speed','tramYield']},
  {wait:0, boost:100, outcome:'collision', rules:['speed','tramYield','tramContact']},
])('replays the tram crossing with wait=$wait and boost=$boost', ({wait,boost,outcome,rules}) => {
  let s = start(85, 'tramCrossing')
  const record = newRecording(85,junctions.tramCrossing.id)
  while (s.outcome === 'driving') {
    const input = scanned(s.tick, {...neutral,brake:s.tick < wait,gas:s.tick >= wait && (!wait || s.speed*3.6<28) && (s.tick < boost || s.tick > 280)})
    record.inputs.push(input)
    s = step(s,input,true,true,true,true)
  }
  expect(s.outcome).toBe(outcome)
  expect(s.events.map(event => event.rule)).toEqual(rules)
  const frames = reconstruct(record)
  expect(frames.at(-1)).toEqual(s)
  if (s.tram!.arrivedAt !== null) {
    const arrival = s.tram!.arrivedAt
    for (const tick of [arrival,arrival+s.tram!.dwellTicks-1])
      expect(frames[tick]).toMatchObject({tram:{speed:0,x:tramRoad.stopX,yielding:false}})
    const departure = frames[arrival+s.tram!.dwellTicks]
    if (departure.world !== 'street') throw Error('Expected tram crossing')
    expect(departure.tram!.x).toBeGreaterThan(tramRoad.stopX)
  } else if (wait) throw Error('Tram never reached its stop')
})

it('counts the rear of the tram until it is clear of the learner', () => {
  const s = start(85,'tramCrossing'), tram = s.tram!
  const beside = {...tram,x:s.x+tramHalfLength+0.7,speed:0}
  expect(tramCleared(beside,s.x)).toBe(false)
  expect(step({...s,z:tram.z,speed:0,tram:beside},neutral).outcome).toBe('collision')
  const beyond = {...beside,x:beside.x+0.5}
  expect(tramCleared(beyond,s.x)).toBe(true)
  expect(step({...s,z:tram.z,speed:0,tram:beyond},neutral).outcome).toBe('driving')
})

it('rejects a platform that would leave the tram standing across the junction', () => {
  const bad = structuredClone(junctionFile)
  bad.scenarios.tramCrossing.tram.stopX = 7
  expect(() => readRoadScenarios(bad)).toThrow('tramCrossing.tram')
  expect(start(85,'empty').tram).toBeUndefined()
})
