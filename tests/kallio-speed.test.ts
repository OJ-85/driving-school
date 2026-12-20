import { beforeAll, expect, it } from 'vitest'
import { mappedSpeedLimit, networkSegments, plannedKallioId, plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { speedReading } from '../src/content/speed-feedback'
import { assess, eventsFor, translateSavedAssessment } from '../src/learning/assessment'
import { provisions, reviews } from '../src/content/finlex-reviews.json'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { startKallio, stepKallio } from '../src/sim/kallio'
import { newRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { kallioDrivingHint } from '../src/view/driving-speech'
import { controllerDrive } from './kallio-controller'

const ends={from:'edge-75731410-1-1',to:'1525997464'}
beforeAll(prepareCollisions)

it('uses the mapped limit and discards time accumulated against a different limit',()=>{
  const {road}=networkSegments[0]
  expect(new Set(networkSegments.map(s=>mappedSpeedLimit(s.road)))).toEqual(new Set([30]))
  expect(mappedSpeedLimit({...road,limit:'40'})).toBe(40)
  expect(()=>mappedSpeedLimit({...road,limit:null})).toThrow()
  const previous={...startKallio(ends),speedLimit:20,fastTicks:HZ-1,speed:9}
  expect(stepKallio(previous,neutral)).toMatchObject({speedLimit:30,fastTicks:1,events:[]})
  expect(speedReading(30.01,30,'en')).toContain('> 30 km/h')
})

it('clears the cue on recovery and records a second sustained excess only after another full second',()=>{
  const route=plannedRoute(ends)
  let state=startKallio(ends)
  const drive=(speed:number,ticks:number)=>{
    for (let i=0;i<ticks;i++) state=stepKallio({...state,...routePoint(route,state.along,1.75),speed},neutral)
  }
  drive(9,HZ-1)
  drive(30/3.6,1)
  expect(state).toMatchObject({fastTicks:0,events:[]})
  drive(9,HZ*2)
  expect(state.events).toHaveLength(1)
  expect(kallioDrivingHint(state,'en')).toContain('Slow down · 30 km/h')
  drive(8,1)
  expect(kallioDrivingHint(state,'en')).not.toContain('Slow down')
  drive(9,HZ-1)
  expect(state.events).toHaveLength(1)
  drive(9,1)
  expect(state.events.map(e=>e.tick)).toEqual([HZ*2,HZ*4+1])
})

it('tracks the mapped driving references including both limit signs and the turn ban',()=>{
  const rows=reviews.flatMap(review=>Object.entries(review.rules??{}))
    .filter(([id])=>/^(urban|kallio|kamppi)\./.test(id))
  expect(Object.fromEntries(rows)).toMatchObject({
    'urban.speed':['8','C32','C34'],'kallio.turnBan':['8','C18'],'kallio.cycleContact':['4'],
    'kamppi.gap':['20'],'kamppi.contact':['3','20'],
  })
  for(const [,refs] of rows) for(const key of refs!) expect(provisions).toHaveProperty(key)
})

it('restores the measured speed and local street name in a saved drive and retains the v52 result',async()=>{
  const {state,frames}=await controllerDrive(ends,{speed:9.5})
  expect(state).toMatchObject({outcome:'finished',events:[{tick:294,rule:'speed',limit:30,speedKmh:32.4}]})
  const recording=packReplay({...newRecording(85,plannedKallioId),kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)})
  const {state:frame}=await playRecording(recording,294)
  expect(frame).toMatchObject({speed:9,events:state.events})
  for (const [language,street,reading] of [['fi','Kaarlenkatu','32,4'],['sv','Karlsgatan','32,4'],['en','Kaarlenkatu','32.4']] as const) {
    const [event]=eventsFor(frame,language)
    expect(event).toMatchObject({tick:294,practiceId:plannedKallioId,section:'8 § ja liite 3.3, C32 ja C34',lawCheckedOn:'2026-12-19'})
    expect(event.title).toContain(street)
    expect(event.tip).toContain(reading+' km/h')
    expect(event.tip).toContain('30 km/h')
  }
  expect((await playRecording(recording)).state).toEqual(state)
  const archived=assess(state)
  archived.events[0].lawCheckedOn='2026-12-12'
  const [translated]=translateSavedAssessment(archived,state,'sv').events
  expect(translated).toMatchObject({lawCheckedOn:'2026-12-12',tip:eventsFor(state,'sv')[0].tip})
  expect(translated.title).toContain('Karlsgatan')
  const previous=(await playRecording({...recording,version:52})).state
  expect(previous).not.toHaveProperty('speedLimit')
  expect(previous.world==='kallio' && previous.events).toEqual([{tick:294,rule:'speed'}])
  expect(eventsFor(previous,'en')[0].title).toBe('Speed exceeded 30 km/h')
  expect(eventsFor(previous,'en')[0].lawCheckedOn).toBeUndefined()
})
