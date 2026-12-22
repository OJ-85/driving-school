import {beforeAll,expect,it} from 'vitest'
import {roundaboutDraft} from '../src/content/authored-scenario'
import {prepareCollisions} from '../src/sim/collisions'
import {authoredRecording,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import type {RoundaboutState} from '../src/sim/roundabout'
import {roundaboutExample} from '../src/sim/roundabout-example'
import {circulatingAtEntry,circulatingPose,roundabout,roundaboutRoute} from '../src/sim/roundabout-road'
import {outerCarPosition} from '../src/sim/two-lane-roundabout'
import {HZ,neutral} from '../src/sim/vehicle'
import {roundaboutGuide} from '../src/view/roundabout-guide'
import {toYieldMarkings} from '../src/view/roundabout-measurements'

beforeAll(prepareCollisions)

it.each(Object.values(roundabout.scenarios))('compares $id without disrupting the other car',variant=>{
  for (const seed of [0,85,1972,123456,2147483647]) {
    const source=newRecording(seed,variant.id)
    source.inputs.push({...neutral,gas:true})
    const original=structuredClone(source)
    const demo=roundaboutExample(source)!
    expect(source).toEqual(original)
    const frames=reconstruct(demo) as RoundaboutState[]
    expect(frames[0]).toEqual(startRecording(source))
    const last=frames.at(-1)!
    expect(last).toMatchObject({outcome:'finished',phase:'exit',events:[],signal:'off'})
    expect(frames.every(f=>!f.braking && f.trafficSpeed===f.trafficCruise)).toBe(true)
    const guide=roundaboutGuide(frames,'en','Yellow car')!
    const at=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
    const order=(keys:string[])=>expect(keys.map(at).every((tick,i,ticks)=>!i || tick>ticks[i-1])).toBe(true)
    expect(guide.describe(last).message).toContain('Your result is unchanged')
    expect(guide.describe(last).reading).toMatch(/^Yellow car/)
    expect(frames.slice(at('indicate'),at('leave')+1).every(f=>f.signal==='right')).toBe(true)
    if (last.dual) {
      order(['firstMirror','mirror','shoulder','laneSignal','change','outer','indicate','leave'])
      expect(guide.describe(frames[at('firstMirror')]).reading).toContain('Behind')
      expect(guide.describe(frames[at('mirror')]).reading).toContain('Ahead')
      expect(frames.slice(0,at('mirror')).some(f=>outerCarPosition(f)==='beside')).toBe(true)
      expect(frames.slice(at('laneSignal'),at('outer')).every(f=>f.signal==='right')).toBe(true)
      expect(at('indicate')-at('outer')).toBeGreaterThanOrEqual(HZ)
      expect(frames.slice(at('outer'),at('indicate')).every(f=>f.signal==='off')).toBe(true)
    } else {
      order(['lookLeft','brake','passing','lastLook','passed','entry','leave','indicatorOff'])
      expect(toYieldMarkings(frames[at('passed')])).toBeGreaterThan(0)
      const recheck=frames[at('lastLook')]
      expect(recheck.gaze).toBe('left')
      expect(circulatingAtEntry(circulatingPose(recheck.trafficDistance))).toBe('passing')
      const exit=roundaboutRoute(variant.id).exitNumber
      if (exit===1) order(['indicate','entry'])
      else order([exit===2?'first':'second','indicate','leave'])
    }
  }
})

it('counts distinct checks and never promotes one held glance to a second check',()=>{
  for (const scenario of [roundabout.scenarios.twoLane,roundabout.scenarios.first]) {
    const source=newRecording(85,scenario.id)
    const dual=scenario.id===roundabout.scenarios.twoLane.id
    for (let i=0;i<20;i++) source.inputs.push(dual ? {...neutral,check:'mirror-right'} : {...neutral,look:-1})
    const marks=()=>roundaboutGuide(reconstruct(source),'en')!.timeline.map(m=>m.key)
    expect(marks()).toEqual([dual?'mirror':'lookLeft'])
    source.inputs.push(neutral,source.inputs[0])
    expect(marks()).toEqual(dual?['firstMirror','mirror']:['lookLeft','lastLook'])
  }
})

it.each([1,2,38,74] as const)('replays the original simulation for version %s',version=>{
  const source={...newRecording(85,roundabout.scenarios.standard.id),version}
  const demo=roundaboutExample(source)!
  expect(demo.version).toBe(version)
  expect(demo).toEqual(roundaboutExample(source))
  expect(reconstruct(demo).at(-1)).toMatchObject({outcome:'finished',events:[]})
})

it('excludes edited roundabouts and unrelated exercises',()=>{
  expect(roundaboutExample(authoredRecording(roundaboutDraft('standard')))).toBeUndefined()
  expect(roundaboutExample(newRecording())).toBeUndefined()
})
