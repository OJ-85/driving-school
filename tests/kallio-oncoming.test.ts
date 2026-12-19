import { beforeAll, expect, it } from 'vitest'
import { plannedKallioId, plannedRoute, routePoint, routePosition } from '../src/content/kallio-route-drive'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { newRecording, reconstruct } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { debugTraffic } from '../src/view/debug-traffic'
import { drivingSoundLevels } from '../src/view/driving-sounds'
import { kallioDrivingHint } from '../src/view/driving-speech'
import { kallioReplayChecks } from '../src/view/kallio-replay'
import { controllerDrive } from './kallio-controller'

const ends={from:'edge-75731410-1-1',to:'1525997464'}
const route=plannedRoute(ends)
beforeAll(prepareCollisions)

async function encounter(offset:number) {
  const {state,frames}=await controllerDrive(ends,{laneOffsetAt:d=>d>14 && d<66 ? offset : 1.75})
  const inputs=frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)
  const record={...newRecording(85,plannedKallioId),kallioRoute:ends,inputs}
  const saved=packReplay(record)
  expect((await playRecording(saved)).state).toEqual(state)
  return {state,saved,record}
}

it('keeps the seeded car in its lane and clears the entry even when the learner waits',()=>{
  let state=startKallio(ends)
  const actor=state.oncoming!
  expect(startKallio(ends,85).oncoming).toEqual(actor)
  expect(startKallio(ends,1234).oncoming?.cruise).not.toBe(actor.cruise)
  expect(actor.cruise*3.6).toBeLessThanOrEqual(30)
  expect(Math.cos(actor.heading-state.heading)).toBeCloseTo(-1)
  for (let i=0;i<18*HZ && state.oncoming;i++) {
    if (state.oncoming.at>=0) expect(routePosition(route,state.oncoming).right).toBeCloseTo(-1.75)
    expect(state.oncoming.speed).toBe(actor.cruise)
    state=stepKallio(state,neutral)
  }
  expect(state.oncoming).toBeUndefined()
  expect(state.events).toEqual([])
  expect(debugTraffic(state)).toEqual([])
})

it('brakes to a stop before an obstruction and moves off only after the lane clears',()=>{
  let state={...startKallio(ends),...routePoint(route,32,-1.75)}
  for (let i=0;i<12*HZ;i++) state=stepKallio(state,neutral)
  expect(state.oncoming).toMatchObject({braking:true,speed:0})
  expect(state.oncoming!.at-state.along-4.4).toBeGreaterThan(1.7)
  expect(kallioDrivingHint(state,'en')).toContain('The oncoming car is waiting.')
  expect(debugTraffic(state)[0]).toMatchObject({action:'Odottaa omaa autoa',waiting:true})
  expect(drivingSoundLevels(state).trafficGain).toBe(0)
  const resumed=stepKallio({...state,...routePoint(route,32,1.75)},neutral)
  expect(resumed.oncoming?.braking).toBe(false)
  expect(resumed.oncoming!.speed).toBeGreaterThan(0)
  expect(resumed.oncoming!.at).toBeLessThan(state.oncoming!.at)
  expect(drivingSoundLevels(resumed).trafficGain).toBeGreaterThan(0)
  expect(resumed.events).toEqual([])
})

it('shows the closest frame with both speeds after separation and no contact',async()=>{
  const {state,record,saved}=await encounter(0.4)
  expect(state).toMatchObject({outcome:'finished',events:[{rule:'carNearMiss'}]})
  const [event]=state.events
  expect(event.closePass!.gap).toBeGreaterThan(0)
  expect(event.closePass!.gap).toBeLessThan(0.5)
  const closest=(await playRecording(saved,event.tick)).state
  expect(closest).toMatchObject({events:[],oncoming:{pass:{tick:event.tick,closePass:event.closePass}}})
  const checks=kallioReplayChecks(reconstruct(record),record.inputs,[],'en')
  expect([...checks.values()]).toEqual(['Cars side by side'])
  for (const language of ['fi','sv','en'] as const) {
    const [rated]=eventsFor(state,language)
    expect(rated.title).toContain(language==='sv' ? 'Karlsgatan' : 'Kaarlenkatu')
    expect(rated.tip).toContain(Math.round(event.closePass!.gap*100)+' cm')
    expect(rated.tip.match(/\d+ km\/h/g)).toEqual([event.closePass!.speedKmh,event.closePass!.otherSpeedKmh!].map(v=>Math.round(v)+' km/h'))
    expect(rated.practiceId).toBe(plannedKallioId)
    expect(rated.lawCheckedOn).toBe('2026-12-19')
  }
})

it('prioritizes impact over an earlier lane fault and leaves older traffic unchanged',async()=>{
  const {state,saved,record}=await encounter(-1.6)
  expect(state).toMatchObject({outcome:'collision',eventTick:state.tick,oncoming:{braking:true,pass:null},events:[{rule:'lane'},{rule:'carContact'}]})
  expect(eventsFor(state,'en')[1]).toMatchObject({title:'Collision with the oncoming car · Kaarlenkatu',severity:'vaaratilanne',section:'30 §'})
  expect(eventsFor(state).map(e=>e.lawCheckedOn)).toEqual(['2026-12-19','2026-12-19'])
  const checks=kallioReplayChecks(reconstruct(record),record.inputs,[],'en')
  expect([...checks.values()]).toEqual(['The oncoming car is braking.'])
  expect((await playRecording(saved,state.tick-1)).state).toMatchObject({outcome:'driving',oncoming:{braking:true}})
  const older=(await playRecording({...saved,version:54})).state
  expect(older).not.toHaveProperty('oncoming')
  expect(older).toMatchObject({outcome:'driving',events:[{rule:'lane'}]})
})
