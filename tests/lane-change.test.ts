import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { changeSteering, laneChange, startLaneChange, stepLaneChange } from '../src/sim/lane-change'
import { laneChangeRoad } from '../src/content/road-scenarios'
import { assess } from '../src/learning/assessment'
import { newRecording, reconstruct } from '../src/sim/replay'
import { HZ, neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)
function drive(side: 'left'|'right', wait: number, prepare: boolean) {
  const variant = laneChange.scenarios[side], recording = newRecording(85,variant.id)
  let state = startLaneChange(recording.seed,variant)
  while (state.outcome === 'driving') {
    const input: Input = {...neutral,gas:state.tick>=wait,steer:state.tick>=wait ? changeSteering(state) : 0}
    if (prepare && state.tick === wait-30) input.check = side === 'left' ? 'mirror-left' : 'mirror-right'
    if (prepare && state.tick === wait-15) input.check = side === 'left' ? 'shoulder-left' : 'shoulder-right'
    if (prepare && state.tick === wait-42) input.signal = side
    recording.inputs.push(input)
    state = stepLaneChange(state,input)
  }
  return {state,recording}
}
describe('changing lanes on a one-way street', () => {
  it.each(['left','right'] as const)('checks the %s side, yields space and finishes aligned on the target lane', side => {
    const {state,recording} = drive(side,5*HZ,true)
    expect(state).toMatchObject({outcome:'finished',events:[],phase:'settled'})
    expect(Math.abs(state.x-laneChangeRoad.lanes[side].end.x)).toBeLessThan(0.35)
    expect(assess(state).events).toEqual([])
    expect(reconstruct(recording).at(-1)).toEqual(state)
  })
  it('records an immediate unsafe merge at the actual conflict tick', () => {
    const {state,recording} = drive('left',0,false)
    expect(state.events.map(e => e.rule)).toEqual(expect.arrayContaining(['mirror','shoulder','signal']))
    const event = state.events.find(e => e.rule === 'contact' || e.rule === 'rear')!
    expect(event).toBeDefined()
    expect(reconstruct(recording)[event.tick]).toMatchObject({tick:event.tick, events:expect.arrayContaining([event])})
  })
  it('requires recent, direction-specific observations before movement begins', () => {
    const base = startLaneChange(85,laneChange.scenarios.right)
    const s = {...base,tick:500,signal:'right' as const,signalSince:450,mirrorTick:1,shoulderTick:3}
    const wrong = stepLaneChange(s,{...neutral,check:'shoulder-left'})
    expect(wrong.shoulderTick).toBe(3)
    const changing = stepLaneChange({...wrong,x:base.x+0.26},{...neutral,check:'mirror-right'})
    expect(changing.events.map(e => e.rule)).toEqual(['mirror','shoulder'])
    const late = stepLaneChange({...wrong,x:base.x+0.26,signalSince:wrong.tick},neutral)
    expect(late.events.map(e => e.rule)).toContain('signal')
    const cancelled = stepLaneChange(changing,{...neutral,signal:'off'})
    expect(cancelled.events.map(e => e.rule)).toContain('signal')
  })
  it('distinguishes a braking follower, short forward gap, contact, kerb and missed destination', () => {
    const s = {...startLaneChange(85,laneChange.scenarios.left),x:-0.8,phase:'changing' as const,signal:'left' as const}
    const rear = stepLaneChange({...s,trafficZ:s.z+6},neutral)
    expect(rear.trafficBraking).toBe(true)
    expect(rear.events.map(e => e.rule)).toContain('rear')
    const front = stepLaneChange({...s,trafficZ:s.z-5,speed:8,trafficSpeed:4},neutral)
    expect(front.events.map(e => e.rule)).toContain('front')
    expect(stepLaneChange({...s,trafficZ:s.z},neutral).outcome).toBe('collision')
    expect(stepLaneChange({...s,x:-laneChange.map.laneWidth},neutral).events.at(-1)?.rule).toBe('kerb')
    const missed = stepLaneChange({...s,x:-s.trafficX,z:laneChange.triggers.finishZ},neutral)
    expect(missed).toMatchObject({outcome:'off-route',events:expect.arrayContaining([expect.objectContaining({rule:'missed'})])})
    expect(stepLaneChange(missed,neutral)).toBe(missed)
  })
})
