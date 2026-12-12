import { beforeAll, expect, it } from 'vitest'
import { readBusRoad } from '../src/content/bus-road'
import { busRoad } from '../src/content/road-scenarios'
import { busStop, startBusStop, stepBusStop, type BusStopState } from '../src/sim/bus-stop'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { assess, eventsFor } from '../src/learning/assessment'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function drive(key:keyof typeof busStop.scenarios, respond:boolean) {
  const variant = busStop.scenarios[key]
  const recording = newRecording(85,variant.id)
  let state = startBusStop(85,variant)
  const phases = new Set([state.phase])
  while (state.outcome === 'driving') {
    const wait = respond && key === 'departure' && (state.phase !== 'route')
    const gas = !respond || (key === 'arrival' ? state.tick >= 6*HZ : !wait && state.speed < 9)
    const input = {...neutral,gas,brake:wait && state.phase !== 'boarding'}
    recording.inputs.push(input)
    state = stepBusStop(state,input)
    phases.add(state.phase)
  }
  return {state,recording,phases}
}

it('follows a bus into the bay and passes during boarding without a yield violation', () => {
  const {state,phases,recording} = drive('arrival',true)
  expect([...phases]).toEqual(['arriving','boarding'])
  expect(state).toMatchObject({outcome:'finished',busSpeed:0,busX:busRoad.bay.x,events:[]})
  expect(reconstruct(recording).at(-1)).toEqual(state)
})
it('allows a signalling bus to merge and follows it beyond the stop', () => {
  const {state,phases,recording} = drive('departure',true)
  expect([...phases]).toEqual(['boarding','indicating','leaving','route'])
  expect(state).toMatchObject({outcome:'finished',busX:busRoad.lane.start.x,events:[]})
  expect(reconstruct(recording).at(-1)).toEqual(state)
})
it('records passing a waiting, signalling bus at the conflict tick and offers the same practice', () => {
  const {state,recording} = drive('departure',false)
  expect(state.events.map(event => event.rule)).toEqual(['yield'])
  const event = state.events[0]
  expect(reconstruct(recording)[event.tick]).toMatchObject({phase:'indicating',waiting:true,events:[event]})
  expect(assess(state).suggestion).toBe(busStop.scenarios.departure.id)
  expect(assess(state).events[0]).toMatchObject({tick:event.tick,title:busStop.rules.yield.title})
})
it('waits for a vehicle already alongside when signalling begins', () => {
  let s:BusStopState = {...startBusStop(42,busStop.scenarios.departure),z:0,dwellTicks:1}
  for (let i=0;i<4*HZ;i++) s=stepBusStop(s,{...neutral,gas:true})
  expect(s.approachingAtSignal).toBe(false)
  expect(s.events).toEqual([])
  expect(s.phase).toBe('leaving')
})
it('detects short following distance and contact with the full bus body', () => {
  const base = startBusStop(85,busStop.scenarios.arrival)
  const near = stepBusStop({...base,z:base.busZ+12,speed:10},neutral)
  expect(near.events.map(e => e.rule)).toEqual(['distance'])
  const hit = stepBusStop({...base,z:base.busZ+7.8},neutral)
  expect(hit).toMatchObject({outcome:'collision',events:[{rule:'contact'}]})
})
it('measures the turning bus at the closest replay frame and preserves earlier scores', async () => {
  const scenario=busStop.scenarios.arrival, recording=newRecording(85,scenario.id)
  expect(recording.version).toBe(41)
  let state=startBusStop(85,scenario)
  while (state.outcome==='driving') {
    const input={...neutral,gas:state.tick>=63}
    recording.inputs.push(input)
    state=stepBusStop(state,input,recording.version)
  }
  expect(state.events.map(event=>event.rule)).toEqual(['distance','nearMiss'])
  const event=state.events[1], saved=packReplay(recording)
  expect(event.tick).toBe(309)
  const frame=(await playRecording(saved,event.tick)).state
  if (frame.world!=='bus-stop') throw Error('Expected Torikatu bus stop')
  expect(frame.busHeading).toBeGreaterThan(0)
  const shapes=collisionEngine()
  const gap=shapes.car.contactShape({x:frame.x,y:frame.z},frame.heading,shapes.bus,{x:frame.busX,y:frame.busZ},frame.busHeading,1)!.distance
  expect(event.closePass?.gap).toBeCloseTo(gap,5)
  expect(Math.round(gap*100)).toBe(28)
  expect(event.closePass?.speedKmh).toBeCloseTo(frame.speed*3.6)
  for (const language of ['fi','sv','en'] as const) {
    const row=eventsFor(state,language).find(e=>e.tick===event.tick)
    expect(row?.practiceId).toBe(scenario.id)
    expect(row?.tip).toContain('28 cm')
    expect(row?.tip).toContain('43 km/h')
  }
  expect((await playRecording(saved)).state).toEqual(state)
  expect(reconstruct({...recording,version:2}).at(-1)).toMatchObject({outcome:'finished',z:state.z,events:[state.events[0]]})
  expect(()=>startRecording({...recording,scenarioId:'koivula-left-turn'})).toThrow()
})

it('rejects a bus stop where the bus would leave the paved bay or the scenario uses an inapplicable limit', () => {
  const file = structuredClone(busStop)
  file.map.bay.nearZ = -15
  expect(() => readBusRoad(file)).toThrow('.map.bay')
  file.map.bay.nearZ = -38
  file.map.limit = 70
  expect(() => readBusRoad(file)).toThrow('.map.bay')
})
