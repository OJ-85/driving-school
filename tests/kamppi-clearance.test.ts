import { beforeAll, expect, it } from 'vitest'
import { stationChangeId, stationCarLabels, stationPoint, stationPosition, stationQueueId } from '../src/content/kamppi-station'
import { sectionLabel } from '../src/content/law-reviews'
import { clearanceReading } from '../src/content/junction-feedback'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { packReplay } from '../src/learning/history'
import { collisionEngine, prepareCollisions } from '../src/sim/collisions'
import { playRecording } from '../src/sim/headless'
import { startKamppi, stepKamppi, type KamppiState } from '../src/sim/kamppi'
import { queuePose } from '../src/sim/kamppi-traffic'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { clearanceDrive } from './kamppi-controller'

beforeAll(prepareCollisions)

it('records each car at its closest frame, then restores the same readings and grades',async()=>{
  const {state,inputs}=await clearanceDrive()
  const record={...newRecording(85,stationQueueId),inputs}
  const frames=reconstruct(record) as KamppiState[]
  const passes=state.events.filter(e=>e.rule==='carNearMiss')
  expect(passes.map(e=>e.carIndex)).toEqual([1,0])
  expect(state.eventTick).toBe(passes[0].tick)
  const {car}=collisionEngine()
  const report=assess(state)
  for (const event of passes) {
    const frame=frames[event.tick],other=frame.traffic![event.carIndex]
    // Measure both rotated bodies directly, independent of lane projection or the queue gap.
    const gap=car.contactShape({x:frame.x,y:frame.z},frame.heading,car,{x:other.x,y:other.z},other.heading,1)!.distance
    expect(event.closePass).toEqual({gap,speedKmh:frame.speed*3.6,otherSpeedKmh:other.speed*3.6})
    expect(event.along).toBeCloseTo(stationPosition(frame).at)
    expect(other.pass?.tick).toBe(event.tick)
    expect(frame.events.some(e=>e.rule==='carNearMiss' && e.carIndex===event.carIndex)).toBe(false)
    expect(frames.slice(event.tick+1).find(f=>!f.traffic![event.carIndex].pass)?.events).toContainEqual(event)
    for (const lang of ['fi','sv','en'] as const) {
      const translated=translateSavedAssessment(report,state,lang)
      const row=translated.events.find(e=>e.tick===event.tick)!
      expect(row).toMatchObject({severity:'vaaratilanne',practiceId:stationQueueId,section:'Harjoituksen turvaväli toiseen autoon'})
      if (lang!=='fi') expect(sectionLabel(row.section,lang)).not.toBe(row.section)
      expect(row.title).toContain(stationCarLabels[lang][event.carIndex])
      expect(row.tip).toContain(clearanceReading(event.closePass,lang))
      expect(translated.scores.every(s=>!s.strength)).toBe(true)
    }
  }
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('sorts a moving close pass before braking detected while the cars are still alongside',async()=>{
  const {state,inputs}=await clearanceDrive(-0.2,true)
  const record={...newRecording(85,stationChangeId),inputs}
  const frames=reconstruct(record) as KamppiState[]
  const pass=state.events.find(e=>e.rule==='carNearMiss')!
  const cut=state.events.find(e=>e.rule==='change' && e.fault==='rear')!
  expect(pass.tick).toBeLessThan(cut.tick)
  expect(pass.closePass.otherSpeedKmh).toBeGreaterThan(15)
  expect(frames[cut.tick].events).not.toContainEqual(pass)
  expect(state.events.indexOf(pass)).toBeLessThan(state.events.indexOf(cut))
  expect(assess(state,'en').events.find(e=>e.tick===pass.tick)?.tip).toContain('The other car was travelling at 24 km/h.')
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('counts the passing car’s speed even when the learner waits, but excludes slow creep',()=>{
  const initial=startKamppi(stationChangeId)
  let stopped:KamppiState={...initial,...stationPoint(21,-0.35)}
  for (let i=0;i<4*HZ;i++) stopped=stepKamppi(stopped,neutral)
  expect(stopped.events).toContainEqual(expect.objectContaining({rule:'carNearMiss',
    closePass:expect.objectContaining({speedKmh:0,otherSpeedKmh:6.8*3.6})}))
  const traffic=[{...initial.traffic![0],...queuePose(59.56),at:59.56,speed:0}]
  let creeping:KamppiState={...initial,...stationPoint(51,-0.35),along:51,traffic,speed:2.5}
  let measured=false
  for (let i=0;i<6*HZ;i++) {
    creeping=stepKamppi(creeping,{...neutral,gas:0.45/2.6,analog:true})
    measured ||= !!creeping.traffic![0].pass
  }
  expect(measured).toBe(true)
  expect(creeping.traffic![0].pass).toBeUndefined()
  expect(creeping.events.some(e=>e.rule==='carNearMiss' || e.rule==='contact')).toBe(false)
})

it('suppresses a pending close pass on contact and accepts a wider pass',async()=>{
  const impact=await clearanceDrive(0)
  const frames=reconstruct({...newRecording(85,stationQueueId),inputs:impact.inputs}) as KamppiState[]
  expect(frames.some(f=>f.traffic![1].pass)).toBe(true)
  expect(impact.state.traffic![1].pass).toBeUndefined()
  expect(impact.state.events.map(e=>e.rule)).toEqual(['gap','contact'])
  const wide=await clearanceDrive(-0.85)
  expect(wide.state.events.some(e=>e.rule==='carNearMiss' || e.rule==='contact')).toBe(false)
})

it('preserves the original queue and lane-change results for identical archived input',async()=>{
  for (const [scenarioId,version] of [[stationQueueId,59],[stationChangeId,61]] as const) {
    const {state,inputs}=await clearanceDrive(-0.4,scenarioId===stationChangeId)
    const record={...newRecording(85,scenarioId),version,inputs}
    const events=state.events.filter(e=>e.rule!=='carNearMiss')
    expect(events.length).toBeLessThan(state.events.length)
    expect((await playRecording(packReplay(record))).state).toEqual({...state,events,eventTick:events[0].tick})
    expect(()=>startRecording({...record,scenarioId:scenarioId===stationQueueId ? stationChangeId : stationQueueId})).toThrow()
  }
})
