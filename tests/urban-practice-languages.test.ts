import { expect, it } from 'vitest'
import { crossingWeather } from '../src/content/crossing-weather'
import { translatedTask } from '../src/content/guided-task-translations'
import { assess, translateSavedAssessment } from '../src/learning/assessment'
import { driveReport } from '../src/learning/history'
import { crossingEnvironment, crossings, startCrossing, type Crossing } from '../src/sim/crossing'
import { sharedStreet, startSharedStreet } from '../src/sim/shared-street'
import { crossingCue, hasTranslatedStreetPractice } from '../src/view/exercises'
import { savedTranslatedTask } from '../src/view/saved-lesson'

const exercises = [
  ...Object.entries(crossings.scenarios).map(([key,variant])=>({
    variant,frame:startCrossing(key as Crossing,85),
  })),
  ...Object.values(sharedStreet.scenarios).map(variant=>({variant,frame:startSharedStreet(85,variant)})),
]

for (const {variant,frame} of exercises) {
  it('localizes solo practice and restores every earned grade for '+variant.id,()=>{
    const end={...frame,outcome:'finished' as const,stoppedBeside:true}
    const report=driveReport(end,variant.id,variant.title)
    expect(hasTranslatedStreetPractice(frame.world)).toBe(true)
    expect(savedTranslatedTask(report)?.id).toBe(variant.id)
    const original=report.assessment
    const earned=original.scores.filter(row=>row.strength)
    expect(earned).toHaveLength(Object.keys(variant.goals).length)
    for (const language of ['sv','en'] as const) {
      expect(translatedTask(variant.id,language)?.title).toBeTruthy()
      if (frame.world==='crossing') {
        const conditions=crossingEnvironment(frame)
        expect(crossingWeather[language][conditions]).toBeTruthy()
        expect(crossingWeather[language][conditions]).not.toBe(crossingWeather.fi[conditions])
        expect(crossingCue(frame,language)).not.toBe(crossingCue(frame))
      }
      const saved=translateSavedAssessment(original,end,language)
      expect(saved.scores).toEqual(assess(end,language).scores)
      expect(saved.scores.map(s=>s.grade)).toEqual(original.scores.map(s=>s.grade))
      for (const row of earned) {
        const strength=saved.scores.find(s=>s.area===row.area)?.strength
        expect(strength).toBeTruthy()
        expect(strength).not.toBe(row.strength)
      }
    }
    expect(report.assessment).toEqual(assess(end,'fi'))
  })
}
