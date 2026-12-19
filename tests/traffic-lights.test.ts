import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { HZ, junctions, lightsAt, lineZ, neutral, start, step, type State } from '../src/sim/intersection'
import { junctionLights } from '../src/sim/traffic-lights'
import { newRecording, reconstruct } from '../src/sim/replay'
import { eventsFor } from '../src/learning/assessment'
import { junctionGuide } from '../src/view/junction-guide'

beforeAll(prepareCollisions)
const gas = {...neutral, gas:true}
const brake = {...neutral, brake:true}
const offset = junctions.signalsAmber.signalOffsetSeconds
const line = lineZ + 2.2
describe('traffic-light junction', () => {
  it('alternates right of way with clearance and red-amber before each green', () => {
    expect([0,8,11,13,14,22,25,27,28].map(s => junctionLights(s*HZ,0))).toEqual([
      {player:'red',cross:'green'}, {player:'red',cross:'amber'}, {player:'red',cross:'red'},
      {player:'red-amber',cross:'red'}, {player:'green',cross:'red'}, {player:'amber',cross:'red'},
      {player:'red',cross:'red'}, {player:'red',cross:'red-amber'}, {player:'red',cross:'green'},
    ])
    for (let tick=0; tick<2*28*HZ; tick++) {
      const {player,cross} = junctionLights(tick, offset)
      if (player !== 'red') expect(cross).toBe('red')
    }
  })
  it.each([0, 13 * HZ])('scores crossing on red, including red-amber, at the exact bumper crossing (%d)', tick => {
    let state: State = {...start(85,'signalsRed'), tick, z:line+0.001, speed:1}
    state = step(state, gas)
    expect(eventsFor(state)[0]).toMatchObject({title:'Pysäytysviiva ylittyi punaisella', tick:tick+1, severity:'vakava virhe'})
    expect(step(state, gas).events).toEqual(state.events)
  })
  it('judges yellow from the position at the change and allows an unavoidable crossing', () => {
    const onset = (22-offset) * HZ
    const base = {...start(85,'signalsAmber'), traffic:[], tick:onset-1, speed:8}
    const near = step({...base, z:line+0.04}, gas)
    expect(near.z).toBeLessThan(line)
    expect(near.events).toEqual([])
    expect(near.amberCommitted).toBe(true)
    let far = step({...base, z:line+15}, gas)
    expect(far.amberCommitted).toBe(false)
    while (far.z >= line) far = step(far, gas)
    expect(lightsAt(far.junction,far.tick)?.player).toBe('amber')
    expect(far.events.map(e => e.rule)).toEqual(['amberLight'])
    const stopped = step({...base, tick:onset, speed:0, z:line+0.003, amberCommitted:true}, brake)
    expect(stopped.amberCommitted).toBe(false)
  })
  it.each([0,9])('explains the amber decision from the pre-change frame, brake delay %i',delay=>{
    const frames=[start(85,'signalsAmber')]
    const inputs=[]
    while(frames.at(-1)!.outcome==='driving') {
      const state=frames.at(-1)!
      const input=state.tick<delay ? brake : gas
      inputs.push(input)
      frames.push(step(state,input))
    }
    const guide=junctionGuide(frames,'en',inputs)!
    const onset=guide.timeline.find(m=>m.key==='signal-amber')!.tick
    const crossing=guide.timeline.find(m=>m.key==='line-crossing')!.tick
    expect(onset).toBe(2*HZ)
    const before=frames[onset-1],front=before.z-line
    const estimate=before.speed+before.speed**2/10
    expect(front<estimate).toBe(delay===0)
    const decision=guide.describe(frames[onset])
    expect(decision.message).toContain('just before amber')
    expect(decision.message).toContain(front.toLocaleString('en',{maximumFractionDigits:1})+' m')
    expect(decision.message).toContain(estimate.toLocaleString('en',{maximumFractionDigits:1})+' m')
    expect(decision.message).toContain(delay ? 'enough room' : 'too little room')
    expect(frames[crossing-1].z).toBeGreaterThanOrEqual(line)
    expect(frames[crossing].z).toBeLessThan(line)
    expect(guide.describe(frames[crossing]).message).toContain(delay ? 'error' : 'accepted')
    expect(guide.describe(frames.at(-1)!).message).toBe(guide.describe(frames[crossing]).message)
    expect(frames.at(-1)!.events.map(e=>e.tick)).toEqual(delay ? [crossing] : [])
    expect(guide.timeline.some(m=>m.tick>crossing)).toBe(false)
  })
  it.each(['signalsRed','signalsAmber'] as const)('waits for green, crosses cleanly and reproduces %s in replay', junction => {
    let state = start(85,junction)
    const recording = newRecording(85,junctions[junction].id)
    const frames = [state]
    while (state.outcome === 'driving') {
      const input = state.tick < (junction === 'signalsRed' ? 14 : 22) * HZ ? brake : state.speed*3.6<28 ? gas : neutral
      recording.inputs.push(input)
      state = step(state, input)
      frames.push(state)
    }
    expect(state).toMatchObject({outcome:'finished',events:[]})
    expect(reconstruct(recording)).toEqual(frames)
    const guide=junctionGuide(frames,'sv',recording.inputs)!
    const stopped=guide.timeline.find(m=>m.key==='signal-stop')!.tick
    const green=guide.timeline.filter(m=>m.key==='signal-green').at(-1)!.tick
    const crossing=guide.timeline.find(m=>m.key==='line-crossing')!.tick
    expect(frames[stopped].speed).toBe(0)
    expect(frames[stopped-1].speed).toBeGreaterThan(0)
    expect(guide.timeline.find(m=>m.key==='signal-red-amber')!.tick).toBe(green-HZ)
    expect(green).toBe((junction==='signalsRed'?14:22)*HZ)
    expect(crossing).toBeGreaterThan(green)
    expect(guide.describe(frames[crossing]).message).toMatch(/linjen · Grönt$/)
    expect(guide.timeline.some(m=>m.key.startsWith('short-'))).toBe(false)
  })
  it('stops crossing traffic at its own red line and releases it on green', () => {
    let state = start(85,'signalsRed','busy')
    let queued = false, departed = false
    for (let t=0; t<35*HZ; t++) {
      const prior = state
      state = step(prior,brake)
      for (const car of state.traffic) {
        const before = prior.traffic.find(actor => actor.id === car.id)
        if (!before) continue
        const gap = -car.x * car.direction - line
        const pastGap = -before.x * before.direction - line
        if (lightsAt(state.junction,state.tick)!.cross === 'red' && pastGap >= 0) {
          expect(gap).toBeGreaterThanOrEqual(-1e-8)
          if (gap < 0.1 && car.speed < 0.1) queued = true
        }
        if (queued && pastGap >= 0 && gap < 0 && lightsAt(state.junction,state.tick)!.cross === 'green') departed = true
      }
    }
    expect([queued,departed]).toEqual([true,true])
  })
})
