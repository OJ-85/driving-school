import {expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {thawContact,thawWheelNames,trackThaw} from '../src/sim/gravel-thaw'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {startRuralTour,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {neutral,steerToLane,type Input} from '../src/sim/vehicle'

const id='soratie-kelirikko'
function drive(controls:(s:RuralTourState)=>Partial<Input>) {
  const recording=newRecording(85,id)
  const start=startRecording(recording)
  if (start.world!=='rural-tour') throw Error('Expected Soratie')
  let s=start
  while (s.outcome==='driving') {
    const input={...neutral,...controls(s)}
    recording.inputs.push(input)
    s=stepRuralTour(s,input)
  }
  expect(s.outcome).toBe('finished')
  const frames=reconstruct(recording)
  expect(frames.at(-1)).toEqual(s)
  for(const entry of s.thaw!.entries) {
    const at=frames[entry.tick], before=frames[entry.tick-1]
    if(at.world!=='rural-tour' || before.world!=='rural-tour') throw Error('Expected gravel replay')
    expect(before.thaw!.patch).toBeNull()
    expect(at.thaw!.wheelMask).toBe(entry.wheelMask)
    expect(at.speed).toBe(entry.speed)
  }
  return s
}
function pace(s:RuralTourState, target:number) {
  return {gas:s.speed<target,brake:s.speed>target+.3}
}
it('crosses the rut with the right tyres and the depression with the left tyres at a slow pace',()=>{
  const s=drive(s=>pace(s,4.7))
  expect(s.events).toEqual([])
  expect(s.thaw!.entries.map(e=>thawWheelNames(e.wheelMask))).toEqual(['oikea eturengas','vasen eturengas'])
  expect(thawWheelNames(thawContact({x:s.x,z:-193,heading:0}).wheelMask)).toBe('oikea eturengas, oikea takarengas')
  expect(thawWheelNames(thawContact({x:s.x,z:-247,heading:Math.PI}).wheelMask)).toBe('oikea eturengas, oikea takarengas')
})
it('flags each fast crossing once even when travelling below the posted speed limit',()=>{
  const s=drive(s=>pace(s,9.5))
  expect(s.events.map(e=>[e.rule,e.patch,e.tick])).toEqual(s.thaw!.entries.map(e=>['roughSpeed',e.index,e.tick]))
  expect(s.events).toHaveLength(2)
  expect(assess(s).suggestion).toBe(id)
})
it('allows a firm line around both defects within the unmarked right half',()=>{
  const s=drive(s=>({...pace(s,7),steer:steerToLane(s,s.distance<212 ? 1.18 : 3.04)}))
  expect(s.events).toEqual([])
  expect(s.thaw!.entries).toEqual([])
})
it('detects acceleration above the target after a slow entry',()=>{
  const s=drive(s=>pace(s,s.distance<179 || s.distance>210 ? 4.7 : 9.5))
  expect(s.events.map(e=>[e.rule,e.patch])).toEqual([['roughSpeed',0]])
  expect(s.events[0].tick).toBeGreaterThan(s.thaw!.entries[0].tick)
})
it('increases rolling resistance and limits hard braking when two tyres are in the rut',()=>{
  function step(at:number,braking:boolean) {
    const s=startRuralTour(85,id)
    Object.assign(s,{distance:at,z:-at,speed:8,brake:Number(braking)})
    s.thaw=trackThaw(s.thaw!,s,0)
    return stepRuralTour(s,{...neutral,brake:braking}).speed
  }
  expect(step(193,false)).toBeLessThan(step(160,false))
  expect(step(193,true)).toBeGreaterThan(step(160,true))
})
