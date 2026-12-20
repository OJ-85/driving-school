import {beforeAll,expect,it} from 'vitest'
import {crossingDraft} from '../src/content/authored-scenario'
import {crossingRoad} from '../src/content/road-scenarios'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {crossings,startCrossing,stepCrossing,type Crossing,type CrossingState} from '../src/sim/crossing'
import {advanceSession,authoredRecording,newRecording,reconstruct,retryBeforeEvent,startRecording} from '../src/sim/replay'
import {HZ,neutral} from '../src/sim/vehicle'
import {crossingGuide} from '../src/view/crossing-guide'

beforeAll(prepareCollisions)
const {limit}=crossingRoad.lane.street

it.each(Object.keys(crossings.scenarios) as Crossing[])('accepts the exact limit and reports the first higher speed once on %s',key=>{
  const initial=startCrossing(key,85)
  // Neutral coasting subtracts 0.45 m/s². Test the speed at the end of the step.
  const coast=(excess:number)=>stepCrossing({...initial,speed:limit/3.6+0.45/HZ+excess},neutral)
  expect(coast(0).speed).toBe(limit/3.6)
  expect(coast(0).events.some(e=>e.rule==='speed')).toBe(false)
  const above=coast(0.001)
  const event=above.events.find(e=>e.rule==='speed')
  expect(event).toEqual({rule:'speed',limit,tick:1,speedKmh:above.speed*3.6})
  expect(stepCrossing(above,{...neutral,gas:true}).events.filter(e=>e.rule==='speed')).toEqual([event])
})

it('compares identical waits at the same crossing and lets the driver fix only the acceleration',()=>{
  const record=newRecording(85,crossings.scenarios.walking.id)
  let state=startRecording(record)
  while(state.outcome==='driving') {
    const input={...neutral,brake:state.tick<400,gas:state.tick>=400}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  const frames=reconstruct(unpackReplay(packReplay(record))) as CrossingState[]
  const end=frames.at(-1)!
  expect(end).toEqual(state)
  const tick=frames.findIndex(f=>f.speed>limit/3.6)
  expect(frames.filter(f=>f.speed>limit/3.6)).toHaveLength(140)
  expect(end.events).toEqual([{tick,rule:'speed',limit,speedKmh:frames[tick].speed*3.6}])
  expect(end.outcome).toBe('finished')
  const original=assess(end)
  expect(original.weakest).toMatchObject({grade:3,practiceId:record.scenarioId})
  expect(original.events[0].lawCheckedOn).toBeTruthy()
  for(const language of ['fi','sv','en'] as const) {
    const panel=crossingGuide(frames,language,record.inputs)!
    const event=translateSavedAssessment(original,end,language).events[0]
    const {message}=panel.describe(frames[tick])
    expect(panel.timeline.find(m=>m.key==='speed')?.tick).toBe(tick)
    expect(event.tip).toContain(message)
    expect(message).toContain('30 km/h')
    expect(panel.describe(end).message).toBe(message)
  }
  const retry=retryBeforeEvent(record,tick)
  let corrected=retry.state
  while(corrected.outcome==='driving') {
    const input={...neutral,gas:corrected.speed*3.6<28}
    retry.record.inputs.push(input)
    corrected=advanceSession(corrected,input,retry.record.version)
  }
  expect(corrected).toMatchObject({outcome:'finished',events:[]})
  const safe=reconstruct(retry.record)
  expect(safe.slice(0,401)).toEqual(frames.slice(0,401))
  expect(safe.at(-1)).toEqual(corrected)
  const legacy=reconstruct({...record,version:9}).at(-1)!
  expect(legacy).toMatchObject({events:[],speed:end.speed,tick:end.tick})
  expect(assess(legacy).weakest).toBeUndefined()
})

it('preserves the historical van pass and collision timing for edited recordings',()=>{
  const editor=authoredRecording({...crossingDraft('screened'),carKmh:36,conditions:'snowfall'})
  const stock=newRecording(85,editor.scenarioId)
  expect([stock.version,editor.version]).toEqual([72,73])
  editor.inputs=Array.from({length:400},()=>({...neutral,gas:true}))
  const current=reconstruct(unpackReplay(packReplay(editor))).at(-1)! as CrossingState
  const old=reconstruct(unpackReplay(packReplay({...editor,version:15}))).at(-1)! as CrossingState
  expect(old.events.some(e=>e.rule==='pass')).toBe(true)
  expect(current.events).toEqual([expect.objectContaining({rule:'speed',tick:1,limit}),...old.events])
  expect([current.tick,current.walkerX,current.outcome]).toEqual([old.tick,old.walkerX,old.outcome])
  for(const change of [{version:73},{trafficDensity:'busy'},{entryKmh:30},{scenarioId:'koivula-right'},{authored:editor.authored}]) {
    expect(()=>startRecording({...stock,...change} as typeof stock)).toThrow()
  }
  expect(()=>startRecording({...editor,version:72})).toThrow()
})
