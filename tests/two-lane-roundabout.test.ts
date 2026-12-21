import {beforeAll,expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {twoLaneRoundabout} from '../src/content/road-scenarios'
import {readTwoLaneRoundabout} from '../src/content/roundabout-network'
import {prepareCollisions} from '../src/sim/collisions'
import {newRecording,startRecording,reconstruct} from '../src/sim/replay'
import {roundaboutSteering,roundabout,circulatingPose,circularPose,nearPuistotieExit} from '../src/sim/roundabout-road'
import {startRoundabout,stepRoundabout,type RoundaboutState} from '../src/sim/roundabout'
import {bodyPoint,neutral,type Input} from '../src/sim/vehicle'
import {roundaboutCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const variant=roundabout.scenarios.twoLane
it('distinguishes the lane-change indicator from the later exit signal',()=>{
  let s=startRoundabout(85,variant)
  const key=(action:string)=>'test-'+action
  expect(roundaboutCue({...s,hazardsSince:0},key,'en')).toContain('hazard lights (test-hazardLights)')
  expect(roundaboutCue(s,key,'en',false)).toBe('Leave from the outer lane onto Puistotie heading north.')
  let changeHeld=false,reset=false,changePrompts=0,exitPrompts=0,exitHeld=false
  while(s.outcome==='driving'){
    const cue=roundaboutCue(s,key,'en')
    const input:Input={...neutral,gas:s.speed<4.2,steer:roundaboutSteering(s)}
    if(s.tick===408) input.check='mirror-right'
    if(s.tick===420) input.check='shoulder-right'
    if(s.signal==='right' && !s.dual!.exiting) {
      expect(cue).toContain('Keep the right indicator on')
      expect(cue).not.toContain('test-signalRight')
      if(s.dual!.outerAt===null) changeHeld=true
      else exitHeld=true
    }
    if(s.tick===s.dual!.outerAt) reset=s.signal==='off'
    if(cue.includes('(test-signalRight)')) {
      if(s.dual!.outerAt===null) {
        expect(cue).toContain('Prepare to move into the outer lane')
        changePrompts++
      } else {
        expect(cue).toContain('Puistotie is the next exit')
        exitPrompts++
      }
      input.signal='right'
    }
    s=stepRoundabout(s,input)
  }
  expect(s).toMatchObject({outcome:'finished',events:[]})
  expect(changePrompts).toBe(1)
  expect({changeHeld,reset,exitPrompts,exitHeld}).toEqual({changeHeld:true,reset:true,exitPrompts:1,exitHeld:true})
})
function drive(change:number,observe=true,signalExit=true) {
  const record=newRecording(85,variant.id)
  const start=startRecording(record)
  if(start.world!=='roundabout'||!start.dual) throw Error('Expected Asemanaukio')
  let s:RoundaboutState=start
  while(s.outcome==='driving'){
    const angle=Math.atan2(s.x,s.z)
    const input:Input={...neutral,gas:s.speed<4.2,steer:roundaboutSteering(s)}
    if(observe && s.tick===change+8) input.check='mirror-right'
    if(observe && s.tick===change+20) input.check='shoulder-right'
    if(s.tick===change+26) input.signal='right'
    if(s.dual!.outerAt!==null && angle>1.65 && s.signal!=='right'){
      if(signalExit && angle<2.35) input.signal='right'
      if(!signalExit) input.steer=roundaboutSteering({...s,signal:'right'})
    }
    record.inputs.push(input)
    s=stepRoundabout(s,input)
  }
  expect(reconstruct(record).at(-1)).toEqual(s)
  return s
}
it.each([400,2300])('can wait for a gap or take another circuit before leaving for Puistotie, tick %i',change=>{
  const s=drive(change)
  expect(s).toMatchObject({outcome:'finished',events:[],dual:{exiting:true}})
  expect(s.dual!.outerAt!).toBeGreaterThan(s.dual!.changeAt!)
  expect(-s.z).toBeGreaterThanOrEqual(variant.layout.finishDistance)
})
it('distinguishes a forced brake from an actual side collision',()=>{
  const cut=drive(0)
  expect(cut).toMatchObject({outcome:'finished',events:[{rule:'outerGap'}]})
  expect(assess(cut).suggestion).toBe(variant.id)
  const hit=drive(30)
  expect(hit.outcome).toBe('collision')
  expect(hit.events.map(e=>e.rule)).toEqual(['outerGap','contact'])
})
it('measures a close lane change independently of the circulating driver braking',()=>{
  const s=drive(15)
  expect(s.outcome).toBe('finished')
  expect(s.events.map(e=>e.rule)).toEqual(['outerGap','nearMiss'])
  const pass=s.events.find(e=>e.rule==='nearMiss')!
  expect(pass.tick).toBe(236)
  expect(Math.round(pass.closePass!.gap*100)).toBe(48)
  expect(Math.round(pass.closePass!.speedKmh)).toBe(15)
})
it('locates the inside edge of a rotated car between its corners',()=>{
  const start=startRecording(newRecording(85,variant.id)) as RoundaboutState
  const {islandRadius}=variant.layout
  for (const angle of [0,0.7,-1.3]) {
    const state={...start,...circularPose(islandRadius+0.85,angle),speed:0,gear:'P' as const}
    for(const x of [-0.9,0.9]) for(const z of [-2.2,2.2]) {
      const corner=bodyPoint(state,x,z)
      expect(Math.hypot(corner.x,corner.z)).toBeGreaterThan(islandRadius)
    }
    expect(stepRoundabout(state,neutral)).toMatchObject({outcome:'off-route',events:[{rule:'route',tick:1}]})
    expect(stepRoundabout(state,neutral,2).outcome).toBe('driving')
    const clear={...state,...circularPose(islandRadius+0.95,angle)}
    expect(stepRoundabout(clear,neutral).outcome).toBe('driving')
  }
})
it('finishes the lane change once the entire inside flank clears the divider',()=>{
  const start=startRecording(newRecording(85,variant.id)) as RoundaboutState
  const other=circulatingPose(start.trafficDistance,variant.id)
  const angle=Math.atan2(other.x,other.z)+Math.PI
  const state={...start,...circularPose(twoLaneRoundabout.divider+0.85,angle),speed:0,gear:'P' as const,
    dual:{...start.dual!,changing:true,changeAt:0},signal:'right' as const}
  expect(stepRoundabout(state,neutral)).toMatchObject({outcome:'driving',dual:{outerAt:null,changing:true},signal:'right'})
  expect(stepRoundabout(state,neutral,2).dual!.outerAt).toBe(1)
  const clear={...state,...circularPose(twoLaneRoundabout.divider+0.95,angle)}
  expect(stepRoundabout(clear,neutral)).toMatchObject({dual:{outerAt:1,changing:false},signal:'off'})
})
it('requires a separate exit signal after the lane change has finished',()=>{
  const s=drive(400,true,false)
  expect(s).toMatchObject({outcome:'finished',events:[{rule:'signal'}]})
})
it('keeps guiding along the outer lane when the driver signals too late for Puistotie',()=>{
  const start=startRecording(newRecording(85,variant.id))
  if(start.world!=='roundabout'||!start.dual) throw Error('Expected Asemanaukio')
  const s={...start,...circularPose(variant.layout.laneRadius,3.05),dual:{...start.dual,outerAt:320}}
  expect(nearPuistotieExit(s)).toBe(false)
  expect(roundaboutSteering({...s,signal:'right'})).toBe(roundaboutSteering({...s,signal:'off'}))
})
it('checks the right mirror and shoulder before crossing the divider',()=>{
  const s=drive(400,false)
  expect(s).toMatchObject({outcome:'finished',events:[{rule:'outerCheck',tick:s.dual!.changeAt}]})
})
it('scores an unsignalled lane change from actual steering inputs',()=>{
  const start=startRecording(newRecording(85,variant.id))
  if(start.world!=='roundabout') throw Error('Expected roundabout')
  let s=start
  while(s.outcome==='driving' && s.dual!.changeAt===null){
    const steer=s.tick>=430 ? 1 : roundaboutSteering(s)
    s=stepRoundabout(s,{...neutral,gas:s.speed<4.2,steer,check:s.tick===410?'mirror-right':s.tick===420?'shoulder-right':undefined})
  }
  expect(s.events).toContainEqual({rule:'outerSignal',tick:s.dual!.changeAt})
})
it('keeps the adjacent vehicle in the outer lane and rejects unusable lane widths',()=>{
  for(const distance of [-9,0,50,500]){
    const actor=circulatingPose(distance,variant.id)
    expect(Math.hypot(actor.x,actor.z)).toBeCloseTo(variant.layout.laneRadius)
  }
  const bad=structuredClone(roundabout)
  bad.scenarios.twoLane.layout.innerLaneRadius=bad.scenarios.twoLane.layout.laneRadius-.5
  expect(()=>readTwoLaneRoundabout(bad)).toThrow('.layout')
})
