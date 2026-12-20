import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { backupDrives, readDriveBackup } from '../src/learning/drive-backup'
import { DriveImportError } from '../src/learning/save-format'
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

it('keeps report-only history and checks the compressed recording before full import', () => {
  const {file,report,replay}=backup()
  const reports=file.progress['drive-reports'], replays=file.progress['drive-replays']
  expect(backupDrives(reports,[]).get(report.id)).toEqual({report})
  expect(backupDrives(reports,replays).get(report.id)).toEqual({report,replay})
  expect(()=>backupDrives([],replays)).toThrow(DriveImportError)
  expect(()=>backupDrives([...reports,...reports],replays)).toThrow(DriveImportError)
  expect(()=>backupDrives(reports,[...replays,...replays])).toThrow(DriveImportError)
  for (const change of [{scenarioId:'course-inspection'},{version:-1},{seed:1.5},
    {runs:[{input:neutral,ticks:Number.MAX_SAFE_INTEGER}]},{runs:[{input:neutral,ticks:report.ticks-1}]}]) {
    expect(()=>backupDrives(reports,[{key:report.id,value:{...replay,...change}}])).toThrow(DriveImportError)
  }
})

it('rejects unusable reports even when their recordings expired',()=>{
  const {report}=backup()
  const {scores,events}=report.assessment
  for (const change of [{endedAt:NaN},{retryFromTick:report.ticks},{junctionTraffic:'wrong'},{assists:{abs:true}},
    {assessment:undefined},{assessment:{scores,events:[{...events[0],tick:report.ticks+1}]}},
    {assessment:{events,scores:[scores[0],scores[0]]}},{assessment:{events,scores:[{...scores[0],grade:0}]}}]) {
    expect(()=>backupDrives([{key:report.id,value:{...report,...change}}],[])).toThrow(DriveImportError)
  }
})
