import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { assess } from '../src/learning/assessment'
import { examAttempt, examReadiness, examStages, examVerdict, recommendedExamPacks, type ExamAttempt, type ExamStageResult } from '../src/learning/exam'
import { failurePacks } from '../src/content/failure-packs'
import { exerciseChoices } from '../src/view/exercises'
import { areas } from '../src/learning/areas'
import { startRoad } from '../src/sim/exam-route'
import { advanceSession, newRecording, reconstruct, startSession, type Session } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

import fullDriver from '../scripts/full-exam-driver'
import routeDriver from '../scripts/exam-driver'
import { HZ } from '../src/sim/vehicle'

beforeAll(prepareCourseCollisions)

function cleanInput(s: Session): Partial<Input> {
  if (s.world === 'course' && s.drill === 'inspection') return fullDriver(s)
  if (s.world === 'exam-road') return routeDriver(s)
  throw new Error('Missing test driver')
}
function drive(index: number, inputAt = cleanInput): ExamStageResult {
  const { id } = examStages[index]
  const record = newRecording(85, id)
  let state = startSession(id, 85)
  while (state.outcome === 'driving') {
    const input = { ...neutral, ...inputAt(state) }
    record.inputs.push(input)
    state = advanceSession(state, input)
  }
  expect(reconstruct(record).at(-1)).toEqual(state)
  return { assessment: assess(state), outcome: state.outcome, record }
}

describe('fixed residential exam', () => {
  it('passes a complete clean run and waits for every task', () => {
    const stages: ExamStageResult[] = []
    for (let index = 0; index < examStages.length; index++) {
      expect(examVerdict(stages).complete).toBe(false)
      stages.push(drive(index))
    }
    expect(reconstruct({...stages[1].record,version:9,inputs:stages[1].record.inputs.slice(0,55053)}).at(-1)?.outcome).toBe('finished')
    expect(stages[1].record.inputs.length).toBeGreaterThan(55053)
    const roadMinutes = stages[1].record.inputs.length / (60 * HZ)
    expect(roadMinutes).toBeGreaterThan(14)
    expect(roadMinutes).toBeLessThan(16)
    const result = examVerdict(stages)
    expect(result).toMatchObject({ complete: true, reason: null })
    expect(result.scores.map(row => row.grade)).toEqual([5, 5, 5, 5])
  })
  it('interrupts a collision at the crossing and retains the earlier inspection error', () => {
    const stages = [drive(0,s=>s.tick<6?{}:cleanInput(s)), drive(1, () => ({ gas: true }))]
    for (const version of [1, 2] as const) {
      const final = reconstruct({ ...stages[1].record, version }).at(-1)!
      expect(final).toMatchObject({ tick: 347, outcome: 'collision', events: [{ tick: 250 }, { tick: 347, rule: 'contact' }] })
    }
    const result = examVerdict(stages)
    expect(result.complete).toBe(true)
    expect(result.reason).toMatch(/keskeytti/)
    expect(result.scores.map(row => row.grade)).toEqual([null, 1, 3, 3])
  })
  it('archives a terminal verdict and rejects attempts still underway', () => {
    const inspection = drive(0)
    expect(() => examAttempt([inspection])).toThrow('kesken')
    const stages = [inspection, drive(1, () => ({ gas: true }))]
    const saved = examAttempt(stages)
    expect(saved).toMatchObject({ scores: examVerdict(stages).scores, reason: examVerdict(stages).reason,
      ticks: stages[0].record.inputs.length + stages[1].record.inputs.length })
    expect(saved.answers).toBeUndefined()
    expect(saved.practicePacks).toEqual(['crossing'])
  })
  it('counts consecutive passes by finish time and restarts after a failure', () => {
    const pass = (endedAt: number): ExamAttempt => ({ id: String(endedAt), endedAt, ticks: 20,
      scores: [], reason: null, answers: new Map() })
    const failure = { ...pass(4), reason: 'Keskeytys' }
    expect(examReadiness([])).toBe(0)
    expect(examReadiness([pass(2), pass(1)])).toBe(2)
    expect(examReadiness([pass(3), pass(1), pass(5), pass(2)])).toBe(3)
    expect(examReadiness([pass(1), failure, pass(3), pass(2)])).toBe(0)
    expect(examReadiness([pass(1), pass(6), failure, pass(5)])).toBe(2)
    expect(examReadiness([pass(3), { ...failure, answers: undefined }])).toBeNull()
  })
  it('ends an unfinished task without awarding a pass', () => {
    const stages = [drive(0, () => ({}))]
    expect(examVerdict(stages)).toMatchObject({ complete: true, reason: 'Annettu tehtävä jäi kesken.' })
    expect(examAttempt(stages).practicePacks).toEqual(['inspection'])
  })
})

describe('practice after a failed exam', () => {
  it('keeps both practice topics when two different area grades cause the failure', () => {
    const road = startRoad()
    road.outcome = 'finished'
    road.events = [{tick:100, rule:'stop', at:300}, {tick:200, rule:'yield', at:500}, {tick:300, rule:'stop', at:700}]
    const stages = [drive(0), {outcome:road.outcome, assessment:assess(road), record:newRecording(85, examStages[1].id)}]
    expect(examAttempt(stages)).toMatchObject({reason:expect.stringContaining('arvosana oli 2'), practicePacks:['yielding','crossing']})
  })

  it('only offers distinct, playable standalone exercises in each pack', () => {
    const playable = new Set(exerciseChoices.map(exercise => exercise.id))
    for (const pack of Object.values(failurePacks)) {
      expect(pack.exercises.length).toBeGreaterThan(1)
      expect(new Set(pack.exercises).size).toBe(pack.exercises.length)
      expect(pack.exercises.every(id => playable.has(id))).toBe(true)
    }
  })

  it('uses the recorded cause and falls back to the area grades for older failures', () => {
    const old: ExamAttempt = { id:'legacy', endedAt:1, ticks:10, reason:'Hylätty',
      scores:[{area:areas[0],grade:2},{area:areas[2],grade:2},{area:areas[3],grade:null}] }
    expect(recommendedExamPacks(old)).toEqual(['handling','observation'])
    expect(recommendedExamPacks({...old, practicePacks:['parking']})).toEqual(['parking'])
    expect(recommendedExamPacks({...old, reason:null})).toEqual([])
  })
})
