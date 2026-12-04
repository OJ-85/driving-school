import {expect,it} from 'vitest'
import {assess} from '../src/learning/assessment'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {ruralTraffic,ruralTourCue,ruralVoiceCue,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {neutral,type Input} from '../src/sim/vehicle'

const id='harjuntie-ennakoiva'
function drive(pedals:(s:RuralTourState)=>Partial<Input>) {
  const record=newRecording(85,id)
  const start=startRecording(record)
  if(start.world!=='rural-tour') throw Error('Expected Harjuntie')
  expect(ruralTraffic(start,500)).toEqual([])
  expect(ruralVoiceCue(start)).toBeUndefined()
  let s=start
  while(s.outcome==='driving'){
    const input={...neutral,...pedals(s)}
    record.inputs.push(input)
    s=stepRuralTour(s,input)
  }
  expect(s.outcome).toBe('finished')
  const replay=reconstruct(record)
  expect(replay.at(-1)).toEqual(s)
  const {tick}=s.economy!.limitEntry!
  const before=replay[tick-1], at=replay[tick]
  if(at.world!=='rural-tour' || before.world!=='rural-tour') throw Error('Wrong replay')
  expect(before.distance+2.2).toBeLessThan(440)
  expect(at.distance+2.2).toBeGreaterThanOrEqual(440)
  expect(at.speed).toBe(s.economy!.limitEntry!.speed)
  expect(ruralTourCue(at)).toContain('Kylätietä')
  return s
}
const cruise=(s:RuralTourState)=>({gas:s.speed<(s.distance<260 ? 14 : 10.6)})
it('finishes a smooth drive with a lawful sign speed and no cycle from approach braking',()=>{
  const s=drive(s=>s.distance>310 && s.distance<315 ? {brake:true} : cruise(s))
  expect(s.events).toEqual([])
  expect(s.economy!.cycles).toBe(0)
  expect(s.economy!.limitEntry!.speed*3.6).toBeLessThan(40)
  expect((s.economy!.maxSpeed-s.economy!.minSpeed)*3.6).toBeLessThan(2)
})
it('counts two separate brake-and-reaccelerate cycles on the clear straight',()=>{
  const s=drive(s=>(s.tick>=60 && s.tick<100 || s.tick>=425 && s.tick<465) ? {brake:true} : cruise(s))
  expect(s.events.map(e=>e.rule)).toEqual(['speedCycle','speedCycle'])
  expect(s.economy!.cycles).toBe(2)
  expect(assess(s).suggestion).toBe(id)
})
it('keeps minor brake corrections and a sustained change of pace out of the cycle count',()=>{
  const s=drive(s=>s.tick===50 || s.tick>=250 && s.tick<284 ? {brake:true} : {gas:s.speed<(s.tick<250?14:10.4)})
  expect(s.events).toEqual([])
  expect(s.economy!.cycles).toBe(0)
})
it('marks a late slowdown at the sign even when the learner corrects it immediately',()=>{
  const s=drive(s=>s.distance<438 ? {gas:s.speed<11.3} : {gas:s.speed<10.5,brake:s.speed>10.9})
  expect(s.events).toEqual([{rule:'limit',section:1,tick:s.economy!.limitEntry!.tick}])
  expect(s.economy!.limitEntry!.speed*3.6).toBeGreaterThan(40)
})
