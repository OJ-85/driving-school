import {expect,it} from 'vitest'
import {nightDraft} from '../src/content/authored-night'
import {nightRoad,type NightState,type NightVariant} from '../src/sim/night-road'
import {authoredRecording,newRecording,reconstruct} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {nightGuide} from '../src/view/night-guide'

function review(variant:NightVariant,count:number,controls:(tick:number)=>Partial<Input>) {
  const record=newRecording(nightRoad.seed,nightRoad.scenarios[variant].id)
  record.inputs=Array.from({length:count},(_,i)=>({...neutral,gas:true,...controls(i+1)}))
  const frames=reconstruct(record) as NightState[]
  const guide=nightGuide(frames,'en',record.inputs)!
  expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
  return {frames,guide,at:(tick:number)=>guide.describe(frames[tick]).reading}
}

it('separates switches, glare risk, passing and a sighting on the same frame',()=>{
  const {guide,at}=review('meeting',600,t=>({highBeam:t<347 || t>=552,spotHazard:t===552}))
  const keys=(tick:number)=>guide.timeline.filter(m=>m.tick===tick).map(m=>m.key)
  expect(keys(347)).toEqual(['beam-347','glare-zone'])
  expect(keys(552)).toEqual(['beam-552','met','visible-552','spotted'])
  expect(at(347)).toContain('Dipped headlights\nExercise sighting range 3–32\u00a0m')
  expect(at(551)).not.toContain('Sighting recorded')
  expect(at(552)).toContain('Main beam\nExercise sighting range 3–85\u00a0m')
  expect(at(552)).toContain('Sighting recorded · 9.2 s')
  expect(at(552)).toContain('Oncoming car · Passed')
})

it('explains each rejected report without counting a held button twice',()=>{
  const {guide,at}=review('meeting',805,t=>({highBeam:false,spotHazard:[12,13,660,790,805].includes(t),look:t===660?-1:0}))
  expect(guide.observations.filter(m=>m.key.startsWith('rejected-')).map(m=>m.tick)).toEqual([12,660,790,805])
  expect(at(12)).toContain('Beyond headlight range')
  expect(at(660)).toContain('Looking away from the road ahead')
  expect(at(790)).toContain('Too close to report')
  expect(at(805)).toContain('Pedestrian · Passed')
  expect(at(805)).toContain('Sighting not recorded')
})

it('keeps distinct brake presses, gaze changes and the first accepted report in a short recording',()=>{
  const {guide,at}=review('moose',6,t=>({brake:t===1 || t===3,look:t===2?-1:0,spotHazard:t===2 || t===4 || t===6}))
  expect(guide.observations.map(m=>m.key)).toEqual([
    'visible-0','brake-1','hidden-2','rejected-2','visible-3','brake-3','spotted',
  ])
  expect(at(2)).toContain('Sighting not recorded')
  expect(at(4)).toContain('Sighting recorded')
  expect(at(6)).not.toContain('Oncoming car')
})

it('shows both findings on an unreported collision and ends the trace at contact',()=>{
  const {frames,guide}=review('reindeer',550,()=>({}))
  const end=frames.at(-1)!
  expect(end.outcome).toBe('collision')
  expect(guide.timeline.filter(m=>m.tick===end.tick).map(m=>m.key)).toContainEqual('animalContact')
  expect(guide.timeline.at(-1)).toMatchObject({key:'animalMissed',tick:end.tick})
  expect(guide.observations.find(m=>m.key==='moved')?.tick).toBe(end.animal!.startedAt)
  expect(guide.observations.some(m=>m.key==='cleared')).toBe(false)
})

it('does not round a failed report onto the exact limits of the reporting range',()=>{
  const {guide,frames}=review('meeting',1,()=>({highBeam:false,spotHazard:true}))
  const frame=frames[1]
  const read=(distance:number)=>guide.describe({...frame,z:frame.walkerZ+distance}).reading
  expect(read(32.01)).toContain('Pedestrian · > 32 m')
  expect(read(2.99)).toContain('Pedestrian · < 3 m')
})

it('uses edited traffic distances and motion from the recording',()=>{
  const source=nightDraft('meeting')
  if(source.template!=='meeting') throw Error('Expected the meeting template')
  const record=authoredRecording({...source,oncomingDistanceM:65,walkerDistanceM:50,oncomingKmh:36,walkerSpeed:1.5})
  record.inputs=Array.from({length:60},()=>({...neutral,brake:true}))
  const frames=reconstruct(record) as NightState[]
  const guide=nightGuide(frames,'en',record.inputs)!
  expect(guide.describe(frames[0]).reading).toContain('Oncoming car · 65 m')
  expect(guide.describe(frames[0]).reading).toContain('Pedestrian · 50 m')
  expect(guide.timeline[0].key).toBe('glare-zone')
  expect(guide.describe(frames[60]).reading).toContain('Pedestrian · '+(frames[60].z-frames[60].walkerZ).toFixed(1)+' m')
})
