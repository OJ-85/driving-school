import {beforeAll,expect,it} from 'vitest'
import {junctionDraft} from '../src/content/authored-scenario'
import {fenceSightLine,stopFence} from '../src/content/junction-sight'
import {eventsFor} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {beforeJunction,lineZ,neutral,start,step,type State} from '../src/sim/intersection'
import {authoredRecording,newRecording,reconstruct,retryBeforeEvent,startRecording} from '../src/sim/replay'
import {junctionCue} from '../src/view/exercises'
import {junctionGuide} from '../src/view/junction-guide'
import {junctionReplay} from '../src/view/junction-replay'

beforeAll(prepareCollisions)

function stoppedDrive(again:boolean) {
  const record=newRecording(85,'koivula-stop')
  let state=start(85,'stop')
  while(state.outcome==='driving') {
    const brake=state.stoppedAtLine ? state.tick<720 : state.z-2.2-lineZ<=1.4+state.speed**2/14.4
    const input={...neutral,brake,gas:state.tick>=720 && state.speed*3.6<28,look:state.tick<20 || (again && state.tick===600) ? -1 : state.tick<40 ? 1 : 0} as const
    record.inputs.push(input)
    state=step(state,input)
  }
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  expect(frames.at(-1)).toEqual(state)
  return {frames,record,state}
}

it('clips the sight ray at the nearest fence panel and clears the corner before the line',()=>{
  const {x,z}=start(85,'stop')
  const [side,front]=stopFence
  expect(fenceSightLine(x,z+3).z).toBeCloseTo(front.z+front.length/2,10)
  expect(fenceSightLine(x,z).z).toBeCloseTo(side.z+side.length/2,10)
  expect(fenceSightLine(x,17).x).toBeCloseTo(side.x+side.width/2,10)
  const {frames}=stoppedDrive(false)
  const {visible,stopped}=junctionReplay(frames)!.moments
  expect(visible).toBeLessThan(stopped!)
  expect(frames.slice(0,visible).every(f=>fenceSightLine(f.x,f.z).blocked)).toBe(true)
  expect(frames.slice(visible).filter(f=>beforeJunction(f.z)).every(f=>!fenceSightLine(f.x,f.z).blocked)).toBe(true)
  expect(fenceSightLine(x,frames[visible!].z)).toMatchObject({blocked:false,x:-20})
})

it('requires a clear left check independently of a full stop and a right check',()=>{
  const {frames,record,state}=stoppedDrive(false)
  const good=stoppedDrive(true)
  expect(state).toMatchObject({outcome:'finished',stoppedAtLine:true,sawLeft:false,sawRight:true})
  const {blocked,visible,entry}=junctionReplay(frames)!.moments
  expect(blocked).toBe(1)
  expect(state.events).toEqual([{tick:entry,rule:'scan'}])
  expect(good.state.events).toEqual([])
  expect(good.state.tick).toBe(state.tick)
  expect(junctionReplay(good.frames)!.moments.left).toBe(601)
  expect(good.frames[600].sawLeft).toBe(false)
  expect(good.frames[601].sawLeft).toBe(true)
  const retry=retryBeforeEvent(record,entry!)
  expect(retry.state).toMatchObject({stoppedAtLine:true,sawLeft:false,sawRight:true})
  for(const [language,fence] of [['fi',/aita|aidan/i],['sv',/staket/i],['en',/fence/i]] as const) {
    const guide=junctionGuide(frames,language,record.inputs)!
    expect(guide.checks[0].tick).toBeUndefined()
    expect(guide.describe(frames[blocked!]).label).toMatch(fence)
    expect(guide.describe(frames[visible!]).message).toMatch(fence)
    expect(junctionCue(frames[1],undefined,language)).toMatch(fence)
    expect(junctionCue(frames[1],undefined,language,false)).not.toMatch(fence)
    expect(guide.describe(frames[entry!]).message).toMatch(fence)
    expect(eventsFor(state,language)[0].tip).toBe(guide.describe(state).message)
    expect(junctionGuide(good.frames,language,good.record.inputs)!.describe(good.frames[601]).message).toMatch(fence)
  }
})

it('accepts a held look as the view opens and rejects a first look on entry',()=>{
  const {frames,record}=stoppedDrive(false)
  const {visible,entry}=junctionReplay(frames)!.moments
  const looking=(from:number)=>reconstruct({...record,inputs:record.inputs.map((input,i)=>i+1>=from ? {...input,look:-1 as const} : input)}) as State[]
  expect(junctionReplay(looking(visible!-1))!.moments.left).toBe(visible)
  expect(looking(entry!-1).at(-1)!.sawLeft).toBe(true)
  expect(looking(entry!).at(-1)!.sawLeft).toBe(false)
})

it('preserves old STOP checks and rejects mismatched current recording headers',()=>{
  const {record}=stoppedDrive(false)
  expect(record.version).toBe(70)
  const draft=authoredRecording(junctionDraft('stop'))
  expect(draft.version).toBe(71)
  const busy=newRecording(85,'koivula-stop','busy')
  expect(busy.version).toBe(70)
  for(const source of [record,busy,draft]) {
    const frames=reconstruct(unpackReplay(packReplay({...source,inputs:record.inputs}))) as State[]
    expect(frames[1].sawLeft).toBe(false)
    expect(frames.at(-1)!.events.some(e=>e.rule==='scan')).toBe(true)
    const legacy=reconstruct(unpackReplay(packReplay({...source,inputs:record.inputs,version:source.authored ? 16 : 44}))) as State[]
    expect(legacy[1].sawLeft).toBe(true)
    expect(junctionReplay(legacy)!.moments.blocked).toBeUndefined()
    expect(legacy.at(-1)!.events.some(e=>e.rule==='scan')).toBe(false)
  }
  expect(()=>startRecording({...record,version:68,scenarioId:'koivula-yield'})).toThrow()
  expect(()=>startRecording({...draft,version:69,authored:junctionDraft('right'),scenarioId:'koivula-right'})).toThrow()
  expect(()=>startRecording({...draft,version:68})).toThrow()
  expect(()=>startRecording({...record,version:69})).toThrow()
})
