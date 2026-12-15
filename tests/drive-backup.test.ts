import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { readDriveBackup } from '../src/learning/drive-backup'
import { driveReport, packReplay } from '../src/learning/history'
import { exampleConflict, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

beforeAll(prepareCollisions)

function backup() {
  const record = exampleConflict()
  const report = driveReport(reconstruct(record).at(-1)!, record.scenarioId, 'Risteys')
  const replay = packReplay(record)
  const file = { format: 'ajovuoro', version: 1, progress: {
    'drive-reports': [{key: report.id, value: structuredClone(report)}],
    'drive-replays': [{key: report.id, value: replay}],
  } }
  return { file, report, replay }
}

it('reads only the selected replay while retaining the original feedback', () => {
  const { file, report, replay } = backup()
  file.progress['drive-reports'][0].value.title = 'Edited backup title'
  file.progress['drive-replays'].push({ key: 'other', value: { ...replay, runs: [] } })
  expect(readDriveBackup(JSON.parse(JSON.stringify(file)), report)).toEqual(replay)
  expect(report.title).toBe('Risteys')
})

it('rejects duplicate keys, unrelated files, newer formats and mismatched attempts', () => {
  const { file, report } = backup()
  expect(() => readDriveBackup({ ...file, version: 999 }, report)).toThrow()
  expect(readDriveBackup({ ...file, progress: {} }, report)).toBeUndefined()
  for (const change of [{ id: 'other' }, { endedAt: 0 }, { ticks: 1 }, { scenarioId: 'other' },
    { retryFromTick: 0 }, { lesson: 5 }, { dailyDay: 1 }]) {
    expect(readDriveBackup(file, { ...report, ...change })).toBeUndefined()
  }
  for (const name of ['drive-reports','drive-replays'] as const) {
    const rows = file.progress[name]
    expect(readDriveBackup({ ...file, progress: { ...file.progress, [name]: [...rows, ...rows] } }, report)).toBeUndefined()
  }
})

it('checks input bounds and reproduces the saved outcome even when the duration matches', () => {
  const { file, report, replay } = backup()
  replay.runs[0].ticks = Number.MAX_SAFE_INTEGER
  expect(readDriveBackup(file, report)).toBeUndefined()
  replay.runs = [{ ticks: report.ticks, input: { ...neutral } }]
  expect(readDriveBackup(file, report)).toBeUndefined()
})
