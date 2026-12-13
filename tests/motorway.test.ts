import {beforeAll,expect,it} from 'vitest'
import {motorway,motorwayBoardLimit,validateMotorway,winterMotorway} from '../src/content/motorway-road'
import {motorwayLimit,motorwayLimitChanges,motorwaySteering,startMotorway,stepMotorway} from '../src/sim/motorway'
import {neutral,type Input} from '../src/sim/vehicle'
import {newRecording,reconstruct} from '../src/sim/replay'
import {prepareCollisions} from '../src/sim/collisions'
import {driveReport,packReplay,unpackReplay} from '../src/learning/history'
import {debugNetwork} from '../src/view/debug-network'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {motorwayCue} from '../src/view/exercises'
import {savedTranslatedTask} from '../src/view/saved-lesson'

beforeAll(prepareCollisions)
const variant=motorway.scenarios.koivula
const start=(seed=85)=>startMotorway(seed,variant)
function drive(exit=true,checks=true,route=variant,cruise=23) {
  const recording=newRecording(85,route.id)
  let s=startMotorway(85,route)
  while(s.outcome==='driving') {
    const ramp=s.phase==='exit'
    const reduced = motorwayBoardLimit(s) === winterMotorway.variableSign.limit
    const target = ramp ? 15.7 : reduced ? 21 : cruise
    const input:Input={...neutral,gas:s.tick>300 && s.speed<target,brake:(ramp || reduced) && s.speed>target+0.3,steer:motorwaySteering(s)}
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
it.each(Object.values(motorway.scenarios))('keeps the earned strengths and grades for $id in saved feedback',route=>{
  const {s}=drive(true,true,route,route.limit===120?33:23)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const report=driveReport(s,route.id,route.title)
  expect(savedTranslatedTask(report)?.id).toBe(route.id)
  const original=report.assessment
  expect(original.scores.filter(row=>row.strength)).toHaveLength(Object.keys(route.goals).length)
  for(const language of ['sv','en'] as const) {
    const saved=translateSavedAssessment(original,s,language)
    expect(saved).toEqual(assess(s,language))
    for(const [i,row] of original.scores.entries()){
      const score=saved.scores[i]
      expect(score.grade).toBe(row.grade)
      if(row.strength) {
        expect(score.strength).toBeTruthy()
        expect(score.strength).not.toBe(row.strength)
      } else expect(score.strength).toBeUndefined()
    }
  }
  expect(report.assessment).toEqual(assess(s,'fi'))
})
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
it('drives the summer route at motorway speed and restores both posted limits in replay',()=>{
  const {s,recording}=drive(true,true,motorway.scenarios.summer,33)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const frames=reconstruct(unpackReplay(packReplay(recording)))
  const peak=Math.max(...frames.map(f=>f.speed*3.6))
  expect(peak).toBeGreaterThan(118)
  expect(peak).toBeLessThanOrEqual(120)
  const limits=frames.flatMap(f=>f.world==='motorway' ? [motorwayLimit(f)] : [])
  expect([...new Set(limits)]).toEqual([120,60])
  expect(motorwayLimitChanges(frames.filter(f=>f.world==='motorway'))).toEqual([
    {tick:frames.findIndex(f=>f.z<=motorway.map.rampSignZ),limit:60,ahead:false},
  ])
  expect(frames.at(-1)).toEqual(s)
})

it('assesses the same through-lane speed against the limit posted for each route',()=>{
  function stepAtSpeed(route:typeof variant,speed:number) {
    return stepMotorway({...startMotorway(85,route),phase:'main',x:1.9,z:-130,speed,speedTicks:59,traffic:[]},neutral)
  }
  expect(stepAtSpeed(variant,32).events.map(e=>e.rule)).toContain('speed')
  expect(stepAtSpeed(motorway.scenarios.summer,32).events).toEqual([])
  expect(stepAtSpeed(motorway.scenarios.summer,34).events.map(e=>e.rule)).toContain('speed')
  const file=structuredClone(motorway)
  file.scenarios.summer.traffic[0].speed=35
  expect(()=>validateMotorway(file)).toThrow()
})

it('changes the winter sign in advance and applies its limit at the post, including in saved replay',()=>{
  const {s,recording}=drive(true,true,winterMotorway,26)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  const frames=reconstruct(unpackReplay(packReplay(recording))).filter(f=>f.world==='motorway')
  expect(frames.at(-1)).toEqual(s)
  expect([...new Set(frames.map(f=>motorwayBoardLimit(f)))]).toEqual([100,80])
  expect([...new Set(frames.map(f=>motorwayLimit(f)))]).toEqual([100,80,60])
  const {z,changesAtZ}=winterMotorway.variableSign
  const changed=frames.findIndex(f=>f.z<=changesAtZ),passed=frames.findIndex(f=>f.z<=z)
  expect(motorwayLimitChanges(frames)).toEqual([
    {tick:changed,limit:80,ahead:true},
    {tick:passed,limit:80,ahead:false},
    {tick:frames.findIndex(f=>f.z<=motorway.map.rampSignZ),limit:60,ahead:false},
  ])
  for(const [language,cue] of [['fi','Vaihtuva merkki näyttää'],['sv','Det variabla märket visar'],['en','The variable sign shows']] as const) {
    expect(motorwayCue(frames[changed-1],undefined,language)).not.toContain('80 km/h')
    expect(motorwayCue(frames[changed],undefined,language)).toContain(cue+' 80 km/h')
    expect(motorwayCue({...frames[changed],phase:'merging'},undefined,language)).toContain(cue+' 80 km/h')
    expect(motorwayCue(frames[passed-1],undefined,language)).toContain(cue+' 80 km/h')
    expect(motorwayCue(frames[passed],undefined,language)).not.toContain('80 km/h')
  }
  expect(frames.some(f=>f.z<changesAtZ && f.z>z && motorwayBoardLimit(f)===80 && motorwayLimit(f)===100)).toBe(true)
  function boardOnMap(z:number) {
    return debugNetwork({...s,z}).find(shape=>shape.kind==='speed-limit' && shape.points[0].z===winterMotorway.variableSign.z)
  }
  expect(boardOnMap(changesAtZ+1)).toMatchObject({limit:100})
  expect(boardOnMap(changesAtZ)).toMatchObject({limit:80})
  expect(motorwayBoardLimit(start())).toBeNull()
  const at={...startMotorway(85,winterMotorway),phase:'main' as const,x:1.9,z,speed:25,speedTicks:59,traffic:[]}
  expect(stepMotorway({...at,z:z+1},neutral).events).toEqual([])
  const violation=stepMotorway(at,neutral)
  expect(assess(violation).events[0]).toMatchObject({section:'8 § ja liite 3.3, C32',lawCheckedOn:expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)})
  expect(motorwayLimit({...at,z:z+0.01})).toBe(100)
  expect(motorwayLimit(at)).toBe(80)
  const file=structuredClone(motorway)
  file.scenarios.winter.variableSign.changesAtZ=z-1
  expect(()=>validateMotorway(file)).toThrow()
})

it('grades each side independently and ends a missed exit on the through road',()=>{
  expect(drive(true,false).s.events.map(e=>e.rule)).toEqual(['mergeLook','exitLook'])
  const {s,recording}=drive(false)
  expect(motorwayLimitChanges(reconstruct(recording).filter(f=>f.world==='motorway'))).toEqual([])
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
