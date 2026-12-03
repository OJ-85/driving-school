import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { neutral, start, step, type State } from '../src/sim/intersection'
import { advanceRain, startRain, sweepTicks } from '../src/sim/rain'
import { newRecording, startRecording } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'

beforeAll(prepareCollisions)

it('finishes the active stroke after switch-off and remembers the last pass on restart', () => {
  const first = advanceRain(startRain(), 7, true)
  const stopped = advanceRain(first, 22, false)
  expect(stopped).toEqual({wipers:false, cycleStart:7, previousCycle:null})
  expect(advanceRain(stopped, 7+sweepTicks)).toBe(stopped)
  expect(advanceRain(stopped, 300, true)).toEqual({wipers:true, cycleStart:300, previousCycle:7})
  expect(advanceRain(first, 7+sweepTicks)).toEqual({wipers:true, cycleStart:7+sweepTicks, previousCycle:7})
})

it('preserves pre-rain wet braking archives and plays new wiper changes at their recorded ticks', async () => {
  const wet = newRecording(5,'course-braking-wet')
  expect(wet).toMatchObject({version:13,entryKmh:30})
  expect(startRecording({...wet, version:8})).not.toHaveProperty('rain')
  expect(startRecording({...wet, version:2, entryKmh:undefined})).not.toHaveProperty('rain')
  expect(() => startRecording({...wet,scenarioId:'course-braking-dry'})).toThrow()
  wet.inputs = [{...neutral, wipers:true}, neutral, {...neutral,wipers:false}]
  const saved = packReplay(wet)
  expect((await playRecording(saved,2)).state).toMatchObject({rain:{wipers:true,cycleStart:1}})
  expect((await playRecording(saved,3)).state).toMatchObject({rain:{wipers:false,cycleStart:1}})
})

it('reduces approach speeds and braking grip for both the driver and crossing traffic', () => {
  const wet = start(85,'rainYield'), dry = start(85,'yield')
  expect(wet.traffic[0].cruiseSpeed).toBeCloseTo(dry.traffic[0].cruiseSpeed*0.85)
  const braking = {...neutral,brake:true}
  expect(step(wet,braking).speed).toBeGreaterThan(step(dry,braking).speed)
  const conflict = (state: State) => ({...state,z:1.8,speed:0,
    traffic:[{...state.traffic[0],x:-5,speed:6}]})
  const slower = step(conflict(dry),braking)
  const slippery = step(conflict(wet),braking)
  expect(slippery.events.map(e=>e.rule)).toContain('yield')
  expect(slippery.traffic[0].speed).toBeGreaterThan(slower.traffic[0].speed)
  let safe = wet
  while (safe.outcome === 'driving') {
    safe = step(safe,{...neutral,brake:safe.tick<700,gas:safe.tick>=700,look:safe.tick<730?-1:1})
  }
  expect(safe).toMatchObject({outcome:'finished',events:[],sawLeft:true,sawRight:true})
})
