import {beforeAll,expect,it} from 'vitest'
import {motorway,validateMotorway} from '../src/content/motorway-road'
import {motorwayLimit,motorwaySteering,startMotorway,stepMotorway} from '../src/sim/motorway'
import {neutral,type Input} from '../src/sim/vehicle'
import {newRecording,reconstruct} from '../src/sim/replay'
import {prepareCollisions} from '../src/sim/collisions'
import {packReplay,unpackReplay} from '../src/learning/history'
import {assess} from '../src/learning/assessment'

beforeAll(prepareCollisions)
const variant=motorway.scenarios.koivula
const start=(seed=85)=>startMotorway(seed,variant)
function drive(exit=true,checks=true) {
  const recording=newRecording(85,variant.id)
  let s=start()
  while(s.outcome==='driving') {
    const ramp=s.phase==='exit'
    const input:Input={...neutral,gas:s.tick>300 && s.speed<(ramp?15.7:23),brake:ramp && s.speed>16,steer:motorwaySteering(s)}
    if(checks && s.tick===342) input.check='mirror-left'
    if(checks && s.tick===365) input.check='shoulder-left'
    if(s.tick===380) input.signal='left'
    if(checks && s.z< -220 && s.z> -240) input.check='mirror-right'
    if(checks && s.z<= -240 && s.z> -260) input.check='shoulder-right'
    if(exit && s.z<= -260 && s.phase==='main' && s.signal!=='right') input.signal='right'
    recording.inputs.push(input)
    s=stepMotorway(s,input)
  }
  return {s,recording}
}
it('joins a moving gap, takes the signed exit and reproduces the saved drive',()=>{
  const {s,recording}=drive()
  expect(s).toMatchObject({outcome:'finished',phase:'exit',events:[]})
  const frames=reconstruct(unpackReplay(packReplay(recording)))
  expect(frames[s.mergedAt!]).toMatchObject({phase:'main'})
  expect(frames[s.exitAt!]).toMatchObject({phase:'exit'})
  expect(motorwayLimit(s)).toBe(60)
  expect(frames.at(-1)).toEqual(s)
  expect(start(19).traffic).not.toEqual(start(85).traffic)
})
it('grades each side independently and ends a missed exit on the through road',()=>{
  expect(drive(true,false).s.events.map(e=>e.rule)).toEqual(['mergeLook','exitLook'])
  const {s}=drive(false)
  expect(s.outcome).toBe('off-route')
  expect(s.events.map(e=>e.rule)).toEqual(['missedExit'])
  expect(assess(s).events[0].title).toBe(motorway.rules.missedExit.title)
})
it('detects an unsignalled cut-in, an occupied gap and a sustained excess ramp speed',()=>{
  const initial=start(), follower=initial.traffic[1]
  const cutIn=stepMotorway({...initial,x:3.60,speed:14,traffic:[{...follower,z:initial.z+13}]},neutral)
  expect(cutIn.traffic[0].braking).toBe(true)
  expect(cutIn.events.map(e=>e.rule)).toEqual(expect.arrayContaining(['mergeSignal','yield']))
  const contact=stepMotorway({...initial,x:follower.x,z:follower.z},neutral)
  expect(contact.outcome).toBe('collision')
  const ramp={...initial,x:13,z:-524,phase:'exit' as const,speed:22,speedTicks:59,traffic:[]}
  expect(stepMotorway(ramp,neutral).events.map(e=>e.rule)).toContain('speed')
  expect(motorwayLimit({...ramp,x:1.9})).toBe(100)
  expect(stepMotorway({...initial,phase:'main',x:3,z:-325},neutral).events.map(e=>e.rule)).toContain('exitSignal')
})
it('rejects invalid motorway geometry and ends a drive that leaves the pavement',()=>{
  const file=structuredClone(motorway)
  file.map.exitFullZ=file.map.exitStartZ+1
  expect(()=>validateMotorway(file)).toThrow()
  expect(stepMotorway({...start(),x:14},neutral)).toMatchObject({outcome:'off-route',events:[{rule:'route'}]})
  expect(stepMotorway({...start(),speed:-1,gear:'R'},neutral).outcome).toBe('danger')
  expect(stepMotorway({...start(),tick:motorway.triggers.timeLimitSeconds*60-1},neutral).outcome).toBe('timeout')
})
