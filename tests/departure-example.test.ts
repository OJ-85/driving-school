import {beforeAll,expect,it} from 'vitest'
import {roundaboutDraft} from '../src/content/authored-scenario'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {besideTrafficPath,departure,departureTrafficPosition,type DepartureState} from '../src/sim/departure'
import {departureExample} from '../src/sim/departure-example'
import {authoredRecording,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {departureGuide} from '../src/view/departure-guide'

beforeAll(prepareCollisions)

const original=()=>newRecording(85,departure.scenarios.standard.id)

it.each([1,4,5,7,42] as const)('compares the recorded kerb departure with simulation version %s',version=>{
  const source={...original(),version}
  source.inputs.push({...neutral,gas:true})
  const saved=structuredClone(source)
  const demo=departureExample(source)!
  expect(source).toEqual(saved)
  expect(demo.version).toBe(version)
  expect(demo).toEqual(departureExample(source))
  const frames=reconstruct(unpackReplay(packReplay(demo))) as DepartureState[]
  expect(frames[0]).toEqual(startRecording(source))
  expect(frames.every(f=>!f.trafficBraking && f.trafficSpeed===f.trafficCruise)).toBe(true)
  const end=frames.at(-1)!
  expect(end).toMatchObject({outcome:'finished',exit:null,events:[],signal:'off',mirrorChecked:true,shoulderChecked:true})
  const guide=departureGuide(frames,'en','Yellow car')!
  const at=(key:string)=>{
    const marker=[...guide.checks,...guide.timeline].find(m=>m.key===key || m.key.startsWith(key+'-'))
    if(!marker || !('tick' in marker)) throw Error('Missing moment '+key)
    return marker.tick
  }
  const order=['mirror','shoulder','signal','alongside','ahead','lastMirror','lastShoulder','moved','overlap'].map(at)
  expect(order.every((tick,i)=>!i || tick>order[i-1])).toBe(true)
  expect(frames[at('mirror')].gaze).toBe('mirror-center')
  expect(frames[at('lastMirror')].gaze).toBe('mirror-left')
  expect(frames[at('lastShoulder')].gaze).toBe('shoulder-left')
  expect(frames.slice(0,at('ahead')+1).every(f=>f.speed===0)).toBe(true)
  expect(frames.slice(at('signal'),at('overlap')+1).every(f=>f.signal==='left')).toBe(true)
  expect(departureTrafficPosition(frames[at('lastShoulder')])).toBe('ahead')
  expect(at('moved')).toBe(end.movingSince)
  expect(frames.slice(0,at('overlap')).every(besideTrafficPath)).toBe(true)
  expect(besideTrafficPath(frames[at('overlap')])).toBe(false)
  const reading=(key:string)=>guide.describe(frames[at(key)]).reading
  expect(reading('mirror')).toContain('Other car behind')
  expect(reading('lastMirror')).toContain('1.65 s before moving off')
  expect(reading('lastShoulder')).toContain('Other car fully ahead')
  expect(reading('moved')).toMatch(/^Yellow car · 0\.2 km\/h/)
  expect(guide.describe(end).message).toContain('Your result is unchanged')
})

it('counts distinct checks up to first movement and never reports future movement in a partial drive',()=>{
  const record=original()
  const check={...neutral,check:'mirror-left' as const}
  record.inputs.push(check,check,check)
  const guide=()=>departureGuide(reconstruct(record),'en')!
  expect(guide().checks.map(c=>c.key)).toEqual(['mirror'])
  record.inputs.push(neutral,check,neutral,check)
  expect(guide().checks).toMatchObject([{key:'mirror',tick:1},{key:'lastMirror',tick:7}])
  expect(guide().describe(reconstruct(record).at(-1) as DepartureState).reading).not.toContain('before moving off')
  for(let i=0;i<20;i++) record.inputs.push({...neutral,gas:true})
  record.inputs.push(check,{...neutral,check:'shoulder-left'})
  expect(guide().checks.find(c=>c.key==='lastMirror')).toMatchObject({tick:7})
  expect(guide().checks.some(c=>c.key==='missing-shoulder')).toBe(true)
  expect(guide().timeline.some(c=>c.key==='late-shoulder')).toBe(true)
})

it('excludes unrelated and authored recordings',()=>{
  expect(departureExample(newRecording())).toBeUndefined()
  expect(departureExample(authoredRecording(roundaboutDraft('standard')))).toBeUndefined()
})
