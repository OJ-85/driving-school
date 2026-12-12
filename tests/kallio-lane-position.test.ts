import { beforeAll, expect, it } from 'vitest'
import { networkSegments, opposingLane, plannedJunctions, plannedKallioId, plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { newRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { controllerDrive } from './kallio-controller'

const ends={from:'edge-75731410-1-1',to:'1525997464'}
const route=plannedRoute(ends)
beforeAll(prepareCollisions)

it('measures the left side in the direction of travel only on a two-way carriageway outside a junction',()=>{
  const left=routePoint(route,30,-1.6),right=routePoint(route,30,1.6)
  expect(opposingLane(left)).toMatchObject({street:'Kaarlenkatu',over:expect.closeTo(1.6)})
  expect(opposingLane({...right,heading:right.heading+Math.PI})?.over).toBeCloseTo(1.6)
  for (const pose of [right,{...left,heading:left.heading+Math.PI},{...left,heading:left.heading+Math.PI/2},
    routePoint(route,30,-0.4),routePoint(route,30,-5)]) expect(opposingLane(pose)).toBeUndefined()
  for (const {point:[x,z]} of plannedJunctions) expect(opposingLane({x,z,heading:0})).toBeUndefined()
  const oneWay=networkSegments.find(s=>s.road.direction!==0 && s.length>18)!
  for (const side of [-1.6,1.6]) {
    const pose={x:oneWay.x+oneWay.dx*oneWay.length/2-oneWay.dz*side,z:oneWay.z+oneWay.dz*oneWay.length/2+oneWay.dx*side}
    for (const heading of [oneWay.heading,oneWay.heading+Math.PI]) expect(opposingLane({...pose,heading})).toBeUndefined()
  }
})

it('requires a continuous second of forward motion and rearms after the driver returns to their lane',()=>{
  const left=routePoint(route,30,-1.6),right=routePoint(route,30,1.6)
  let state={...startKallio(ends),...left,speed:2}
  const advance=(ticks:number)=>{for (let i=0;i<ticks;i++) state=stepKallio(state,neutral)}
  advance(HZ-1)
  expect(state.events).toEqual([])
  for (const speed of [0,-1]) {
    state={...state,speed}
    advance(1)
    expect(state.opposingTicks).toBe(0)
  }
  state={...state,speed:2}
  advance(HZ)
  expect(state.events).toHaveLength(1)
  state={...state,speed:0}
  advance(1)
  state={...state,speed:2}
  advance(HZ)
  expect(state.events).toHaveLength(1)
  state={...state,...right}
  advance(1)
  state={...state,...left,speed:2}
  advance(HZ)
  expect(state.events.map(e=>e.rule)).toEqual(['lane','lane'])
})

it('replays a recovered lane error at its measured frame and preserves version 51 grading',async()=>{
  const {state,frames}=await controllerDrive(ends,{laneOffsetAt:along=>along>48 && along<76 ? -1.6 : 1.75})
  expect(state).toMatchObject({outcome:'finished',events:[{rule:'lane',street:'Kaarlenkatu'}]})
  const recorded=packReplay({...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)})
  const [event]=state.events
  for (const [language,street] of [['en','Kaarlenkatu'],['fi','Kaarlenkatu'],['sv','Karlsgatan']] as const) {
    const [rated]=eventsFor(state,language)
    expect(rated.title).toContain(street)
    expect(rated).toMatchObject({tick:event.tick,section:'Tieliikennelaki 19 §',practiceId:plannedKallioId})
    expect(rated.tip).toMatch(/\d m/)
  }
  expect((await playRecording(recorded,event.tick-1)).state).toMatchObject({events:[]})
  expect((await playRecording(recorded,event.tick)).state).toMatchObject({events:[event]})
  expect((await playRecording(recorded)).state).toEqual(state)
  expect((await playRecording({...recorded,version:51})).state).toMatchObject({outcome:'finished',events:[]})
})
