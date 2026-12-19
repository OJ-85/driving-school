import { scanned } from './scan'
import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { ambulanceBody, ambulanceCleared } from '../src/sim/emergency-vehicle'
import { junctions, neutral, start, step } from '../src/sim/intersection'
import { advanceSession, hasAdjustableTraffic, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { sirenLevels } from '../src/view/driving-sounds'

beforeAll(prepareCollisions)

it.each([
  {wait:320, boost:9999, outcome:'finished', rules:[]},
  // Since replay version 44 scripted junctions also flag close passes.
  {wait:0, boost:9999, outcome:'finished', rules:['speed','emergencyYield','nearMiss']},
  {wait:0, boost:95, outcome:'collision', rules:['emergencyYield','emergencyContact']},
])('replays the ambulance from its seed and controls with wait=$wait and boost=$boost', ({wait,boost,outcome,rules}) => {
  const record = newRecording(85,junctions.emergency.id)
  let state = startRecording(record)
  while (state.outcome === 'driving') {
    const input = scanned(state.tick, {...neutral,brake:state.tick < wait,gas:state.tick >= wait && (!wait || state.speed*3.6<28) && (state.tick < boost || state.tick > 280)})
    record.inputs.push(input)
    state = advanceSession(state,input,record.version)
  }
  expect(state.outcome).toBe(outcome)
  if (state.world !== 'street') throw Error('Expected junction')
  expect(state.events.map(event => event.rule)).toEqual(rules)
  expect(reconstruct(record).at(-1)).toEqual(state)
  expect(hasAdjustableTraffic(record.scenarioId)).toBe(false)
})

it('tests the full ambulance body when its rear still overlaps the learner', () => {
  const s = start(85,'emergency'), actor = {...s.traffic[0],x:s.x+3.45,speed:0,cruiseSpeed:0}
  const beside = {...s,z:actor.z,speed:0,traffic:[actor]}
  expect(ambulanceCleared(actor,s.x)).toBe(false)
  expect(step(beside,neutral).outcome).toBe('collision')
  const beyond = {...actor,x:s.x+ambulanceBody.y+1}
  expect(ambulanceCleared(beyond,s.x)).toBe(true)
  expect(step({...beside,traffic:[beyond]},neutral).outcome).toBe('driving')
})

it('positions and alternates the emergency signal even when a blocked ambulance stops', () => {
  const s = start(85,'emergency'), actor = {...s.traffic[0],speed:0}
  const left = {...s,traffic:[{...actor,x:s.x-5,z:s.z}]}
  const near = sirenLevels(left)!
  expect(near.gain).toBeGreaterThan(sirenLevels(s)!.gain)
  expect(near.pan).toBeLessThan(0)
  expect(sirenLevels({...left,tick:30})!.hz).not.toBe(near.hz)
  expect(sirenLevels({...left,tick:60})!.hz).toBe(near.hz)
  expect(sirenLevels({...s,traffic:[{...actor,x:s.x+6,z:s.z}]})!.pan).toBeGreaterThan(0)
  expect(sirenLevels({...s,traffic:[{...actor,x:s.x+110}]})).toBeUndefined()
  expect(sirenLevels(start(85,'right'))).toBeUndefined()
})

it('raises the siren pitch while it closes in and lowers it once it moves away', async () => {
  const { dopplerFactor } = await import('../src/view/driving-sounds')
  expect(dopplerFactor(undefined, 50, 10)).toBe(1)
  expect(dopplerFactor({distance: 50, tick: 0}, 50 - 20 / 60, 1)).toBeGreaterThan(1.05)
  expect(dopplerFactor({distance: 50, tick: 0}, 50 + 20 / 60, 1)).toBeLessThan(0.95)
  expect(dopplerFactor({distance: 50, tick: 0}, 40, 200)).toBe(1)
})
