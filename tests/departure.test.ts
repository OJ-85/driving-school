import { packReplay, unpackReplay } from '../src/learning/history'
import { beforeAll, describe, expect, it } from 'vitest'
import { departureCue } from '../src/view/exercises'
import { eventsFor } from '../src/learning/assessment'
import { playRecording } from '../src/sim/headless'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { departure, startDeparture, stepDeparture, type DepartureState } from '../src/sim/departure'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { HZ, indicators, neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function mergeInput(s: DepartureState): Input {
  const desired = Math.max(-0.3, Math.min(0.3, (1.8 - s.x) * 0.24))
  const delta = desired - s.heading
  return { ...neutral, gas: true, steer: delta > 0.07 ? 1 : delta < -0.07 ? -1 : 0 }
}
function drive(prepare: Input[], cancelEarly = false) {
  const recording = newRecording(85, departure.scenarios.standard.id)
  let state = startDeparture()
  const frames = [state]
  function apply(input: Input) {
    recording.inputs.push(input)
    state = stepDeparture(state, input)
    frames.push(state)
  }
  prepare.forEach(apply)
  while (state.tick < HZ * 5) apply(neutral)
  while (state.outcome === 'driving') {
    const input = mergeInput(state)
    if (cancelEarly && state.movingSince !== null) input.signal = 'off'
    apply(input)
  }
  return { state, frames, recording, rules: state.events.map(event => event.rule) }
}
const setup: Input[] = [{ ...neutral, check: 'mirror-left' }, { ...neutral, check: 'shoulder-left' }, { ...neutral, signal: 'left' }]

describe('departure from the right curb', () => {
  it('shows the remaining preparation using the active bindings and the passing car’s position',()=>{
    let state=startDeparture()
    const cue=()=>departureCue(state,(action,lang)=>lang+'-'+action,'en')
    expect(cue()).toContain('rear-view mirror (en-mirror-center) or left mirror (en-mirror-left)')
    state=stepDeparture(state,{...neutral,check:'shoulder-left'})
    expect(cue()).toContain('en-mirror-center')
    state=stepDeparture(state,{...neutral,check:'mirror-center'})
    expect(cue()).toContain('Signal left before moving off (en-signalLeft)')
    state=stepDeparture(state,{...neutral,signal:'left'})
    expect(cue()).toContain('Judge the approaching car')
    while(state.trafficZ>state.z) state=stepDeparture(state,neutral)
    expect(cue()).toContain('Wait in the bay')
    while(state.trafficZ>state.z-5) state=stepDeparture(state,neutral)
    expect(cue()).toContain('Check once more')
    expect(state.events).toEqual([])
  })
  it('assesses a complete safe merge and reproduces all frames and the automatic cancellation', () => {
    const { state, frames, recording } = drive(setup)
    expect(state).toMatchObject({ outcome: 'finished', signal: 'off', eventTick: null, events: [] })
    expect(frames.some(s => s.signal === 'left' && s.cancellationArmed)).toBe(true)
    expect(reconstruct(JSON.parse(JSON.stringify(recording)))).toEqual(frames)
    expect(stepDeparture(state, neutral)).toBe(state)
  })
  it('requires a directional signal when moving out with hazard lights flashing', () => {
    const { recording } = drive(setup)
    recording.inputs[0] = {...recording.inputs[0],hazardLights:true}
    const end = reconstruct(recording).at(-1)
    expect(end).toMatchObject({outcome:'finished',hazardsSince:1,signal:'off',events:[{rule:'signal'}]})
  })
  it.each(['mirror', 'shoulder', 'signal'] as const)('reports a missing %s independently at departure', rule => {
    const index = ['mirror', 'shoulder', 'signal'].indexOf(rule)
    const result = drive(setup.filter((_, i) => i !== index))
    expect(result.rules).toEqual([rule])
    expect(result.state.eventTick).toBe(result.state.movingSince)
  })
  it('rejects right-side observations and a right signal for this leftward movement', () => {
    const result = drive([{ ...neutral, check: 'mirror-right' }, { ...neutral, check: 'shoulder-right', signal: 'right' }])
    expect(result.rules).toEqual(['mirror','shoulder','signal'])
  })
  it('accepts a rear-view mirror observation and detects a cancelled left signal separately', () => {
    const result = drive([{ ...neutral, check: 'mirror-center' }, ...setup.slice(1)], true)
    expect(result.rules).toEqual(['earlyCancel'])
    expect(result.state.eventTick).toBeGreaterThan(result.state.movingSince!)
  })
  it('records braking by an approaching car, but allows a car in the bay to remain stationary as traffic passes', () => {
    const s = { ...startDeparture(), x: 2.45, speed: 1, movingSince: 1, tick: 20, trafficZ: 38 }
    const braking = stepDeparture(s, neutral)
    expect(braking.events.map(e => e.rule)).toEqual(['traffic'])
    expect(braking.trafficSpeed).toBeLessThan(s.trafficSpeed)
    let parked = startDeparture()
    for (let i = 0; i < HZ * 6; i++) parked = stepDeparture(parked, neutral)
    expect(parked).toMatchObject({ outcome: 'driving', events: [], movingSince: null })
    expect(parked.trafficZ).toBeLessThan(parked.z)
  })
  it.each([1, 2, 3, 4, 5, 42] as const)('replays the approaching car collision at tick 228 in version %i', version => {
    const record = newRecording(85, departure.scenarios.standard.id)
    expect(record.version).toBe(42)
    record.version = version
    let s = startDeparture()
    while (s.outcome === 'driving') {
      const input = { ...mergeInput(s), gas: s.tick >= 46, brake: s.tick < 46 }
      record.inputs.push(input)
      s = stepDeparture(s, input, version)
    }
    expect(s).toMatchObject({ outcome: 'collision', tick: 228, exit: null })
    expect(s.events.at(-1)).toEqual({ rule: 'collision', tick: 228 })
    expect(reconstruct(record).at(-1)).toEqual(s)
  })
  it.each([[46,235,17,22,23],[135,245,35,12,27]] as const)('measures both vehicles at the closest frame after departing at %i',async(wait,tick,cm,own,other)=>{
    const record=newRecording(85,departure.scenarios.standard.id)
    let state=startDeparture()
    while(state.outcome==='driving'){
      const input=state.tick<wait ? setup[state.tick] ?? neutral : mergeInput(state)
      if(state.tick>=wait && state.movingSince===null) input.steer=0
      record.inputs.push(input)
      state=stepDeparture(state,input,record.version)
    }
    const passes=state.events.filter(e=>e.rule==='nearMiss')
    expect(state.outcome).toBe('finished')
    expect(passes).toHaveLength(1)
    expect(passes[0].tick).toBe(tick)
    const saved=packReplay(record), frame=(await playRecording(saved,tick)).state
    if(frame.world!=='departure') throw Error('Expected Koivukatu departure')
    const shapes=collisionEngine()
    const gap=shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shapes.car,{x:frame.trafficX,y:frame.trafficZ},0,1)!.distance
    expect(passes[0].closePass).toEqual({gap:expect.closeTo(gap,5),speedKmh:frame.speed*3.6,otherSpeedKmh:frame.trafficSpeed*3.6})
    for(const language of ['fi','sv','en'] as const){
      const row=eventsFor(state,language).find(e=>e.tick===tick)
      expect(row?.practiceId).toBe(state.scenarioId)
      expect(row?.tip).toContain(cm+' cm')
      expect(row?.tip).toContain(own+' km/h')
      expect(row?.tip).toContain(other+' km/h')
    }
    expect((await playRecording(saved)).state).toEqual(state)
    const old=reconstruct({...record,version:5}).at(-1)
    expect(old).toMatchObject({outcome:state.outcome,z:state.z,events:state.events.filter(e=>!e.closePass)})
    expect(()=>startRecording({...record,scenarioId:'koivula-bus-arrival'})).toThrow()
  })
  it('allows a close, slow encounter when both vehicles are below the exercise speed threshold',()=>{
    let state:DepartureState={...startDeparture(),x:3.9,tick:20,movingSince:1,trafficZ:37,trafficSpeed:3,trafficCruise:3}
    let entered=false
    while(state.tick<350){
      state=stepDeparture(state,neutral)
      entered ||= !!state.pendingPass
    }
    expect(entered).toBe(true)
    expect(state.pendingPass).toBeUndefined()
    expect(state.events).toEqual([])
  })
  it('distinguishes vehicle contact from striking the end of the bay and leaving the lane', () => {
    const s = startDeparture()
    expect(stepDeparture({ ...s, x: 2.4, trafficZ: s.z }, neutral)).toMatchObject({
      outcome: 'collision', events: [{ rule: 'collision', tick: 1 }], exit: null,
    })
    expect(stepDeparture({ ...s, z: departure.map.bay.nearZ }, neutral)).toMatchObject({ outcome: 'collision', exit: 'kerb', events: [] })
    expect(stepDeparture({ ...s, x: 0.8 }, neutral)).toMatchObject({ outcome: 'off-route', exit: 'wrong-lane' })
  })
  it('replays a side swipe of the bay corner and preserves the earlier four-corner result', () => {
    const record = newRecording(85, departure.scenarios.standard.id)
    record.inputs = Array.from({length:277}, (_, i) => ({
      ...neutral, gas:true, steer:i >= 70 && i < 84 ? -1 : 0,
    }))
    const frames = reconstruct(unpackReplay(packReplay(record)))
    expect(frames[246].outcome).toBe('driving')
    expect(frames[247]).toMatchObject({outcome:'collision', exit:'kerb', tick:247})
    for (const version of [1,2,3,4] as const) {
      const earlier = reconstruct({...record, version})
      expect(earlier[247].outcome).toBe('driving')
      expect(earlier.at(-1)).toMatchObject({outcome:'finished', tick:277})
    }
  })
  it('does not auto-cancel the opposite indicator or cancel an unfinished merge', () => {
    const initial = { signal: 'off' as const, cancellationArmed: false }
    expect(indicators(initial, 'right', -0.5)).toEqual({ signal: 'right', cancellationArmed: false })
    const armed = indicators(initial, 'right', 0.5)
    expect(indicators(armed, undefined, 0, false).signal).toBe('right')
    expect(indicators(armed, undefined, 0)).toEqual(initial)
  })
})
