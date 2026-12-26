import { beforeAll, describe, expect, it } from 'vitest'
import { cityDriveCopy, cityDriveIds, cityLesson, cityRoute } from '../src/content/city-drives'
import { laneAt, onStreet, routePlace } from '../src/content/city-route'
import { assess, eventsFor } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { cityPhase, startCityDrive, stepCityDrive } from '../src/sim/city-drive'
import { driveScenario, playRecording } from '../src/sim/headless'
import { newRecording, startRecording } from '../src/sim/replay'
import { bodyPoint, neutral } from '../src/sim/vehicle'
import { cityDriveGuide } from '../src/view/city-drive-guide'
import { cityDriveHint } from '../src/view/driving-speech'
import { savedTranslatedTask } from '../src/view/saved-lesson'
import { driveCity } from './city-drive-controller'

const esplanadit='helsinki-keskusta-esplanadit',senaatintori='helsinki-keskusta-senaatintori',etelaranta='helsinki-keskusta-etelaranta'
const rules=(state:{events:readonly {rule:string}[]})=>state.events.map(e=>e.rule)
beforeAll(prepareCollisions)

describe('city drive routes',()=>{
  it.each(cityDriveIds)('keeps the whole car on the street along %s',id=>{
    const route=cityRoute(id)
    for (let at=route.start;at<=route.finish;at++) for (const right of [-0.5,0,0.5]) {
      const pose=routePlace(route,at,right)
      for (const x of [-0.9,0.9]) for (const z of [-2.2,2.2]) expect(onStreet(route,bodyPoint(pose,x,z),at),`${at} m, ${right} m`).toBe(true)
    }
  })
  it.each(cityDriveIds)('only uses lanes meant for cars on %s',id=>{
    const route=cityRoute(id)
    for (const lane of route.lanes) {
      expect(lane.limit).toBeGreaterThan(0)
      expect(lane.lane).toBeGreaterThanOrEqual(lane.reserved==='left' ? 1 : 0)
      expect(lane.lane).toBeLessThan(lane.lanes-(lane.reserved==='right' ? 1 : 0))
    }
    // The arrows of the lane before each turn allow that turn.
    for (const turn of route.turns) {
      const {arrows,lane}=laneAt(route,turn.start-3)
      if (arrows) expect(arrows[lane]).toContain(turn.side)
    }
  })
})

describe('city drive rules',()=>{
  it.each(cityDriveIds)('finishes %s without findings',async id=>{
    const {state,route}=await driveCity(id)
    expect(state.outcome).toBe('finished')
    expect(state.events).toEqual([])
    expect(state.walkers.every(w=>w.walker.yielded)).toBe(true)
    expect(state.nextTurn).toBe(route.turns.length)
    expect(state.nextLight).toBe(route.lights.length)
    expect(assess(state).scores.filter(s=>s.strength)).toHaveLength(3)
  })
  it.each(cityDriveIds)('finishes %s without other traffic, as recordings of version 85 do',async id=>{
    const {state}=await driveCity(id,{quiet:true})
    expect(state).toMatchObject({outcome:'finished',events:[]})
    expect(state.traffic).toBeUndefined()
  })
  it('records red and late amber lights',async()=>{
    const {state,route}=await driveCity(esplanadit,{ignoreLights:true,quiet:true})
    expect(new Set(rules(state))).toEqual(new Set(['redLight','amberLight']))
    for (const event of state.events) if ('light' in event) {
      const index=route.lights.findIndex(l=>l.id===event.light)
      expect(cityPhase(index,event.tick)).toMatch(event.rule==='redLight' ? /red/ : /amber/)
    }
  })
  it('stops the drive when a pedestrian is hit',async()=>{
    for (const id of cityDriveIds) {
      const {state}=await driveCity(id,{ignoreWalkers:true,quiet:true})
      expect(state.outcome).toBe('collision')
      expect(rules(state)).toContain('pedestrianContact')
    }
  })
  it('asks for a signal, a mirror and a blind spot check before every turn',async()=>{
    const silent=await driveCity(senaatintori,{signal:false})
    expect(silent.state.events).toMatchObject([{rule:'signal',fault:'missing',turn:0},{rule:'signal',fault:'missing',turn:1}])
    const unseeing=await driveCity(senaatintori,{checks:false})
    expect(unseeing.state.events).toMatchObject([0,1].flatMap(turn=>['mirror','shoulder'].map(missed=>({rule:'turnObservation',missed,turn}))))
  })
  it('records speeding in the zone where it happens',async()=>{
    const {state}=await driveCity(esplanadit,{over:9,until:s=>s.events.length>0})
    expect(state.events).toMatchObject([{rule:'speed',limit:30}])
    expect(eventsFor(state,'en')[0]).toMatchObject({title:expect.stringContaining('Eteläesplanadi'),tip:expect.stringContaining('30')})
  })
  it('records the oncoming lane, the reserved lane and the wrong lane before a turn',async()=>{
    const oncoming=await driveCity(senaatintori,{offset:at=>at>20 ? -3 : 0,until:s=>s.events.length>0})
    expect(rules(oncoming.state)).toEqual(['opposing'])
    const tram=await driveCity(etelaranta,{offset:at=>at>120 ? -3.2 : 0,until:s=>s.events.length>0 || s.along>200})
    expect(rules(tram.state)).toEqual(['reserved'])
    const wrong=await driveCity(esplanadit,{quiet:true,offset:at=>at>205 && at<240 ? 3.2 : 0,until:s=>s.nextTurn>0})
    expect(wrong.state.events).toMatchObject([{rule:'lane',turn:0}])
  })
  it('allows a brief move over the middle line',async()=>{
    const {state}=await driveCity(senaatintori,{offset:at=>at>40 && at<46 ? -2.4 : 0,until:s=>s.along>90})
    expect(state.events).toEqual([])
  })
  it('ends at the kerb',async()=>{
    const {state}=await driveCity(etelaranta,{offset:at=>at>70 ? 4 : 0})
    expect(state).toMatchObject({outcome:'collision',events:[{rule:'kerb'}]})
  })
  it('does not move or finish without a driver',()=>{
    let state=startCityDrive(esplanadit,85)
    for (let i=0;i<600;i++) state=stepCityDrive(state,neutral)
    expect(state).toMatchObject({outcome:'driving',speed:0,events:[]})
    expect(state.along).toBeCloseTo(cityRoute(esplanadit).start)
  })
})

describe('city drive recordings and texts',()=>{
  it('replays a drive from its inputs',async()=>{
    const {state,inputs}=await driveCity(senaatintori,{signal:false})
    const record={...newRecording(85,senaatintori),inputs}
    expect(record.version).toBe(86)
    const report=await playRecording({replay:packReplay(record)})
    expect(report.state).toEqual(state)
    const early=await driveScenario(senaatintori,85,60,()=>neutral,false)
    expect(early.report.version).toBe(86)
  })
  it('rejects recordings that mix the version with another exercise',()=>{
    expect(()=>startRecording({version:85,scenarioId:'helsinki-tuntematon',seed:85})).toThrow()
    expect(()=>startRecording({version:2,scenarioId:esplanadit,seed:85})).toThrow()
    expect(()=>startRecording({version:85,scenarioId:esplanadit,seed:85,entryKmh:30})).toThrow()
  })
  it.each(cityDriveIds)('describes %s in three languages',id=>{
    for (const language of ['fi','sv','en'] as const) {
      const lesson=cityLesson(language,id)
      expect(lesson.title).toBe(cityDriveCopy[id][language].title)
      expect(lesson.brief).toBe(cityDriveCopy[id][language].brief)
    }
    expect(new Set(Object.values(cityDriveCopy[id]).map(c=>c.title)).size).toBe(3)
    expect(savedTranslatedTask({scenarioId:id} as Parameters<typeof savedTranslatedTask>[0])?.id).toBe(id)
  })
  it('announces the next turn and explains each finding in the replay',async()=>{
    const {state,inputs}=await driveCity(senaatintori,{signal:false,checks:false})
    let frame=startCityDrive(senaatintori,85)
    const frames=[frame],hints=new Set<string>()
    for (const input of inputs) { frame=stepCityDrive(frame,input); frames.push(frame); hints.add(cityDriveHint(frame,'en').replace(/ · \d+ m$/,'')) }
    expect([...hints]).toEqual(expect.arrayContaining(['Turn right · Kirkkokatu','Turn left · Unioninkatu','You have arrived']))
    const guide=cityDriveGuide(frames,'en',inputs)!
    expect(guide.checks).toHaveLength(6)
    expect(guide.checks.every(c=>'missing' in c)).toBe(true)
    for (const event of eventsFor(state,'en')) expect(guide.timeline.some(m=>m.tick===event.tick)).toBe(true)
    expect(guide.describe(frames[300]).reading).toContain('Snellmaninkatu 30 km/h')
  })
})
