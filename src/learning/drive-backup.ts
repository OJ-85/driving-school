import { isPlainObject } from '../sim/drive-input'
import { advanceSession, startRecording } from '../sim/replay'
import { validSharedDrive } from './drive-sync'
import type { DriveReport, SavedReplay } from './history'
import { migrateExport } from './save-format'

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
  if (local.junctionTraffic !== undefined && local.junctionTraffic !== (replay.trafficDensity ?? 'scripted')) return
  if (report.id !== local.id || report.endedAt !== local.endedAt || report.scenarioId !== local.scenarioId ||
      report.ticks !== local.ticks || report.outcome !== local.outcome || report.retryFromTick !== local.retryFromTick ||
      report.lesson !== local.lesson || report.dailyDay !== local.dailyDay) return

  // Check that the bounded input stream actually reaches this outcome at this tick.
  let frame = startRecording(replay)
  for (const { input, ticks } of replay.runs) {
    for (let i = 0; i < ticks; i++) frame = advanceSession(frame, input, replay.version)
  }
  if (frame.tick === local.ticks && frame.outcome === local.outcome) return replay
}
