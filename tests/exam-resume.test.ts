import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCourseCollisions } from '../src/sim/course-collisions'
import { examStages, finishExamStage } from '../src/learning/exam'
import { examProgress, readExamProgress, resumeExam } from '../src/learning/exam-resume'
import { advanceSession, newRecording, startSession } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'
import routeDriver from '../scripts/exam-driver'

beforeAll(prepareCourseCollisions)

function driveRoad() {
  const { id } = examStages[1]
  const record = newRecording(85, id)
  let state = startSession(id, 85)
  while (state.outcome === 'driving') {
    if (state.world !== 'exam-road') throw new Error('Expected the exam road')
    const input = { ...neutral, ...routeDriver(state) }
    record.inputs.push(input)
    state = advanceSession(state, input, record.version)
  }
  return finishExamStage(state, record)
}

describe('exam resume', () => {
  it('rebuilds finished stages from the saved recordings', () => {
    const stage = driveRoad()
    const saved = examProgress('short', 7, [stage.record], 1_000)
    const read = readExamProgress(JSON.stringify(saved), 2_000)
    expect(read?.kind).toBe('short')
    expect(read?.seed).toBe(7)
    const [resumed] = resumeExam(read!)
    expect(resumed.end.outcome).toBe(stage.end.outcome)
    expect(resumed.end.tick).toBe(stage.end.tick)
    expect(resumed.assessment).toEqual(stage.assessment)
    expect(resumed.record.inputs).toEqual(stage.record.inputs)
  })

  it('ignores old, empty or damaged saves', () => {
    const saved = examProgress('full', 3, [newRecording(85, examStages[1].id)], 0)
    expect(readExamProgress(JSON.stringify(saved), 25 * 60 * 60 * 1000)).toBeUndefined()
    expect(readExamProgress(JSON.stringify({ ...saved, stages: [] }), 1)).toBeUndefined()
    expect(readExamProgress(JSON.stringify({ ...saved, kind: 'long' }), 1)).toBeUndefined()
    expect(readExamProgress('{', 1)).toBeUndefined()
    expect(readExamProgress(null)).toBeUndefined()
  })
})
