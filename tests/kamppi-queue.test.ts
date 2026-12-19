import { beforeAll, expect, it } from 'vitest'
import { stationFinish, stationFork, stationId, stationLane, stationLights, stationPoint, stationPosition, stationQueueId } from '../src/content/kamppi-station'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { queueText } from '../src/content/kamppi-station'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording, scenarioIds } from '../src/sim/headless'
import { startKamppi, stationPhase, stepKamppi } from '../src/sim/kamppi'
import { advanceQueue, nearestAhead, startQueue } from '../src/sim/kamppi-traffic'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { bodyPoint, HZ, neutral } from '../src/sim/vehicle'
import { debugTraffic } from '../src/view/debug-traffic'
import { stationHint } from '../src/view/driving-speech'
import { stationDrive } from './kamppi-controller'

beforeAll(prepareCollisions)

it('keeps the original solo route and the two-car exercise distinct in archives',()=>{
  expect(scenarioIds()).toContain(stationQueueId)
  const solo=newRecording(85,stationId),queue=newRecording(85,stationQueueId)
  expect(queue.version).toBe(62)
  expect(startRecording(solo)).not.toHaveProperty('traffic')
  expect(startRecording(queue)).toEqual(startKamppi(stationQueueId))
  for (const change of [{version:58},{scenarioId:stationId},{scenarioId:'other'},{trafficDensity:'low'},{authored:{}}])
    expect(()=>startRecording({...queue,...change})).toThrow()
})

it('stops in order, holds on red and amber, signals right and clears the gates along Postikatu',()=>{
  const learner=startKamppi()
  let cars=startQueue(),gap=Infinity,clearance=Infinity
  const crossings=[0,0],indicators=[false,false]
  for (let tick=1;tick<=65*HZ;tick++) {
    const previous=cars
    cars=advanceQueue(cars,learner,tick)
    gap=Math.min(gap,cars[0].at-cars[1].at-4.4)
    for (const [i,c] of cars.entries()) {
      if (c.at<=stationFinish) for (const x of [-0.9,0.9]) for (const z of [-2.2,2.2]) {
        const p=stationPosition(bodyPoint(c,x,z))
        clearance=Math.min(clearance,1.75+stationLane(p.at)-Math.abs(p.right))
      }
      if (previous[i].nextLight!==c.nextLight) {
        expect(stationPhase(previous[i].nextLight,tick)).toBe('green')
        crossings[i]++
      }
      if (previous[i].at<stationFork && c.at>=stationFork) indicators[i]=c.signalling
    }
    if (tick===11*HZ) {
      expect(stationPhase(0,tick)).toBe('red-amber')
      expect(cars.every(c=>c.braking && c.speed===0 && c.at+2.2<stationLights[0].at)).toBe(true)
    }
    if (tick===12*HZ) expect(cars.map(c=>c.speed>0)).toEqual([true,false])
  }
  expect(crossings).toEqual([3,3])
  expect(indicators).toEqual([true,true])
  expect(gap).toBeGreaterThanOrEqual(2)
  expect(clearance).toBeGreaterThan(0)
  expect(cars.every(c=>c.at>stationFinish+15 && c.speed===0)).toBe(true)
})

it('responds to a car merging back into the queue without braking for the adjacent lane',()=>{
  const cars=startQueue()
  const player={...startKamppi(),...stationPoint(42,1.75)}
  expect(advanceQueue(cars,player,1)[1].braking).toBe(true)
  const left={...player,...stationPoint(42,-1.75)}
  expect(advanceQueue(cars,left,1)[1].braking).toBe(false)
  expect(nearestAhead(cars,left)).toBeUndefined()
  expect(nearestAhead(cars,player)).toBe(cars[0])
})

it('can wait behind the queue and finish cleanly with identical traffic and brake lights on replay',async()=>{
  const {state,inputs}=stationDrive({queue:true})
  expect(state).toMatchObject({outcome:'finished',events:[],nextLight:3})
  const record={...newRecording(85,stationQueueId),inputs}
  const frames=reconstruct(record)
  const waiting=frames[11*HZ]
  if (waiting.world!=='kamppi') throw Error('Wrong drive')
  expect(waiting.speed).toBe(0)
  expect(debugTraffic(waiting).filter(c=>c.waiting)).toHaveLength(2)
  expect(stationHint(waiting,'en')).toContain('Queue stopped')
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('marks a sustained short gap before the impact, with separate replay frames and feedback',async()=>{
  const {state,inputs}=stationDrive({queue:true,ignoreQueue:true})
  expect(state).toMatchObject({outcome:'collision',events:[{rule:'gap'},{rule:'contact'}]})
  const record={...newRecording(85,stationQueueId),inputs},frames=reconstruct(record)
  const [gap,impact]=state.events
  expect(frames[gap.tick-1]).toMatchObject({followingTicks:HZ-1,events:[]})
  expect(frames[gap.tick]).toMatchObject({followingTicks:HZ})
  expect(frames[impact.tick-1].outcome).toBe('driving')
  expect(frames[impact.tick].outcome).toBe('collision')
  expect((await playRecording(packReplay(record))).state).toEqual(state)
  const report=assess(state)
  expect(assess(state,'en').events[0].tip).toMatch(/^Gap \d+\.\d m \(1\.\d s\)/)
  for (const lang of ['fi','sv','en'] as const) {
    const translated=translateSavedAssessment(report,state,lang)
    expect(translated.events[0].section).toContain('20 §')
    expect(translated.events[0].tip).toContain(queueText[lang].target)
    expect(translated.events[1].section).toBe('3 ja 20 §')
    expect(translated.events.map(e=>e.lawCheckedOn)).toEqual(['2026-12-19','2026-12-19'])
    expect(translated.events[1]).toMatchObject({practiceId:stationQueueId,severity:'vaaratilanne'})
    expect(translated.events[1].title).toContain(stationHint(state,lang))
  }
  for(const event of report.events) delete event.lawCheckedOn
  report.events[0].tip=report.events[0].tip.replace(' '+queueText.fi.target,'')
  report.events[1].section='Harjoitusradan tavoite'
  const [priorGap,priorContact]=translateSavedAssessment(report,state,'en').events
  expect(priorGap.tip).toMatch(/^Gap \d+\.\d m/)
  expect(priorGap.tip).not.toContain(queueText.en.target)
  expect(priorContact.tip).toBe(queueText.en.tip)
  expect(priorContact.section).toBe('Harjoitusradan tavoite')
  expect(priorContact.lawCheckedOn).toBeUndefined()
  report.events[0].tip='Oma palaute'
  expect(translateSavedAssessment(report,state,'sv').events[0]).toEqual(report.events[0])
})

it('does not count a brief gap or slow creeping as sustained tailgating',()=>{
  const start=startKamppi(stationQueueId)
  for (const speed of [0,1.5,4]) {
    const state=stepKamppi({...start,speed,...stationPoint(26,1.75),along:26},neutral)
    expect(state.events).toEqual([])
    expect(state.followingTicks).toBe(speed===4 ? 1 : 0)
  }
})
