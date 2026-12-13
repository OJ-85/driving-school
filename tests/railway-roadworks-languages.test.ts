import { expect, it } from 'vitest'
import { translatedTask } from '../src/content/guided-task-translations'
import { sectionLabel, trafficAct } from '../src/content/law-reviews'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { driveReport } from '../src/learning/history'
import { railway, railwayCue, startRailway } from '../src/sim/railway'
import { roadworks, roadworksCue, startRoadworks } from '../src/sim/roadworks'
import { hasTranslatedStreetPractice } from '../src/view/exercises'
import { savedTranslatedTask } from '../src/view/saved-lesson'

const works=startRoadworks(85,roadworks.scenarios.controller)
const train=startRailway(85,railway.scenarios.train)
const clear=startRailway(85,railway.scenarios.clear)

for (const [frame,variant] of [
  [works,roadworks.scenarios.controller],[train,railway.scenarios.train],[clear,railway.scenarios.clear],
] as const) {
  it('translates only the strengths earned in '+variant.id,()=>{
    const end={...frame,outcome:'finished' as const}
    const report=driveReport(end,variant.id,variant.title)
    expect(hasTranslatedStreetPractice(frame.world)).toBe(true)
    expect(savedTranslatedTask(report)?.id).toBe(variant.id)
    const original=report.assessment
    const earned=original.scores.filter(row=>row.strength)
    expect(earned).toHaveLength(Object.keys(variant.goals).length)
    for (const language of ['sv','en'] as const) {
      expect(translatedTask(variant.id,language)?.title).toBeTruthy()
      const saved=translateSavedAssessment(original,end,language)
      expect(saved.scores).toEqual(assess(end,language).scores)
      expect(saved.scores.map(row=>row.grade)).toEqual(original.scores.map(row=>row.grade))
      for (const row of earned) {
        const strength=saved.scores.find(s=>s.area===row.area)?.strength
        expect(strength).toBeTruthy()
        expect(strength).not.toBe(row.strength)
      }
    }
    expect(report.assessment).toEqual(assess(end,'fi'))
  })
}

function ruleEvents<T extends object>(rules:T) {
  return (Object.keys(rules) as (keyof T)[]).map((rule,i)=>({rule,tick:20+i}))
}
for (const frame of [
  {...works,events:ruleEvents(roadworks.rules)},
  {...train,events:ruleEvents(railway.rules)},
]) {
  it('keeps '+frame.world+' event times, grades and references when changing language',()=>{
    const file=frame.world==='railway' ? railway : roadworks
    const original=assess(frame)
    expect(original.events).toHaveLength(Object.keys(file.rules).length)
    for (const language of ['sv','en'] as const) {
      const saved=translateSavedAssessment(original,frame,language)
      expect(saved).toEqual(assess(frame,language))
      expect(saved.scores.map(row=>row.grade)).toEqual(original.scores.map(row=>row.grade))
      const source=file.source.slice(trafficAct.title.length+2)
      expect(sectionLabel(source,language)).not.toBe(source)
      for (const [i,event] of saved.events.entries()) {
        const before=original.events[i]
        expect(event.title).not.toBe(before.title)
        expect(event.tip).not.toBe(before.tip)
        expect(event).toEqual({...before,title:event.title,tip:event.tip})
        expect(sectionLabel(event.section,language)).not.toMatch(/liite| ja |[Hh]arjoituksen/)
      }
    }
  })
}

it('keeps the stop order until release and gives steering and signal cues in the chosen language',()=>{
  const stopped={...works,z:roadworks.map.controllerZ+5,clearedTick:20}
  expect(roadworksCue(stopped)).toContain('pysäytysmerkkiä')
  expect(roadworksCue(stopped,'sv')).toContain('stopptecken')
  expect(roadworksCue(stopped,'en')).toContain('stop sign')
  const passing={...stopped,z:roadworks.map.controllerZ,released:true}
  expect(roadworksCue(passing,'en')).toMatch(/Steer left.*signal left/)
  expect(roadworksCue(passing,'sv')).toMatch(/Styr åt vänster.*blinka vänster/)
  const returning={...passing,z:roadworks.map.farZ-5,x:-1.9}
  expect(roadworksCue(returning,'en')).toMatch(/Steer right.*Signal right/)
  expect(roadworksCue(returning,'sv')).toMatch(/Styr åt höger.*Blinka höger/)
})

it('offers the same observation cues with and without a train',()=>{
  for (const language of ['fi','sv','en'] as const) {
    const cues=[train.z,30,-15].map(z=>{
      const cue=railwayCue({...train,z},language)
      expect(cue).toBe(railwayCue({...clear,z},language))
      if (language!=='fi') expect(cue).not.toBe(railwayCue({...train,z}))
      return cue
    })
    expect(new Set(cues).size).toBe(3)
  }
})
