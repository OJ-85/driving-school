import { beforeAll, expect, it } from 'vitest'
import { guidedTaskText } from '../src/content/guided-task-translations'
import { handlingText, isHandlingPractice } from '../src/content/handling-text'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { driveReport, packReplay, unpackReplay } from '../src/learning/history'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { observationLog } from '../src/sim/observation'
import { drills, startPractice, steeringGuide, stepPractice, type CourseVariant, type PracticeState } from '../src/sim/practice'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'
import { exitConfig, exitCyclistZ } from '../src/sim/vehicle-exit'
import { cockpitGaze } from '../src/content/cockpit-language'
import { handlingReplay } from '../src/view/handling-review'
import { savedTranslatedTask } from '../src/view/saved-lesson'

beforeAll(prepareCourseCollisions)
const languages=['sv','en'] as const

function drive(variant:CourseVariant,control:(s:PracticeState)=>Partial<Input>) {
  const record=newRecording(85,drills[variant].id)
  let s=startPractice(variant)
  while (s.outcome==='driving' && s.tick<1600) {
    const input={...neutral,...control(s)}
    record.inputs.push(input)
    s=stepPractice(s,input)
  }
  expect(s.outcome).not.toBe('driving')
  const replay=unpackReplay(packReplay(record))
  const frames=reconstruct(replay)
  expect(frames.at(-1)).toEqual(s)
  const task=drills[variant]
  expect(isHandlingPractice(variant)).toBe(true)
  const report=driveReport(s,task.id,task.title)
  const saved=savedTranslatedTask(report)!
  expect(saved.id).toBe(task.id)
  const original=report.assessment
  for (const language of languages) {
    expect(guidedTaskText(saved,language).brief).not.toBe(task.brief)
    const localized=translateSavedAssessment(original,s,language)
    // Saved events also carry a dictionary of titles for the history list.
    expect(localized).toMatchObject(assess(s,language))
    for (const [i,event] of localized.events.entries()) {
      expect(event.title).toBe(original.events[i].titles?.[language])
      expect(event.tip).not.toBe(original.events[i].tip)
    }
    expect(localized.scores.map(r=>r.grade)).toEqual(original.scores.map(r=>r.grade))
    expect(localized.events.map(e=>e.tick)).toEqual(original.events.map(e=>e.tick))
    const strengths=localized.scores.filter(row=>row.strength)
    if (s.outcome==='finished' && !s.eventTick) expect(strengths).toHaveLength(Object.keys(task.goals).length)
    for (const row of strengths) expect(Object.values(task.goals)).not.toContain(row.strength)
  }
  function labels(language:'fi'|'sv'|'en') {
    const checks=observationLog(frames).map(({tick,gaze})=>({tick,label:cockpitGaze[language][gaze]}))
    const {labels}=handlingReplay(s,frames,replay.inputs,checks,language)
    expect([...labels.keys()]).toEqual([...labels.keys()].sort((a,b)=>a-b))
    return labels
  }
  expect([...labels('sv').keys()]).toEqual([...labels('fi').keys()])
  expect([...labels('en').keys()]).toEqual([...labels('fi').keys()])
  return {end:s,frames,labels}
}

it('links the last seat change, the repeated mirror check and the inspection decision',()=>{
  const actions:Partial<Input>[]=[
    {cabin:'seat-middle'}, {check:'mirror-left'}, {cabin:'seat-high'}, {cabin:'belt'}, {cabin:'door'},
    {check:'mirror-left'}, {check:'mirror-center'}, {check:'mirror-right'}, {cabin:'finish'},
  ]
  const {end,labels}=drive('inspection',s=>actions[s.tick])
  expect(end.eventTick).toBeNull()
  expect(labels('en').get(3)).toBe('Seat height · High · Check the mirrors again')
  expect(labels('sv').get(8)).toBe('Höger sidospegel · Alla tre speglar kontrollerade.')
  expect(labels('fi').get(9)).toBe('Tarkastus päätetty')
  const missed=drive('inspection',()=>({cabin:'finish'}))
  expect(missed.end.eventTick).toBe(1)
  expect(missed.labels('en').size).toBe(1)
})

it.each(['stop','combined'] as const)('uses actual stops and accepted gear changes on %s',variant=>{
  const {end,frames,labels}=drive(variant,s=>{
    if (s.gear==='P') return {brake:true,selectGear:'D'}
    if (s.phase==='forward') return {gas:s.z>=-4,brake:s.z< -4,selectGear:s.tick===90?'R':undefined}
    if (s.gear==='D') return {brake:true,selectGear:'R'}
    if (s.reverseEntry && !s.speed) return {brake:true,selectGear:'P'}
    return {gas:s.z<5,brake:s.z>=5}
  })
  expect(end.outcome).toBe('finished')
  const events=labels('en'),copy=handlingText.en
  expect(events.get(1)).toBe('D selected')
  expect(events.has(91)).toBe(false)
  const braking=frames.findIndex(f=>f.z< -4)
  expect(events.get(braking+1)).toBe(copy.braking)
  const stop=frames.findIndex((frame,i)=>i>0 && frame.speed===0 && frames[i-1].speed>0)
  expect(events.get(stop)).toBe(variant==='stop' ? copy.target : copy.yellow)
  if (variant==='combined') {
    expect(events.get(stop+1)).toBe('R selected')
    expect(events.get(frames.findIndex(f=>f.world==='course' && f.reverseEntry))).toBe(copy.blue)
    expect(events.get(end.tick)).toBe('P selected')
  }
})

it('marks actual gate crossings in order and leaves missed gates out',()=>{
  const {end,frames,labels}=drive('steering',s=>({selectGear:'D',brake:s.gear==='P' || s.z<=-15,steer:steeringGuide(s),gas:s.speed<3.2 && s.z> -15}))
  expect(end.outcome).toBe('finished')
  for (const n of [1,2]) {
    const tick=frames.findIndex(f=>f.world==='course' && f.gatesPassed===n)
    expect(labels('en').get(tick)).toContain('Passed gate '+n)
  }
  const missed=drive('steering',s=>s.tick?{gas:true}:{brake:true,selectGear:'D'})
  expect(missed.end.gatesPassed).toBe(0)
  expect([...missed.labels('en').values()].join(' ')).not.toContain('Passed gate')
})

it.each([true,false])('links the first backward movement to the rear checks, checked=%s',checked=>{
  const {end,labels}=drive('reverse',s=>checked && s.tick<2 ? {check:s.tick?'shoulder-right':'mirror-center'} : s.gear==='P'?{brake:true,selectGear:'R'}:
    s.reverseEntry && !s.speed ? {brake:true,selectGear:'P'} : {gas:s.z<5,brake:s.z>=5})
  expect(end.outcome).toBe('finished')
  const start=[...labels('en')].find(([,label])=>label.includes('Reversing started'))![0]
  expect(start).toBeGreaterThan(1)
  expect(end.uncheckedReverseTick).toBe(checked ? null : start)
})

it('marks the first frame clear of the door and omits it if the drive ended in danger',()=>{
  const actions:Partial<Input>[]=[{cabin:'parking-brake'},{cabin:'stop-engine'}]
  const leave:Partial<Input>[]=[{check:'mirror-left'},{check:'shoulder-left'},{cabin:'open-driver-door'},{cabin:'leave-vehicle'}]
  const {end,labels}=drive('exit',s=>actions[s.tick] ?? leave[s.tick-320] ?? {})
  expect(end.eventTick).toBeNull()
  const clear=[...labels('en')].find(([,label])=>label==='Cyclist passed the door')![0]
  expect(exitCyclistZ(end.exit!,clear-1)).toBeGreaterThanOrEqual(exitConfig.cyclist.clearAt)
  expect(exitCyclistZ(end.exit!,clear)).toBeLessThan(exitConfig.cyclist.clearAt)
  expect(labels('sv').get(2)).toBe('Motorn avstängd')
  const unsafe=drive('exit',s=>s.tick===160?{cabin:'open-driver-door'}:{})
  expect(unsafe.end.outcome).toBe('danger')
  expect([...unsafe.labels('en').values()]).not.toContain('Cyclist passed the door')
})
