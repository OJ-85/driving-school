import {expect,it} from 'vitest'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {ruralTour,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {HZ,neutral,steerToLane,type Input} from '../src/sim/vehicle'
import {ruralPracticeGuide} from '../src/view/rural-practice-guide'
import {ruralMoment,ruralSpeed,ruralTourReplay} from '../src/view/rural-tour-review'
import {replayDrive} from './rule-pair'

function replay(road:'economy'|'thaw',controls:(state:RuralTourState)=>Partial<Input>) {
  const record=newRecording(85,ruralTour.scenarios[road].id)
  let state=startRecording(record) as RuralTourState
  while(state.outcome==='driving') {
    const input={...neutral,...controls(state)}
    record.inputs.push(input)
    state=stepRuralTour(state,input)
  }
  const frames=replayDrive({record,state})
  const guide=ruralPracticeGuide(frames,'en',record.inputs)!
  expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  const tick=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
  return {state,frames,record,guide,tick}
}

it('shows which tyres enter and leave each patch and separates the exercise target from the limit',()=>{
  const {guide,frames,state,tick}=replay('thaw',s=>({gas:s.speed<4.7,brake:s.speed>5}))
  for(const entry of state.thaw!.entries) {
    const index=entry.index
    expect(tick('patch-'+index)).toBe(entry.tick)
    const at=frames[entry.tick]
    const {reading}=guide.describe(at)
    expect(reading).toContain('Current limit 50 km/h')
    expect(reading).toContain('Exercise target at most 20 km/h')
    expect(reading).toContain(index===0 ? 'right front tyre' : 'left front tyre')
    const clear=frames.find(f=>f.tick>entry.tick && !f.thaw!.wheelMask)!
    expect(tick('clear-'+clear.tick)).toBeLessThan(tick('passed-'+index))
    expect(guide.describe(clear).reading).toContain('Firm gravel')
  }
  expect(guide.describe(state).reading).not.toContain('20 km/h')
})

it('marks a pass without inventing tyre contact on the firm line',()=>{
  const {guide,state}=replay('thaw',s=>({gas:s.speed<7,brake:s.speed>7.3,steer:steerToLane(s,s.distance<212?1.18:3.04)}))
  expect(state.thaw!.entries).toEqual([])
  expect(guide.observations.filter(m=>m.key.startsWith('passed-'))).toHaveLength(2)
  expect(guide.observations.some(m=>m.key.startsWith('patch-') || m.key.startsWith('tyres-'))).toBe(false)
})

it('pairs each scored cycle with its own minimum and separates braking for the village',()=>{
  const {frames,state,guide,tick}=replay('economy',s=>{
    const brake=s.tick>=60 && s.tick<100 || s.tick>=425 && s.tick<465 || s.distance>310 && s.distance<315
    return {brake,gas:!brake && s.speed<(s.distance<260 ? 14 : 10.6)}
  })
  expect(state.economy!.cycles).toBe(2)
  for(const {tick:end} of state.events) {
    const start=tick('cycle-start-'+end),low=tick('low-'+end)
    expect(tick('cycle-end-'+end)).toBe(end)
    expect(start).toBeLessThan(low)
    expect(low).toBeLessThan(end)
    expect(frames[low].speed).toBe(Math.min(...frames.slice(start,end).map(s=>s.speed)))
    expect(guide.describe(frames[start]).reading).not.toContain('After accelerating')
    expect(guide.describe(frames[end]).reading).toContain('After accelerating')
  }
  const sign=tick('sign')
  expect(sign).toBe(state.economy!.limitEntry!.tick)
  expect(guide.describe(frames[sign-1]).reading).toContain('Current limit 60 km/h')
  expect(guide.describe(frames[sign]).reading).toContain('Current limit 40 km/h')
  expect(guide.observations.filter(m=>m.key.startsWith('brake-'))).toHaveLength(1)
  const {labels}=ruralTourReplay(state,frames,[{tick:sign,label:'mirror'}],'en',guide.observations)
  expect(labels.get(sign)).toContain('mirror · Speed at the 40 km/h sign')
  expect(labels.get(sign)).toContain(ruralMoment(frames[sign],'en'))
})

it('marks repeated presses without assuming a full cycle or a future sign crossing',()=>{
  const record=newRecording(85,ruralTour.scenarios.economy.id)
  record.inputs=[true,false,true].map(brake=>({...neutral,brake}))
  const guide=ruralPracticeGuide(reconstruct(record),'fi',record.inputs)!
  expect(guide.observations.map(m=>m.key)).toEqual(['brake-1','brake-3'])
})

it('does not count the exact 60 km/h limit as the sixtieth speeding frame',()=>{
  const state=startRecording(newRecording(85,ruralTour.scenarios.economy.id)) as RuralTourState
  const coast=(speed:number)=>stepRuralTour({...state,speed:speed+.45/HZ,overLimitTicks:HZ-1},neutral)
  const exact=coast(60/3.6),over=coast(60/3.6+1e-10)
  expect(exact.speed).toBe(60/3.6)
  expect(exact.overLimitTicks).toBe(0)
  expect(exact.events).toEqual([])
  expect(over.events[0].rule).toBe('limit')
  expect(ruralMoment(exact,'en')).toBe('60.0 km/h')
  expect(ruralMoment(over,'en')).toBe('> 60.0 km/h')
})

it('keeps slight overshoots distinct from exact target speeds',()=>{
  for(const n of [20,40,50,60]) {
    expect(ruralSpeed(n/3.6,'fi',n)).toBe(n+',0')
    expect(ruralSpeed((n+.02)/3.6,'en',n)).toBe('> '+n+'.0')
  }
})

it('leaves the longer exam routes to their section menus',()=>{
  for(const variant of ['standard','generated'] as const) {
    const record=newRecording(85,ruralTour.scenarios[variant].id)
    expect(ruralPracticeGuide([startRecording(record)],'fi',[])).toBeUndefined()
  }
})
