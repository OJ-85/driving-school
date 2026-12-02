import { beforeAll, describe, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { driveReport, packReplay, progressByArea, unpackReplay, type DriveReport } from '../src/learning/history'
import { exampleConflict, newRecording, reconstruct } from '../src/sim/replay'
import { startPractice, stepPractice } from '../src/sim/practice'
import { neutral, type CabinAction, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function inspection(id: number, complete: boolean): DriveReport {
  let s = startPractice('inspection')
  const actions: CabinAction[] = complete ? ['door', 'belt', 'seat-low'] : []
  for (const cabin of actions) s = stepPractice(s, { ...neutral, cabin })
  for (const check of ['mirror-left', 'mirror-center', 'mirror-right'] as const) s = stepPractice(s, { ...neutral, check })
  s = stepPractice(s, { ...neutral, cabin: 'finish' })
  return { ...driveReport(s, 'course-inspection', 'Lähtötarkastus', 1), id: String(id), endedAt: id }
}

describe('local drive history', () => {
  it('keeps only the five latest graded drives per area in chronological order', () => {
    const attempts = [7, 4, 6, 1, 2, 5, 3].map(id => inspection(id, id % 2 === 0))
    const recent = { ...attempts[0], id: 'timeout', endedAt: 8, assessment: driveReport(
      { ...startPractice('stop'), outcome: 'timeout' }, 'course-start-stop', 'Pysähtyminen').assessment }
    const { trends, weakest } = progressByArea([recent, ...attempts])
    expect(trends[3].samples.map(item => item.report.endedAt)).toEqual([3, 4, 5, 6, 7])
    expect(trends[3].average).toBe(3.8)
    expect(weakest?.practiceId).toBe('course-inspection')
    expect(trends[0].average).toBeNull()
  })
  it('recommends the weakest measured area across sessions and drops resolved older weaknesses', () => {
    const inspectionRows = Array.from({ length: 5 }, (_, i) => inspection(i + 2, true))
    const crash = driveReport(reconstruct(exampleConflict()).at(-1)!, 'koivula-right', 'Risteys')
    expect(progressByArea([inspection(1, false), ...inspectionRows]).weakest).toBeUndefined()
    const { weakest } = progressByArea([...inspectionRows, crash])
    expect(weakest?.area).toBe('Muiden huomioiminen')
    expect(weakest?.practiceId).toBe('koivula-right')
    expect(progressByArea([]).trends.every(t => !t.samples.length)).toBe(true)
  })
  it('round-trips every tick including inspections, gaze and single-tick controls', () => {
    const record = newRecording(42, 'course-inspection')
    const inputs: Input[] = [neutral, neutral, { ...neutral, cabin: 'door' }, neutral, { ...neutral, cabin: 'seat-high' },
      { ...neutral, check: 'mirror-left' }, { ...neutral, cabin: 'belt' }, { ...neutral, cabin: 'finish' }]
    record.inputs.push(...inputs)
    const saved = packReplay(record)
    expect(saved.runs[0].ticks).toBe(2)
    const restored = unpackReplay(JSON.parse(JSON.stringify(saved)))
    expect(restored).toEqual(record)
    expect(reconstruct(restored)).toEqual(reconstruct(record))
    const crash = exampleConflict()
    expect(packReplay(crash).runs).toHaveLength(1)
    expect(unpackReplay(packReplay(crash))).toEqual(crash)
  })
  it('assigns independent IDs to retries and rejects unfinished attempts', () => {
    const s = stepPractice(startPractice('inspection'), { ...neutral, cabin: 'finish' })
    expect(driveReport(s, 'course-inspection', 'Tarkastus').id).not.toBe(driveReport(s, 'course-inspection', 'Tarkastus').id)
    expect(() => driveReport(startPractice(), 'koivula-practice', 'Rata')).toThrow()
  })
})
