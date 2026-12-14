import {expect,it} from 'vitest'
import {guidedTaskText} from '../src/content/guided-task-translations'
import {sectionLabel} from '../src/content/law-reviews'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {driveReport,packReplay,unpackReplay} from '../src/learning/history'
import {newRecording,reconstruct} from '../src/sim/replay'
import {ruralRoad,ruralTour,ruralTourCue,startRuralTour,stepRuralTour,type RuralTourState} from '../src/sim/rural-tour'
import {neutral} from '../src/sim/vehicle'
import {exerciseChoices} from '../src/view/exercises'
import {ruralMoment,ruralPracticeFeedback,ruralTourReplay} from '../src/view/rural-tour-review'
import {savedTranslatedTask} from '../src/view/saved-lesson'

const {standard,generated,economy,thaw}=ruralTour.scenarios
it.each(Object.values(ruralTour.scenarios))('keeps the identity and grades of a saved $id drive',variant=>{
  const end={...startRuralTour(85,variant.id),outcome:'finished' as const}
  const report=driveReport(end,variant.id,variant.title)
  const task=savedTranslatedTask(report)!
  expect(task.id).toBe(variant.id)
  expect(exerciseChoices.some(item=>item.id===variant.id)).toBe(variant!==generated)
  const original=report.assessment
  expect(original.scores.filter(row=>row.strength)).toHaveLength(Object.keys(variant.goals).length)
  for (const language of ['sv','en'] as const) {
    expect(guidedTaskText(task,language).title).not.toBe(task.title)
    const saved=translateSavedAssessment(original,end,language)
    expect(saved).toEqual(assess(end,language))
    for (const [i,row] of original.scores.entries()) {
      expect(saved.scores[i].grade).toBe(row.grade)
      if (row.strength) expect(saved.scores[i].strength).not.toBe(row.strength)
    }
  }
})

function drive(id:string,controls:(s:RuralTourState)=>{gas:boolean,brake:boolean}) {
  const record=newRecording(85,id)
  let s=startRuralTour(85,id)
  while (s.outcome==='driving') {
    const input={...neutral,...controls(s)}
    record.inputs.push(input)
    s=stepRuralTour(s,input)
  }
  expect(s.outcome).toBe('finished')
  const frames=reconstruct(unpackReplay(packReplay(record)))
  expect(frames.at(-1)).toEqual(s)
  const original=assess(s)
  for (const language of ['sv','en'] as const) {
    const saved=translateSavedAssessment(original,s,language)
    expect(saved).toEqual(assess(s,language))
    for (const [i,event] of saved.events.entries()) {
      expect(event.tick).toBe(original.events[i].tick)
      expect(event.title).not.toBe(original.events[i].title)
      expect(sectionLabel(event.section,language)).not.toBe(event.section)
    }
  }
  return {end:s,frames}
}

it('links the actual wheel and patch to each recorded contact',()=>{
  const {end,frames}=drive(thaw.id,s=>({gas:s.speed<9.5,brake:s.speed>9.8}))
  expect(end.events).toHaveLength(2)
  for (const [language,rut,hole,right,left] of [
    ['fi','Pehmeä ajoura','Veden täyttämä painanne','oikea eturengas','vasen eturengas'],
    ['sv','Mjukt spår','Vattenfylld grop','höger framdäck','vänster framdäck'],
    ['en','Soft rut','Water-filled hollow','right front tyre','left front tyre'],
  ] as const) {
    const {labels}=ruralTourReplay(end,frames,[],language)
    const feedback=ruralPracticeFeedback(end,language)!
    for (const {index,tick} of end.thaw!.entries) {
      const frame=frames[tick],patch=[rut,hole][index],wheel=[right,left][index]
      if (frame.world!=='rural-tour') throw Error('Expected gravel road')
      expect(labels.get(tick)).toContain(patch)
      expect(assess(end,language).events[index].title).toContain(patch)
      expect(ruralTourCue(frame,language)).toContain(patch)
      expect(ruralMoment(frame,language)).toContain(wheel)
      expect(feedback.body).toContain(wheel)
    }
  }
  const start=startRuralTour(85,thaw.id)
  expect(ruralPracticeFeedback(start,'en')!.body).toContain('did not reach')
  expect(ruralPracticeFeedback({...start,distance:225},'en')!.body).toContain('passed on firm ground')
})

it('pairs only scored braking and acceleration, preserving simultaneous observations and the sign tick',()=>{
  const {end,frames}=drive(economy.id,s=>{
    const brake=s.tick>=60 && s.tick<100 || s.tick>=425 && s.tick<465
    return {brake,gas:!brake && s.speed<(s.distance<260 ? 14 : 10.6)}
  })
  const {tick}=end.economy!.limitEntry!
  expect(end.events.map(e=>e.rule)).toEqual(['speedCycle','speedCycle'])
  for (const language of ['fi','sv','en'] as const) {
    const {labels}=ruralTourReplay(end,frames,[{tick,label:'👁'}],language)
    expect([...labels.keys()]).toEqual([61,end.events[0].tick,426,end.events[1].tick,tick])
    expect(labels.get(tick)).toContain('👁')
    expect(labels.get(tick)).toContain('40')
    expect(ruralPracticeFeedback(end,language)!.tip).toContain('40')
    const before=frames[end.events[0].tick-1]
    if (before.world!=='rural-tour') throw Error('Expected Harjuntie')
    expect(ruralTourReplay(before,frames.slice(0,before.tick+1),[],language).labels.size).toBe(0)
  }
})

it.each([standard,generated])('locates the first limit change on $id using the selected road',({id})=>{
  const start=startRuralTour(85,id)
  const {sections,pose}=ruralRoad(start)
  const {name,at,limit}=sections[1]
  const before={...start,...pose(at-3,2.05),distance:at-3,tick:1}
  const end={...start,...pose(at-2,2.05),distance:at-2,tick:2}
  const {labels}=ruralTourReplay(end,[start,before,end],[],'en')
  expect([...labels]).toEqual([[2,name+' · '+limit+' km/h']])
})
