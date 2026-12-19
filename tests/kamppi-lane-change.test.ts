import { beforeAll, expect, it } from 'vitest'
import { stationChangeId, stationChangeText, stationFork, stationPoint, stationPosition, stationVersions } from '../src/content/kamppi-station'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { laneChange } from '../src/sim/lane-change'
import { packReplay } from '../src/learning/history'
import { prepareCollisions } from '../src/sim/collisions'
import { playRecording, scenarioIds } from '../src/sim/headless'
import { startKamppi, stepKamppi, type KamppiState } from '../src/sim/kamppi'
import { queuePose } from '../src/sim/kamppi-traffic'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { HZ, neutral } from '../src/sim/vehicle'
import { navigationSpeech, passedOnRight, stationHint } from '../src/view/driving-speech'
import { stationDrive } from './kamppi-controller'

beforeAll(prepareCollisions)

it('lets the adjacent car pass, checks again, signals twice and replays the entire drive',async()=>{
  const {state,inputs}=stationDrive({change:true})
  expect(state.outcome).toBe('finished')
  expect(state.events).toEqual([])
  const record={...newRecording(85,stationChangeId),inputs}
  const frames=reconstruct(record) as KamppiState[]
  expect(stationPosition(frames[0]).right).toBeCloseTo(-1.75)
  expect(frames[0].traffic![0].at).toBeLessThan(frames[0].along)
  const passed=frames.find(passedOnRight)!
  const first=frames.find(f=>f.change?.phase==='changing')!
  const settled=frames.find(f=>f.change?.phase==='settled')!
  expect(passed.tick).toBeLessThan(first.change!.mirror!)
  expect(first.change!.shoulder).toBeLessThan(first.tick)
  expect(first.signal).toBe('right')
  expect(settled.signal).toBe('off')
  expect(settled.along).toBeLessThan(stationFork)
  expect(frames.find(f=>f.passedFork)!.signal).toBe('right')
  expect(navigationSpeech(frames[0],'fi')?.recording).toBe('instructor/lane-change-rear')
  for (const lang of ['fi','sv','en'] as const) {
    const t=stationChangeText[lang]
    expect(stationHint(frames[0],lang)).toContain(t.wait)
    expect(stationHint(passed,lang)).toContain(t.check)
    expect(stationHint(frames[first.tick-1],lang)).toContain(t.move)
    expect(assess(state,lang).scores.some(s=>s.strength===t.strength)).toBe(true)
  }
  expect((await playRecording(packReplay(record))).state).toEqual(state)
})

it('rejects stale, opposite-side and same-tick checks and a late signal',()=>{
  const {inputs}=stationDrive({change:true})
  let state=startKamppi(stationChangeId)
  for (const input of inputs) {
    const check=state.along<60 ? input.check : input.check==='mirror-right' ? 'mirror-left' : undefined
    const next=stepKamppi(state,{...input,check,signal:undefined})
    if (next.change?.phase==='changing') {
      state=stepKamppi(state,{...input,check:'shoulder-right',signal:'right'})
      break
    }
    state=next
  }
  expect(state.events).toMatchObject(['mirror','shoulder','signal'].map(fault=>({tick:state.tick,rule:'change',fault})))
  const report=assess(state)
  expect(report.suggestion).toBe(stationChangeId)
  for (const lang of ['sv','en'] as const) {
    const saved=translateSavedAssessment(report,state,lang)
    saved.events.forEach((e,i)=>{
      expect(e.practiceId).toBe(stationChangeId)
      expect(e.lawCheckedOn).toBe('2026-12-19')
      expect(e.tip).toContain(i<2 ? '5 s' : lang==='sv'?'0,5 s':'0.5 s')
      expect(e.title).toContain(lang==='sv' ? 'Brunnsgatan' : 'Kaivokatu')
      expect(e.tip).not.toBe(report.events[i].tip)
    })
  }
})

it('requires a continuous lane-change signal and a separate fork signal',()=>{
  const {inputs}=stationDrive({change:true,signal:false})
  let state=startKamppi(stationChangeId)
  for (const input of inputs) {
    state=stepKamppi(state,state.change?.phase==='changing' ? {...input,signal:'off'} : input)
  }
  expect(state.events).toMatchObject([{rule:'change',fault:'signal'},{rule:'signal',fault:'missing'}])
  const saved=assess(state)
  expect(saved.events.map(e=>e.lawCheckedOn)).toEqual(['2026-12-19','2026-12-19'])
  const [change]=saved.events
  delete change.lawCheckedOn
  change.tip=laneChange.rules.signal.tip
  const earlier=translateSavedAssessment(saved,state,'en').events[0]
  expect(earlier.tip).not.toContain('0.5 s')
  expect(earlier.tip).not.toBe(change.tip)
  expect(earlier.lawCheckedOn).toBeUndefined()
  saved.events[0].section='48 §'
  const [translated]=translateSavedAssessment(saved,state,'en').events
  expect(translated.tip).toBe(assess(state,'en').events[0].tip)
  expect(translated.section).toBe('48 §')
  expect(translated.lawCheckedOn).toBeUndefined()
})

it('separates forced braking, contact and joining too close behind',()=>{
  function steerRight(steer:number) {
    let s=startKamppi(stationChangeId)
    for (let t=0;t<4*HZ;t++) s=stepKamppi(s,{...neutral,gas:true,steer,analog:true})
    return s
  }
  const cut=steerRight(0.08)
  expect(cut.events.filter(e=>e.rule==='change' && e.fault==='rear')).toHaveLength(1)
  expect(cut.outcome).toBe('driving')
  const hit=steerRight(0.2)
  expect(hit.outcome).toBe('collision')
  expect(hit.events.at(-1)?.rule).toBe('contact')
  expect(assess(hit).events.at(-1)).toMatchObject({section:'35 §',lawCheckedOn:'2026-12-19'})
  expect(assess(hit).events.at(-1)?.severity).toBe('vaaratilanne')
  const s=startKamppi(stationChangeId)
  const traffic=[{...s.traffic![0],...queuePose(27),at:27}]
  const close=stepKamppi({...s,...stationPoint(21,0.2),traffic,speed:5,signal:'right',change:{phase:'changing'}},neutral)
  expect(close.events).toMatchObject([{rule:'change',fault:'front'}])
  expect(assess(close,'en').events[0].tip).toContain('0.8 s')
})

it('rejects a car straddling the lanes at the fork',()=>{
  const state=startKamppi(stationChangeId)
  const s=stepKamppi({...state,...stationPoint(stationFork+0.1,0.3),along:stationFork+0.1,
    nextLight:2,signal:'right',change:{phase:'changing'}},neutral)
  expect(s.outcome).toBe('off-route')
  expect(s.events).toMatchObject([{rule:'lane'}])
})

it('keeps other station drives isolated from the lane change recording',()=>{
  expect(scenarioIds()).toContain(stationChangeId)
  const record=newRecording(85,stationChangeId)
  expect(record.version).toBe(63)
  for (const [scenarioId,version] of stationVersions) {
    if (scenarioId===stationChangeId) continue
    expect(startRecording(newRecording(85,scenarioId))).not.toHaveProperty('change')
    expect(()=>startRecording({...record,scenarioId})).toThrow()
    expect(()=>startRecording({...record,version})).toThrow()
  }
})
