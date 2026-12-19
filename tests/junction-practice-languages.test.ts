import { expect, it } from 'vitest'
import { translatedTask } from '../src/content/guided-task-translations'
import { sectionLabel } from '../src/content/law-reviews'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { driveReport } from '../src/learning/history'
import { junctionRules, junctions, start, type Junction, type JunctionEvent } from '../src/sim/intersection'
import { hasTranslatedStreetPractice } from '../src/view/exercises'
import { savedTranslatedTask } from '../src/view/saved-lesson'

for (const key of Object.keys(junctions) as Junction[]) {
  const task=junctions[key]
  it('keeps the original grades and translates each earned strength for '+task.id,()=>{
    const end={...start(85,key),outcome:'finished' as const,stoppedAtLine:key==='stop'}
    const report=driveReport(end,task.id,task.title)
    expect(hasTranslatedStreetPractice(end.world)).toBe(true)
    expect(savedTranslatedTask(report)?.id).toBe(task.id)
    const original=report.assessment
    const earned=original.scores.filter(row=>row.strength)
    expect(earned).toHaveLength(Object.keys(task.goals).length)
    for (const language of ['sv','en'] as const) {
      expect(translatedTask(task.id,language)?.title).toBeTruthy()
      const source=task.source.split('729/2018, ')[1]
      expect(sectionLabel(source,language)).not.toMatch(/liite| ja |kohdat/)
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

it('translates junction rule text without changing event times, grades or source references',()=>{
  const events:JunctionEvent[]=(Object.keys(junctionRules) as (keyof typeof junctionRules)[]).map((rule,i)=>({rule,tick:30+i}))
  events.push({tick:100,rule:'speed',speedKmh:33,limit:30})
  const end={...start(85,'priority'),events,outcome:'finished' as const}
  const original=assess(end)
  expect(original.events).toHaveLength(events.length)
  for (const language of ['sv','en'] as const) {
    const saved=translateSavedAssessment(original,end,language)
    expect(saved.events).toEqual(assess(end,language).events)
    expect(saved.scores.map(row=>row.grade)).toEqual(original.scores.map(row=>row.grade))
    for (const [i,event] of saved.events.entries()) {
      const source=original.events[i]
      expect(event.title).not.toBe(source.title)
      expect(event.tip).not.toBe(source.tip)
      expect(event.tick).toBe(source.tick)
      expect(event.section).toBe(source.section)
      expect(sectionLabel(event.section,language)).not.toMatch(/liite| ja |Harjoituksen|kohta/)
    }
  }
})
