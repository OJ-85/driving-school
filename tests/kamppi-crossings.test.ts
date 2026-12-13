import { beforeAll, expect, it } from 'vitest'
import { stationId, stationLights, stationMap, stationQueueId, stationWalkId, stationWalkText } from '../src/content/kamppi-station'
import { kallioYieldText } from '../src/content/kallio-crossings'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording, scenarioIds } from '../src/sim/headless'
import { startKamppi, stationPhase, stepKamppi, type KamppiState } from '../src/sim/kamppi'
import { crossingPhase, startStationWalkers, stationSites, stationWalkerPoint, walkingOnRoad } from '../src/sim/kamppi-crossings'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { debugTraffic } from '../src/view/debug-traffic'
import { crossingMoment, navigationSpeech, stationHint } from '../src/view/driving-speech'
import { stationDrive } from './kamppi-controller'

beforeAll(prepareCollisions)

it('matches both walking paths to mapped zebra stripes and their upstream signals',()=>{
  expect(stationSites.map(site=>site.light)).toEqual([1,2])
  for (const site of stationSites) {
    const node=stationMap.points.findIndex(([x,z])=>Math.hypot(site.centre.x-x,site.centre.z-z)<0.001)
    expect(stationMap.controls.find(c=>c.id===stationMap.nodes[node])).toMatchObject({crossing:'traffic_signals',markings:'zebra'})
    expect(site.at).toBeGreaterThan(stationLights[site.light].at)
    const a=stationWalkerPoint(site,site.startX),b=stationWalkerPoint(site,site.endX)
    expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeCloseTo(site.halfWidth*2+1.6)
  }
})

it('starts the crossing clock on approach and never gives both streams green',()=>{
  for (const initial of startStationWalkers()) {
    const calledAt=63*HZ+7,actor={...initial,calledAt}
    expect(crossingPhase(initial,calledAt)).toEqual({walk:false,vehicle:'red'})
    expect(crossingPhase(actor,calledAt-1)).toEqual({walk:false,vehicle:'red'})
    expect(crossingPhase(actor,calledAt)).toEqual({walk:true,vehicle:'red'})
    expect(crossingPhase(actor,calledAt+10*HZ)).toEqual({walk:false,vehicle:'green'})
    for (let tick=calledAt;tick<calledAt+60*HZ;tick++) {
      const {walk,vehicle}=crossingPhase(actor,tick)
      if (walk && vehicle!=='red') throw Error('Conflicting signals at '+tick)
    }
  }
})

it('waits through the first green until the pedestrian clears and finishes both crossings safely',async()=>{
  const {state,inputs,waits}=stationDrive({walk:true})
  expect(waits.size).toBe(3)
  expect(state).toMatchObject({outcome:'finished',events:[],nextLight:3})
  expect(state.pedestrians!.every(({site,walker})=>walker.x===site.endX)).toBe(true)
  const record={...newRecording(85,stationWalkId),inputs}
  const frames=reconstruct(record) as KamppiState[]
  for (const [i,site] of stationSites.entries()) {
    const entered=frames.find(f=>f.pedestrians![i].walker.x<=site.halfWidth)!
    expect(crossingPhase(entered.pedestrians![i],entered.tick)).toEqual({walk:true,vehicle:'red'})
  }
  const green=state.pedestrians![0].calledAt!+10*HZ
  const waiting=frames[green]
  expect(waiting.speed).toBe(0)
  expect(stationPhase(1,green,waiting.pedestrians)).toBe('green')
  expect(walkingOnRoad(waiting.pedestrians![0])).toBe(true)
  expect(debugTraffic(waiting).filter(a=>!a.waiting)).toHaveLength(1)
  expect(navigationSpeech(waiting,'fi')?.recording).toBe('kallio/church-yield')
  for (const lang of ['fi','sv','en'] as const) {
    const t=stationWalkText[lang]
    expect(stationHint(waiting,lang)).toEqual(t.green)
    const moments=frames.slice(1).flatMap((f,i)=>f.pedestrians!.map((p,j)=>crossingMoment(p,frames[i].pedestrians![j],f.tick,lang))).filter(Boolean)
    expect(moments).toEqual([t.walk,t.left,t.wait,t.green,t.clear,t.walk,t.right,t.wait,t.clear])
    expect(assess(state,lang).scores.some(s=>s.strength===kallioYieldText[lang].strength)).toBe(true)
  }
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('records obstruction and contact separately when moving on green into the pedestrian',async()=>{
  const {state,inputs}=stationDrive({walk:true,ignoreWalk:true})
  expect(state).toMatchObject({outcome:'collision',events:[{rule:'blocked'},{rule:'pedestrianContact'}]})
  const [blocked,impact]=state.events
  expect(blocked.tick).toBeLessThan(impact.tick)
  expect(stationPhase(1,impact.tick,state.pedestrians)).toBe('green')
  const report=assess(state)
  for (const lang of ['fi','sv','en'] as const) {
    const translated=translateSavedAssessment(report,state,lang)
    expect(translated.events[1]).toMatchObject({severity:'vaaratilanne',section:'27 §, 1 mom.',practiceId:stationWalkId})
    expect(translated.events[0].title).toContain(lang==='sv' ? 'Brunnsgatan' : 'Kaivokatu')
    expect(stationHint(state,lang)).toBe(kallioYieldText[lang].contact)
    expect(translated.scores.every(s=>!s.strength)).toBe(true)
  }
  const record={...newRecording(85,stationWalkId),inputs}
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('distinguishes a fast close pass, a low speed pass and contact on both crossing axes',()=>{
  for (const [i,actor] of startStationWalkers().entries()) {
    const {site}=actor
    function pass(x:number,speed:number) {
      const walker={...actor.walker,started:true,x}
      const frame={...startKamppi(stationWalkId),...site.centre,tick:720,speed,along:site.at,nextLight:i+2,
        passedFork:i===1,pedestrians:[{site,walker,calledAt:1}]}
      return stepKamppi(frame,neutral)
    }
    const close=pass(-1.45,5)
    expect(close.events).toMatchObject([{rule:'nearMiss',closePass:{speedKmh:18}}])
    expect(stepKamppi(close,neutral).events).toHaveLength(1)
    expect(pass(-1.45,2).events).toEqual([])
    expect(pass(-1.8,5).events).toEqual([])
    expect(pass(0,2).outcome).toBe('collision')
  }
})

it('isolates version 60 from the solo and queue recordings',()=>{
  expect(scenarioIds()).toContain(stationWalkId)
  const record=newRecording(85,stationWalkId)
  expect(record.version).toBe(60)
  expect(startRecording(record)).toEqual(startKamppi(stationWalkId))
  for (const id of [stationId,stationQueueId]) {
    const old=newRecording(85,id)
    expect(startRecording(old)).not.toHaveProperty('pedestrians')
    expect(()=>startRecording({...old,version:60})).toThrow()
    expect(()=>startRecording({...record,version:old.version})).toThrow()
  }
})
