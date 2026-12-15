import {beforeAll,expect,it} from 'vitest'
import {freeCrossing,freeDriveId} from '../src/content/free-driving'
import {cycleCrossingId} from '../src/content/cycle-crossing-practice'
import {eventsFor} from '../src/learning/assessment'
import {packReplay} from '../src/learning/history'
import {pedestrianRadius,prepareCollisions} from '../src/sim/collisions'
import {crossings} from '../src/sim/crossing'
import {type FreeDriveState} from '../src/sim/free-driving'
import {playRecording} from '../src/sim/headless'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {freeDriveGuide} from '../src/view/free-drive-guide'
import {freeRoute} from './free-route'
import {checkRulePair} from './rule-pair'

beforeAll(prepareCollisions)

const approach=(release:number)=>freeRoute(undefined,1680,t=>({gas:t>240 && (t<release || t%100<18)}))

// The approach is straight, so measure clearance independently along the two body axes.
function gap(s:FreeDriveState) {
  const x=Math.max(0,Math.abs(s.x-s.walker!.x)-.9)
  const z=Math.max(0,Math.abs(s.z-freeCrossing.z)-2.2)
  return Math.hypot(x,z)-pedestrianRadius
}

it.each([384,396])('uses the closest pedestrian frame when releasing the accelerator at %i',async release=>{
  const clean=approach(383),bad=approach(release)
  const {faultFrames,feedback}=checkRulePair(clean,bad,'walkerNearMiss',crossings.rules.nearMiss,1)
  const event=bad.state.events[0],tick=feedback.tick,closest=faultFrames[tick]
  if(event.rule!=='walkerNearMiss') throw Error('Expected pedestrian near miss')
  expect(gap(closest)).toBe(Math.min(...faultFrames.map(gap)))
  expect(event.closePass).toEqual({gap:gap(closest),speedKmh:closest.speed*3.6})
  expect(event.position).toEqual({x:closest.x,z:closest.z})
  expect(closest.events).toEqual([])
  expect(faultFrames[tick+1].events).toEqual([event])
  for(const lang of ['fi','sv','en'] as const) {
    const guide=freeDriveGuide(faultFrames,lang,bad.record.inputs)!
    const [row]=eventsFor(bad.state,lang)
    expect(row).toMatchObject({practiceId:crossings.scenarios.walking.id,tick})
    expect(guide.describe(closest).message).toBe(row.tip)
    expect(guide.timeline.find(m=>m.key.startsWith('walkerNearMiss-'))?.tick).toBe(tick)
  }
  expect((await playRecording(packReplay(bad.record),tick)).state).toEqual(closest)
  for(const version of [24,30,33] as const) {
    const old=reconstruct({...bad.record,version}).at(-1) as FreeDriveState
    expect(old.events).toEqual([{rule:'walkerNearMiss',street:'Keskuskatu',closePass:event.closePass,tick:tick+1}])
    expect(old.walker).toEqual(bad.state.walker)
  }
})

it('distinguishes a very close pass from pedestrian contact one accelerator tick later',()=>{
  const hit=approach(397)
  const {faultFrames,feedback}=checkRulePair(approach(383),hit,'walkerContact',crossings.rules.contact,1)
  expect(hit.state.outcome).toBe('collision')
  expect(hit.state.tick).toBe(feedback.tick)
  expect(gap(faultFrames[feedback.tick-1])).toBeGreaterThan(0)
  expect(gap(hit.state)).toBeLessThanOrEqual(0)
  expect(approach(396).state.events.map(e=>e.rule)).toEqual(['walkerNearMiss'])
})

it('detects an obstructed crossing even when the car then backs away and lets the walker finish',()=>{
  const brakeAt=(start:number)=>freeRoute(undefined,2370,(t,s)=>({
    gas:t>240 && (t<start ? s.speed<8 : t>=1360 && t<1450 || t>=2110 && s.speed<4),
    brake:t>=start && t<1360 || t>=1450 && t<2110,
    steer:t>=955 && t<974 ? -1 : t>=974 && t<993 ? 1 : 0,
    selectGear:t===1340 ? 'R' : t===2080 ? 'D' : undefined,
  }))
  const {cleanFrames,faultFrames,feedback}=checkRulePair(brakeAt(1156),brakeAt(1157),'walkerYield',crossings.rules.yield,2)
  expect(cleanFrames.every(f=>!f.walker!.blocked)).toBe(true)
  expect(faultFrames[feedback.tick].walker!.blocked).toBe(true)
  expect(faultFrames[feedback.tick].walker!.x).toBe(faultFrames[feedback.tick-1].walker!.x)
  for(const frames of [cleanFrames,faultFrames]) {
    expect(frames.at(-1)!.walker).toMatchObject({x:freeCrossing.endX,blocked:false})
    expect(frames.at(-1)!.z).toBeLessThan(freeCrossing.z-4)
  }
})

it('keeps the free driving timing version separate from cycle practice',()=>{
  const record=newRecording(85,freeDriveId)
  expect(record.version).toBe(66)
  expect(startRecording({...record,version:64})).toMatchObject({walkerPassAtMinimum:true})
  expect(newRecording(85,cycleCrossingId).version).toBe(33)
  expect(()=>startRecording({...newRecording(85,cycleCrossingId),version:record.version})).toThrow()
})
