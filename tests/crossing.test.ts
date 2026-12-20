import { beforeAll, describe, expect, it } from 'vitest'
import { pedestrianRadius, prepareCollisions } from '../src/sim/collisions'
import { axlesOnPatch, seasonalDeceleration, seasonalPatches } from '../src/content/seasonal-crossing'
import { crossingRoad } from '../src/content/road-scenarios'
import { crossings, crossingEdge, startCrossing, stepCrossing, vanFront, vanScreensWalker, walkerOnFarPavement, type Crossing, type CrossingState } from '../src/sim/crossing'
import { neutral, type Input } from '../src/sim/vehicle'
import { authoredRecording, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { crossingDraft, readAuthoredScenario } from '../src/content/authored-scenario'
import { crossingCue } from '../src/view/exercises'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'

beforeAll(prepareCollisions)

const gas = { ...neutral, gas: true }
const brake = { ...neutral, brake: true }
const cruise = (s:CrossingState)=>s.speed*3.6<28 ? gas : neutral
function drive(key: Crossing, control: (state: CrossingState) => Input) {
  let s = startCrossing(key, 85)
  const record = newRecording(85, crossings.scenarios[key].id)
  while (s.outcome === 'driving') {
    const input = control(s)
    record.inputs.push(input)
    s = stepCrossing(s, input)
  }
  return { s, record }
}

describe('Koivukadun suojatie', () => {
  it('replays an edited crossing with its own pedestrian motion and road conditions', async () => {
    const draft = { ...crossingDraft('screened'), title:'Luminen ylitys', carKmh:36, walkerSpeed:0.6, pavementOffset:0.4, conditions:'snowfall' as const }
    const record = authoredRecording(draft)
    const original = startCrossing('screened',85)
    const first = startRecording(record)
    expect(first).toMatchObject({world:'crossing',speed:10,surface:'snow',walkSpeed:0.6,walkerX:original.walkerX - 0.9})
    draft.walkerSpeed = 4
    let frame = first as CrossingState
    while (frame.outcome === 'driving') {
      frame = stepCrossing(frame,gas)
      record.inputs.push(gas)
    }
    expect(frame.events.some(event => event.rule === 'pass')).toBe(true)
    expect(reconstruct(record).at(-1)).toEqual(frame)
    expect((await playRecording(JSON.parse(JSON.stringify(packReplay(record))))).state).toEqual(frame)
    expect(startCrossing('screened',85)).toEqual(original)
  })

  it('rejects unknown templates, invalid motion and mismatched recordings', () => {
    const draft = crossingDraft('walking')
    for (const change of [{formatVersion:2},{template:'constructor'},{conditions:'unknown'},{brief:' '},
      {carKmh:NaN},{walkerSpeed:-1},{pavementOffset:3}]) expect(() => readAuthoredScenario({...draft,...change})).toThrow()
    const record = authoredRecording(draft)
    expect(() => startRecording({...record,scenarioId:'koivula-stop'})).toThrow()
    expect(() => startRecording({...record,version:9})).toThrow()
    expect(() => startRecording({...record,authored:undefined})).toThrow()
  })
  it.each(['dusk','night','lowSun','fog','snowfall'] as const)('preserves the %s crossing and its outcome on replay', key => {
    const { s, record } = drive(key, frame => frame.walkerX < frame.x - 1.5 ? cruise(frame) : neutral)
    expect(s.outcome).toBe('finished')
    expect(s.events).toEqual([])
    expect(reconstruct(record).at(-1)).toEqual(s)
  })

  it('requires progressively more stopping room on the damp and snow-covered approaches', () => {
    function stoppingDistance(key: Crossing) {
      let state = startCrossing(key,85)
      const startZ = state.z
      while (state.speed > 0) state = stepCrossing(state,brake)
      return startZ-state.z
    }
    const damp = stoppingDistance('fog')
    expect(damp).toBeGreaterThan(stoppingDistance('walking'))
    expect(stoppingDistance('snowfall')).toBeGreaterThan(damp)
  })
  it.each(['fog','snowfall'] as const)('records a collision in %s when driving directly into the pedestrian', key => {
    const {s,record} = drive(key,()=>gas)
    expect(s.outcome).toBe('collision')
    expect(s.events.map(event => event.rule)).toContain('contact')
    expect(reconstruct(record).at(-1)).toEqual(s)
  })

  it.each(['slush','leaves'] as const)('changes braking as each axle reaches the %s patch and restores wet asphalt afterwards',key => {
    const {startZ,endZ,deceleration} = seasonalPatches[key]
    expect([startZ+2,startZ,startZ-2,endZ,endZ-2].map(z => axlesOnPatch(key,z))).toEqual([0,1,2,1,0])
    expect([startZ+2,startZ,startZ-2,endZ,endZ-2].map(z => seasonalDeceleration(key,z))).toEqual([6,(6+deceleration)/2,deceleration,(6+deceleration)/2,6])
    const draft = {...crossingDraft('screened'),conditions:key}
    const record = authoredRecording(draft)
    const start = startRecording(record)
    expect(start).toMatchObject({world:'crossing',crossing:'screened',surface:'wet',season:key})
  })

  it.each(['slush','leaves'] as const)('replays the early stop and the late-braking collision on %s',key => {
    function approach(crossing:Crossing, brakeZ:number) {
      return drive(crossing,frame => frame.z > brakeZ ? gas : frame.walkerX < frame.x-1.6 ? cruise(frame) : brake)
    }
    const clean = approach(key,42)
    expect(clean.s).toMatchObject({outcome:'finished',events:[]})
    const frames = reconstruct(clean.record)
    expect(frames.some(frame => frame.speed === 0)).toBe(true)
    expect(frames.at(-1)).toEqual(clean.s)
    const late = approach(key,33)
    expect(late.s.outcome).toBe('collision')
    expect(late.s.events.map(e => e.rule)).toContain('contact')
    expect(reconstruct(late.record).at(-1)).toEqual(late.s)
    // An otherwise identical pedestrian and drive on unbroken wet asphalt have enough stopping room.
    let wet:CrossingState = {...startCrossing(key,85),season:undefined}
    while (wet.outcome === 'driving') {
      const input = wet.z > 33 ? gas : wet.walkerX < wet.x-1.6 ? cruise(wet) : brake
      wet = stepCrossing(wet,input)
    }
    expect(wet).toMatchObject({outcome:'finished',events:[{rule:'speed'}]})
  })

  it('lets the walker approach from the pavement, cross the lane and finish on the other pavement', () => {
    let s = startCrossing('walking', 85)
    expect(s.walkerX).toBeGreaterThan(4.1)
    for (let i = 0; i < 900; i++) s = stepCrossing(s, brake)
    expect(s.walkerX).toBe(-5.4)
    expect(s.events).toEqual([])
  })
  it('allows the pedestrian to clear the lane without requiring a stop at an open crossing', () => {
    let lowest = Infinity
    const { s } = drive('walking', frame => {
      lowest = Math.min(lowest, frame.speed)
      return frame.walkerX < frame.x - 1.5 ? cruise(frame) : neutral
    })
    expect(lowest).toBeGreaterThan(0)
    expect(s.outcome).toBe('finished')
    expect(s.events).toEqual([])
  })
  it('accelerating into the occupied crossing causes a time-stamped contact and ends the drive', () => {
    const { s, record } = drive('walking', () => gas)
    expect(s.outcome).toBe('collision')
    expect(s.events.map(event => event.rule)).toContain('contact')
    expect(reconstruct(record).at(-1)).toEqual(s)
    expect(stepCrossing(s, brake)).toBe(s)
  })
  it('records an interrupted crossing once when the walker has to wait, then resumes walking', () => {
    const start = startCrossing('walking', 85)
    const nearPaint = { ...start, z: crossingEdge + 2.1, speed: 0, walkerX: start.x + 1.5 }
    expect(stepCrossing(nearPaint, brake).walkerX).toBeLessThan(nearPaint.walkerX)
    const blocked = { ...nearPaint, z: crossings.map.centerZ + 2.2 }
    const waiting = stepCrossing(stepCrossing(blocked, brake), brake)
    expect(waiting.walkerX).toBe(blocked.walkerX)
    expect(waiting.events).toEqual([{ tick: 1, rule: 'yield' }])
    const clear = stepCrossing({ ...waiting, z: 12 }, gas)
    expect(clear.walkerX).toBeLessThan(waiting.walkerX)
  })
  it('records failure to stop beside the van even if the driver passes before impeding the walker', () => {
    const { s, record } = drive('screened', () => gas)
    expect(s.events.map(e => e.rule)).toEqual(['speed','pass'])
    const frames = reconstruct(record)
    const pass=s.events[1].tick
    expect(frames[pass].z - 2.2).toBeLessThan(vanFront)
    expect(frames[pass - 1].z - 2.2).toBeGreaterThanOrEqual(vanFront)
    expect(frames.at(-1)).toEqual(s)
  })
  it('allows a full stop beside the van and a conflict-free crossing', () => {
    const { s } = drive('screened', frame => {
      if (frame.stoppedBeside && frame.walkerX < frame.x - 1.6) return cruise(frame)
      return frame.z - 2.2 < vanFront + 5 ? brake : neutral
    })
    expect(s.stoppedBeside).toBe(true)
    expect(s.outcome).toBe('finished')
    expect(s.events).toEqual([])
  })
  it('uses the van body and cockpit eye to distinguish a screened pedestrian from a clear sight line', () => {
    const s = startCrossing('screened', 85)
    const cargo = crossingRoad.screened.van.cargo
    const toRight = {...s, walkerX:cargo.x + cargo.width, z:cargo.z + cargo.length}
    expect(vanScreensWalker(toRight)).toBe(true)
    const stopped = stepCrossing({...toRight, speed:0}, brake)
    expect(stopped.stoppedBeside).toBe(true)
    expect(crossingCue(stopped,'en')).toContain('The van blocks part of your view')
    expect(crossingCue({...stopped,walkerX:s.x},'en')).toContain('The pedestrian is crossing')
    expect(vanScreensWalker({...toRight, walkerX:s.x})).toBe(false)
    expect(vanScreensWalker({...toRight, z:vanFront})).toBe(false)
    expect(vanScreensWalker({...toRight, crossing:'walking'})).toBe(false)
    const atKerb = {...s, walkerX:crossingRoad.farKerbX - pedestrianRadius}
    expect(walkerOnFarPavement(atKerb)).toBe(true)
    expect(walkerOnFarPavement({...atKerb,walkerX:atKerb.walkerX + 0.01})).toBe(false)
  })
  it('rejects a distant stop and a rolling pass, and checks yielding again after a valid stop', () => {
    const s = startCrossing('screened', 85)
    expect(stepCrossing({ ...s, speed: 0 }, brake).stoppedBeside).toBe(false)
    expect(stepCrossing({ ...s, z: vanFront + 2.201, speed: 1 }, neutral).events[0]?.rule).toBe('pass')
    const stopped = stepCrossing({ ...s, z: vanFront + 2.7, speed: 0 }, brake)
    expect(stopped.stoppedBeside).toBe(true)
    const conflict = stepCrossing({ ...stopped, z: crossings.map.centerZ + 2, walkerX: s.x }, gas)
    expect(conflict.events.map(e => e.rule)).toEqual(['contact'])
  })
})
