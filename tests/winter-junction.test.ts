import { beforeAll, expect, it } from 'vitest'
import { junctionFile, readRoadScenarios } from '../src/content/road-scenarios'
import { junctionWinter, leftViewBlocked } from '../src/content/winter-junction'
import { packReplay, unpackReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { HZ, neutral, start, step, type State } from '../src/sim/intersection'
import { newRecording, reconstruct } from '../src/sim/replay'
import { debugNetwork } from '../src/view/debug-network'

beforeAll(prepareCollisions)

it.each([false,true])('scores the second look only after the left approach is visible (look again %s)', again => {
  let s = start(85,'winterYield')
  const winter = junctionWinter(s.junction)!
  const record = newRecording(85,'koivula-snowbank-yield')
  expect(leftViewBlocked(s.x,s.z,winter)).toBe(true)
  while (s.outcome === 'driving') {
    const t = s.tick
    const look = t < 20 ? -1 : t >= 500 && t < 520 ? 1 : again && t >= 540 && t < 560 ? -1 : 0
    const input = {...neutral,brake:t >= 350 && t < 840,gas:t >= 840 && s.speed*3.6<28,look} as const
    record.inputs.push(input)
    s = step(s,input)
    if (s.tick === 20) expect(s.sawLeft).toBe(false)
    if (s.tick === 540) {
      expect(leftViewBlocked(s.x,s.z,winter)).toBe(false)
      expect(s.speed).toBe(0)
    }
  }
  expect(s.outcome).toBe('finished')
  expect(s.events.map(e => e.rule)).toEqual(again ? [] : ['snowbank'])
  const frames = reconstruct(unpackReplay(packReplay(record)))
  expect(frames.at(-1)).toEqual(s)
  if (!again) expect(frames[s.eventTick!]).toMatchObject({tick:936,sawLeft:false,sawRight:true})
})

it('changes player braking distance and AI cruising and braking on snow', () => {
  const dry = start(85,'stop'), snow = start(85,'winterYield')
  expect(snow.traffic.map(c => c.cruiseSpeed)).toEqual(dry.traffic.map(c => c.cruiseSpeed * 0.75))
  function stopPosition(s: State) {
    while (s.speed > 0) s = step(s,{...neutral,brake:true})
    return s.z
  }
  expect(stopPosition(snow)).toBeLessThan(stopPosition(dry))
  function intervention(s: State) {
    const car = {...s.traffic[1],x:s.x+5.1,speed:4}
    const atConflict = {...s, traffic:[car], z:car.z, speed:0}
    const [next] = step(atConflict,neutral).traffic
    expect(next.yielding).toBe(true)
    return (car.speed-next.speed)*HZ
  }
  expect(intervention(dry)).toBeCloseTo(5)
  expect(intervention(snow)).toBeCloseTo(3)
})

it('records failure to yield even when both sight checks were completed', () => {
  let s = start(85,'winterYield')
  while (s.outcome === 'driving') {
    s = step(s,{...neutral,brake:s.tick < 150,gas:s.tick >= 150,look:s.tick < 20 ? 1 : -1})
  }
  expect(s).toMatchObject({sawLeft:true, sawRight:true, outcome:'collision'})
  expect(s.events.map(e => [e.rule,e.side])).toEqual([['yield','left'],['collision','left']])
})

it('covers road paint and retains the snowbank footprint on the developer map', () => {
  const dry = debugNetwork(start(85,'yield'))
  const snow = debugNetwork(start(85,'winterYield'))
  expect(dry.some(item => item.kind === 'mark')).toBe(true)
  expect(snow.some(item => item.kind === 'mark')).toBe(false)
  expect(snow.some(item => item.kind === 'obstacle')).toBe(true)
  const invalid = structuredClone(junctionFile)
  invalid.scenarios.winterYield.winter.bank.height = 0.5
  expect(() => readRoadScenarios(invalid)).toThrow('winter')
})
