import { expect, it } from 'vitest'
import { start } from '../src/sim/intersection'
import { startPractice } from '../src/sim/practice'
import { startRoad } from '../src/sim/exam-route'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { HZ, neutral } from '../src/sim/vehicle'
import { prepareCollisions } from '../src/sim/collisions'
import { plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { drivingSoundLevels as levels } from '../src/view/driving-sounds'

it('separates engine load, rolling speed, road surface and engine shutdown', () => {
  const car = startPractice('brakingDry')
  const stationary = levels({...car, speed:0})
  expect(stationary.engineGain).toBeGreaterThan(0)
  expect(stationary.tireGain).toBe(0)
  expect(stationary.windGain).toBeLessThan(0.02)
  expect(levels({...car, speed:20}).windGain).toBeGreaterThan(0.1)
  expect(stationary.bodyHz).toBeGreaterThanOrEqual(100)
  expect(levels({...car, pedal:1}).bodyGain).toBeGreaterThan(levels({...car, pedal:0}).bodyGain)
  expect(levels({...car, pedal:1}).engineHz).toBeGreaterThan(levels(car).engineHz)
  expect(levels({...car, speed:-car.speed}).tireGain).toBe(levels(car).tireGain)
  expect(levels(startPractice('brakingWet')).tireHz).toBeGreaterThan(levels(car).tireHz)
  expect(levels(startPractice('brakingSnow')).tireHz).toBeLessThan(levels(car).tireHz)
  expect(levels(startPractice('brakingIce')).tireGain).toBeLessThan(levels(car).tireGain)
  const parked = startPractice('exit')
  parked.exit!.engineOff = true
  const exit = levels({...startRoad(), parking:parked, gear:parked.gear})
  expect(exit.engineGain).toBe(0)
  expect(exit.windGain).toBeGreaterThan(0)
  expect(levels(startPractice('inspection')).engineGain).toBe(0)
})

it('places moving traffic relative to the driver and attenuates it with distance', () => {
  const state = start()
  const traffic = (offset: number, heading = 0, speed = 10) => levels({...state, heading,
    traffic:[{...state.traffic[0], x:state.x + offset, z:state.z, speed}]})
  expect(traffic(2).trafficPan).toBeGreaterThan(0)
  expect(traffic(2, Math.PI).trafficPan).toBeLessThan(0)
  expect(traffic(-2).trafficGain).toBeCloseTo(traffic(2).trafficGain)
  expect(traffic(2).trafficGain).toBeGreaterThan(traffic(30).trafficGain)
  expect(traffic(60).trafficGain).toBe(0)
  expect(traffic(2, 0, 0).trafficGain).toBe(0)
})

it('tracks the oncoming car to the left on Kaarlenkatu and fades after the meeting', async () => {
  await prepareCollisions()
  const ends={from:'edge-75731410-1-1',to:'1525997464'}
  const route=plannedRoute(ends)
  let state={...startKallio(ends), ...routePoint(route,32,1.75)}
  const approach=levels(state)
  expect(approach.trafficGain).toBeGreaterThan(0)
  expect(approach.trafficPan).toBeLessThan(0)
  while (state.oncoming && state.oncoming.at>32 && state.tick<10*HZ) state=stepKallio(state,neutral)
  const meeting=levels(state)
  expect(meeting.trafficGain).toBeGreaterThan(approach.trafficGain)
  expect(meeting.trafficPan).toBeCloseTo(-1)
  expect(levels({...state,heading:state.heading+Math.PI}).trafficPan).toBeCloseTo(1)
  for (let i=0;i<2*HZ;i++) state=stepKallio(state,neutral)
  expect(levels(state).trafficGain).toBeLessThan(meeting.trafficGain)
  expect(levels(state).trafficGain).toBeGreaterThan(0)
  while (state.oncoming && state.tick<20*HZ) state=stepKallio(state,neutral)
  expect(state.oncoming).toBeUndefined()
  expect(levels(state).trafficGain).toBe(0)
  expect(levels(startKallio(ends)).trafficGain).toBe(0)
  expect(levels({...startKallio(ends,85,54),...routePoint(route,32,1.75)}).trafficGain).toBe(0)
})
