import { describe, expect, it } from 'vitest'
import { assess } from '../src/learning/assessment'
import { examStages, examVerdict, type ExamStageResult } from '../src/learning/exam'
import { advanceSession, newRecording, reconstruct, startSession, type Session } from '../src/sim/replay'
import { neutral, type Input } from '../src/sim/vehicle'

const checks: Partial<Input>[] = [
  { cabin: 'door' }, { cabin: 'belt' }, { cabin: 'seat-middle' }, { check: 'mirror-left' },
  { check: 'mirror-center' }, { check: 'mirror-right' }, { cabin: 'finish' },
]
function cleanInput(s: Session): Partial<Input> {
  if (s.world === 'course' && s.drill === 'inspection') return checks[s.tick]
  if (s.world === 'crossing') return { gas: s.walkerX < s.x - 1.5 }
  if (s.world === 'school') return { gas: s.speed * 3.6 < 18, brake: s.speed * 3.6 > 19 }
  if (s.world === 'course' && s.drill === 'reverse') {
    if (s.tick < 2) return { check: s.tick === 0 ? 'mirror-center' : 'shoulder-right' }
    if (s.gear === 'P') return { brake: true, selectGear: 'R' }
    if (s.speed === 0 && s.reverseEntry) return { brake: true, selectGear: 'P' }
    return { brake: s.z >= 5, gas: s.z < 5 }
  }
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

describe('exam opening', () => {
  it('passes a complete clean run and waits for every task', () => {
    const stages: ExamStageResult[] = []
    for (let index = 0; index < examStages.length; index++) {
      expect(examVerdict(stages).complete).toBe(false)
      stages.push(drive(index))
    }
    const result = examVerdict(stages)
    expect(result).toMatchObject({ complete: true, reason: null })
    expect(result.scores.map(row => row.grade)).toEqual([5, 5, 5, 5])
  })
  it('interrupts a collision at the crossing and retains the earlier inspection error', () => {
    const stages = [drive(0, () => ({ cabin: 'finish' })), drive(1, () => ({ gas: true }))]
    const result = examVerdict(stages)
    expect(result.complete).toBe(true)
    expect(result.reason).toMatch(/keskeytti/)
    expect(result.scores.map(row => row.grade)).toEqual([null, 1, null, 3])
  })
  it('ends an unfinished task without awarding a pass', () => {
    expect(examVerdict([drive(0, () => ({}))])).toMatchObject({ complete: true, reason: 'Annettu tehtävä jäi kesken.' })
  })
})
