import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { crossings, crossingEdge, startCrossing, stepCrossing, vanFront, type Crossing, type CrossingState } from '../src/sim/crossing'
import { neutral, type Input } from '../src/sim/vehicle'
import { newRecording, reconstruct } from '../src/sim/replay'

beforeAll(prepareCollisions)

const gas = { ...neutral, gas: true }
const brake = { ...neutral, brake: true }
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
  it.each(['dusk','night','lowSun','fog','snowfall'] as const)('preserves the %s crossing and its outcome on replay', key => {
    const { s, record } = drive(key, frame => frame.walkerX < frame.x - 1.5 ? gas : neutral)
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
      return frame.walkerX < frame.x - 1.5 ? gas : neutral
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
    expect(s.events.map(e => e.rule)).toEqual(['pass'])
    const frames = reconstruct(record)
    expect(frames[s.eventTick!].z - 2.2).toBeLessThan(vanFront)
    expect(frames[s.eventTick! - 1].z - 2.2).toBeGreaterThanOrEqual(vanFront)
    expect(frames.at(-1)).toEqual(s)
  })
  it('allows a full stop beside the van and a conflict-free crossing', () => {
    const { s } = drive('screened', frame => {
      if (frame.stoppedBeside && frame.walkerX < frame.x - 1.6) return gas
      return frame.z - 2.2 < vanFront + 5 ? brake : neutral
    })
    expect(s.stoppedBeside).toBe(true)
    expect(s.outcome).toBe('finished')
    expect(s.events).toEqual([])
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
