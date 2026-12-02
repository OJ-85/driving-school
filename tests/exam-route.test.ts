import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { roadPose, route, streetIndex } from '../src/sim/exam-road'
import { depotOrigin, startRoad, stepRoad } from '../src/sim/exam-route'
import { neutral } from '../src/sim/vehicle'
import { assess } from '../src/learning/assessment'

beforeAll(prepareCourseCollisions)

describe('residential exam road', () => {
  it('joins curves continuously and measures distance in metres along the road', () => {
    for (let distance = 0; distance <= route.finish; distance += 2) {
      const first = roadPose(distance), next = roadPose(distance+1)
      expect(Math.abs(next.heading-first.heading)).toBeLessThan(0.03)
      expect(Math.hypot(next.x-first.x, next.z-first.z)).toBeCloseTo(1, 3)
    }
  })
  it('uses the bumper to change signed limits and records one speeding event per signed section', () => {
    const at = route.streets[2].at
    expect(streetIndex(at-0.01)).toBe(1)
    expect(streetIndex(at)).toBe(2)
    const s = { ...startRoad(85), distance: at-2.25, speed: 10 }
    const next = stepRoad(stepRoad(s, neutral), neutral)
    expect(next.events).toEqual([{tick: 1, rule: 'limit', at}])
  })
  it('accepts a full stop before each line and reports a rolling pass', () => {
    for (const at of route.stopLines) {
      const base = { ...startRoad(85), distance: at-3 }
      expect(stepRoad(base, neutral).stopsMade).toEqual([at])
      expect(stepRoad({...base, distance: at-5}, neutral).stopsMade).toEqual([])
      const rolling = stepRoad({...base, distance: at-2.21, speed: 3}, neutral)
      expect(assess(rolling).events[0]).toMatchObject({severity:'vakava virhe', tick:1})
    }
  })
  it('records speed near the school independently of the posted limit', () => {
    const near = {...startRoad(85), distance:route.schoolGate, speed:7}
    expect(stepRoad(near, neutral).events.map(event => event.rule)).toEqual(['children'])
    expect(stepRoad({...near,speed:5}, neutral).events).toEqual([])
  })
  it('keeps the parking pose continuous and places its replay event on the full road timeline', () => {
    let state = stepRoad({...startRoad(85), tick:54000, distance:route.finish-1.6}, neutral)
    expect(state.parking?.z).toBeCloseTo(depotOrigin-state.distance)
    const stopped = {x:state.x,z:state.z}
    state = stepRoad(state,{...neutral,brake:true,selectGear:'R'})
    expect(state).toMatchObject(stopped)
    state = stepRoad(state,{...neutral,gas:true})
    while (state.speed === 0) state = stepRoad(state,{...neutral,gas:true})
    expect(state.distance).toBeLessThan(route.finish-1.6)
    expect(assess(state).events[0]).toMatchObject({tick:state.tick, severity:'virhe'})
    expect(state.eventTick).toBe(state.tick)
  })
  it('ends an overshoot at the depot and a long standstill at its simulation timeout', () => {
    const base = startRoad(85)
    expect(stepRoad({...base,distance:route.finish+2.8,speed:2}, neutral).outcome).toBe('off-route')
    const timeout = stepRoad({...base,tick:40*60*60-1}, neutral)
    expect(timeout.outcome).toBe('timeout')
    expect(stepRoad(timeout,{...neutral,gas:true})).toBe(timeout)
  })
})
