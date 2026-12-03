import { describe,expect,it } from 'vitest'
import { theoryBank } from '../src/content/theory'
import { stoppingDistances, stoppingDistanceSource } from '../src/content/braking-surfaces'
import { hazardClips } from '../src/learning/hazard-clips'
import { answers, recommendedTheoryDrive, submitTheory, theoryKinds, theoryRound } from '../src/learning/theory'
import { theoryPassKey } from '../src/learning/theory-review'
import { exerciseChoices } from '../src/view/exercises'

describe('mixed theory practice',() => {
  it('has unique ids, distinct choices, valid answers, explanations and source frames',() => {
    expect(new Set(theoryBank.map(q => q.id)).size).toBe(theoryBank.length)
    expect(new Set(theoryBank.map(q => q.prompt)).size).toBe(theoryBank.length)
    for (const q of theoryBank) {
      expect(q.prompt.length).toBeGreaterThan(10)
      expect(q.explanation.length).toBeGreaterThan(20)
      expect(q.section).toMatch(/(?:\d+ §|liite \d+\.\d+, [A-Z]\d+)/)
      if (q.kind === 'text') expect(q.choices.length).toBeGreaterThanOrEqual(3)
      expect(answers(q)[q.correct]).toBeTruthy()
      expect(new Set(answers(q)).size).toBe(answers(q).length)
      if (q.kind === 'text') continue
      expect(q.scene.description.length).toBeGreaterThan(20)
      const clip = hazardClips.find(entry => entry.id === q.scene.clip)!
      expect(clip).toBeDefined()
      if (q.kind === 'picture') {
        expect(Number.isInteger(q.tick)).toBe(true)
        expect(q.tick).toBeGreaterThanOrEqual(clip.start)
        expect(q.tick).toBeLessThanOrEqual(clip.runs.reduce((ticks,run) => ticks+run.ticks,0))
      }
    }
  })
  it('agrees with the braking exercise on the quoted reaction, snow and wet distances',() => {
    const at50 = stoppingDistances(50)
    const snow = at50.find(row => row.label === 'Lumi')!, wet = at50.find(row => row.label === 'Märkä asfaltti')!
    const card = (id: string) => theoryBank.find(q => q.id === id)!
    const reaction = card('reaktio-50'), total = card('pysahdys-lumi-50'), visibility = card('pysahdys-nakema-malli')
    expect(answers(reaction)[reaction.correct]).toBe('Noin '+Math.round(snow.reaction)+' metriä.')
    expect(total.prompt).toContain(Math.round(snow.braking)+' m')
    expect(answers(total)[total.correct]).toBe('Noin '+Math.round(snow.total)+' metriä.')
    expect(visibility.prompt).toContain(Math.round(wet.total)+' m pysähtymismatkan')
    for (const q of [reaction,total,visibility]) expect(q.reading).toEqual(stoppingDistanceSource)
  })
  it('links every question to a selectable drive and every visual question to its original road',() => {
    const choices = new Set(exerciseChoices.map(exercise => exercise.id))
    for (const question of theoryBank) {
      const {id,goal} = recommendedTheoryDrive(question)
      expect(choices.has(id),question.id).toBe(true)
      expect(goal.length).toBeGreaterThan(10)
      if (question.kind !== 'text') {
        expect(id).toBe(hazardClips.find(clip => clip.id === question.scene.clip)?.scenarioId)
      }
    }
  })
  it('mixes two distinct cards per format and prioritizes unlearned material',() => {
    const pool = theoryBank, passed = new Set(theoryKinds.map(kind => theoryPassKey(pool.find(q => q.kind === kind)!.id)))
    for (const random of [() => 0,() => 0.99]) {
      const round = theoryRound(passed,{pool,random})
      expect(new Set(round.map(item => item.question.id)).size).toBe(6)
      for (const half of [round.slice(0,3),round.slice(3)]) expect(new Set(half.map(item => item.question.kind))).toEqual(new Set(theoryKinds))
      for (const {order,question} of round) {
        expect(passed.has(theoryPassKey(question.id))).toBe(false)
        expect([...order].sort()).toEqual(answers(question).map((_,i) => i))
        if (question.kind === 'picture') expect(order).toEqual([0,1])
      }
    }
  })
  it('can reach every text question through normal mixed rounds',() => {
    const pool = theoryBank.filter(q => q.kind === 'text')
    const passed = new Set<string>()
    for (let i=0; i<Math.ceil(pool.length/2); i++) {
      for (const {question} of theoryRound(passed,{random:() => 0.5})) passed.add(theoryPassKey(question.id))
    }
    expect(pool.every(q => passed.has(theoryPassKey(q.id)))).toBe(true)
  })
  it('accepts a valid answer once and starts an unanswered retry on exactly the missed cards',() => {
    const [item] = theoryRound(new Set())
    expect(submitTheory(item,-1)).toBe(false)
    const wrong = item.order.find(i => i !== item.question.correct)!
    expect(submitTheory(item,wrong)).toBe(true)
    expect(submitTheory(item,item.question.correct)).toBe(false)
    expect(item.answer).toBe(wrong)
    const retry = theoryRound(new Set(),{pool:[item.question]})
    expect(retry).toHaveLength(1)
    expect(retry[0].answer).toBeUndefined()
    expect(submitTheory(retry[0],item.question.correct)).toBe(true)
  })
})
