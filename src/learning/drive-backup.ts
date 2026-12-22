import { isPlainObject } from '../sim/drive-input'
import { advanceSession, startRecording } from '../sim/replay'
import { matchesDriveSettings, savedReplayTicks, validDriveReport, validSharedDrive } from './drive-sync'
import type { DriveReport, SavedReplay } from './history'
import { DriveImportError, migrateExport } from './save-format'

function sameDrive(report: DriveReport, local: DriveReport) {
  return report.id === local.id && report.endedAt === local.endedAt && report.scenarioId === local.scenarioId &&
    report.ticks === local.ticks && report.outcome === local.outcome && report.retryFromTick === local.retryFromTick &&
    report.clipId === local.clipId && report.lesson === local.lesson && report.dailyDay === local.dailyDay
}

type Row = {key: IDBValidKey, value: unknown}
type BackupDrive = {report: DriveReport, replay?: SavedReplay}

// Reports outlive their recordings. For a full import, validate compressed
// inputs without expanding or simulating hundreds of saved drives.
export function backupDrives(reports: Row[], replays: Row[]) {
  const drives = new Map<string, BackupDrive>()
  for (const {key,value} of reports) {
    if (!validDriveReport(value) || key !== value.id || drives.has(key)) throw new DriveImportError()
    drives.set(key,{report:value})
  }
  for (const {key,value} of replays) {
    const drive = typeof key === 'string' && drives.get(key)
    const replay = value as SavedReplay
    if (!drive || drive.replay || replay?.scenarioId !== drive.report.scenarioId ||
        !matchesDriveSettings(drive.report,replay) || savedReplayTicks(replay) !== drive.report.ticks)
      throw new DriveImportError()
    drive.replay = replay
  }
  return drives
}

// Validate the file before opening IndexedDB. Read the local keys inside
// the import transaction so a drive saved in another tab cannot be replaced.
export function prepareDriveImport(reports: Row[], replays: Row[]) {
  const drives = backupDrives(reports,replays)
  return (history: IDBObjectStore, recordings: IDBObjectStore, conflict: () => void) => {
    const keys = recordings.getAllKeys()
    keys.onsuccess = () => {
      const saved = new Set(keys.result)
      for (const [id,{report,replay}] of drives) {
        const prior: IDBRequest<DriveReport | undefined> = history.get(id)
        prior.onsuccess = () => {
          const local = prior.result
          if (local && (!sameDrive(report,local) || (replay && !matchesDriveSettings(local,replay)))) {
            conflict()
            return
          }
          if (!local) history.add(report)
          else if (!validDriveReport(local)) history.put(report)
          if (replay && !saved.has(id)) recordings.add(replay,id)
        }
      }
    }
  }
}

function uniqueValue(rows: unknown, id: string): unknown {
  if (!Array.isArray(rows)) return
  const matching = rows.filter(row => row?.key === id)
  if (matching.length === 1) return matching[0].value
}

// Only the selected recording may leave this reader. The local report supplies all feedback.
export function readDriveBackup(file: unknown, local: DriveReport): SavedReplay | undefined {
  const { progress } = migrateExport(file)
  if (!isPlainObject(progress)) return
  const pair = {
    report: uniqueValue(progress['drive-reports'], local.id),
    replay: uniqueValue(progress['drive-replays'], local.id),
  }
  if (!validSharedDrive(pair)) return
  const { report, replay } = pair
  if (!matchesDriveSettings(local, replay)) return
  if (!sameDrive(report,local)) return

  // Check that the bounded input stream actually reaches this outcome at this tick.
  let frame = startRecording(replay)
  for (const { input, ticks } of replay.runs) {
    for (let i = 0; i < ticks; i++) frame = advanceSession(frame, input, replay.version)
  }
  if (frame.tick === local.ticks && frame.outcome === local.outcome) return replay
}
