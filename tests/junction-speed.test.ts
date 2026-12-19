import {beforeAll,expect,it} from 'vitest'
import {junctionDraft} from '../src/content/authored-scenario'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {junctions,junctionStreet,neutral,start,type Junction,type State} from '../src/sim/intersection'
import {advanceSession,authoredRecording,newRecording,reconstruct,retryBeforeEvent,startRecording} from '../src/sim/replay'
import {junctionGuide} from '../src/view/junction-guide'
import {junctionMistakeTick} from '../src/view/junction-replay'

beforeAll(prepareCollisions)

it.each(Object.keys(junctions) as Junction[])('uses the displayed %s limit and accepts exactly that speed',junction=>{
  const state=start(85,junction)
  const {limit}=junctionStreet(junction,state.z)
  const {version}=newRecording(85,junctions[junction].id)
  // Compensate for one coasting step so the next frame is exactly on the boundary.
  const coast=(excess:number)=>advanceSession({...state,speed:limit/3.6+0.45/60+excess},neutral,version) as State
  expect(coast(0).speed).toBe(limit/3.6)
  expect(coast(0).events).toEqual([])
  expect(coast(0.001).events).toMatchObject([{tick:1,rule:'speed',limit}])
})

it('preserves the first exceedance through a packed replay, translation and a corrected retry',()=>{
  const record=newRecording(85,junctions.right.id)
  let s=startRecording(record)
  while(s.outcome==='driving') {
    const input={...neutral,gas:s.tick>=400,brake:s.tick<400,look:s.tick===0?-1:s.tick===1?1:0} as const
    record.inputs.push(input)
    s=advanceSession(s,input,record.version)
  }
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const end=frames.at(-1)!
  expect(end).toEqual(s)
  const tick=frames.findIndex(f=>f.speed>30/3.6)
  expect(tick).toBe(654)
  expect(frames[tick-1].events).toEqual([])
  expect(end.events).toEqual([{tick,rule:'speed',speedKmh:frames[tick].speed*3.6,limit:30}])
  expect(junctionMistakeTick(end)).toBe(tick)
  expect(junctionMistakeTick(end,tick)).toBeNull()
  const original=assess(end)
  expect(original.weakest).toMatchObject({grade:3,practiceId:record.scenarioId})
  expect(original.events[0].lawCheckedOn).toBeTruthy()
  for(const lang of ['fi','sv','en'] as const) {
    const guide=junctionGuide(frames,lang,record.inputs)!
    const event=translateSavedAssessment(original,end,lang).events[0]
    const message=guide.describe(frames[tick]).message
    expect(guide.timeline.find(m=>m.key==='speed')?.tick).toBe(tick)
    expect(message).toContain('30 km/h')
    expect(event.tip).toContain(message)
    expect(guide.describe(end).message).toBe(message)
  }
  const retry=retryBeforeEvent(record,tick)
  let corrected=retry.state
  while(corrected.outcome==='driving') corrected=advanceSession(corrected,{...neutral,gas:corrected.speed*3.6<28},retry.record.version)
  expect(corrected).toMatchObject({outcome:'finished',events:[]})
  expect(reconstruct({...record,version:44}).at(-1)).toMatchObject({outcome:'finished',events:[]})
})

it('keeps historical editor and STOP versions separate from current drives',()=>{
  for(const junction of ['right','stop'] as const) {
    const editor=authoredRecording({...junctionDraft(junction),carKmh:36})
    const stock=newRecording(85,junctions[junction].id,'busy')
    for(const source of [stock,editor]) {
      const inputs=Array.from({length:130},()=>({...neutral,gas:true}))
      const playback=(version:typeof editor.version)=>reconstruct(unpackReplay(packReplay({...source,inputs,version}))).at(-1)! as State
      const end=playback(source.version)
      expect(end.events[0]).toMatchObject({rule:'speed',tick:source.authored?1:105})
      const old=playback(source.authored ? (junction==='stop'?69:16) : (junction==='stop'?68:44))
      expect(old.events).toEqual(source.authored && junction==='stop' ? [{rule:'stop',tick:129}] : [])
      expect(end.events.slice(1)).toEqual(old.events)
      expect(old.fenceScan).toBe(end.fenceScan)
      expect(old.speed).toBe(end.speed)
      expect(old.traffic).toEqual(end.traffic)
    }
    expect(()=>startRecording({...stock,version:71})).toThrow()
    expect(()=>startRecording({...editor,version:70})).toThrow()
  }
})
