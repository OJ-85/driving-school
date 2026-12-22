import type { DriveReport, SavedReplay } from './history'
import { isJunctionTraffic } from '../sim/junction-flow'
import { validAssists } from '../sim/driver-assists'
import { roadScenarios } from '../content/road-scenarios'
import type { RatedEvent } from './assessment'
import { areas } from './areas'
import { driveClip } from './hazard-catalog'
import { checkedInput, isPlainObject } from '../sim/drive-input'
import { validAssistance } from '../sim/rural-assistance'
import { HZ } from '../sim/vehicle'
import { hasAdjustableTraffic, startRecording } from '../sim/replay'
import { isBrakingSurface, isEntrySpeed } from '../content/braking-surfaces'
import { isFailurePack } from '../content/failure-packs'

export interface SharedDrive { report: DriveReport, replay: SavedReplay }
export const drivePageSize = 100
export const validDriveId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id)
const integer = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max
const text = (s: unknown) => typeof s === 'string' && s.length <= 4096
const optionalText = (s: unknown) => s === undefined || text(s)

function validEvent(row: RatedEvent, ticks: number) {
  return row && integer(row.tick,0,ticks) && areas.includes(row.area) &&
    ['huomio','virhe','vakava virhe','vaaratilanne'].includes(row.severity) &&
    [row.title,row.tip,row.section].every(text) && optionalText(row.practiceId) &&
    (row.titles === undefined || (isPlainObject(row.titles) && Object.entries(row.titles).every(([lang,title]) =>
      (lang === 'sv' || lang === 'en') && typeof title === 'string' && title.trim().length > 0 && title.length <= 200))) &&
    (row.lawCheckedOn === undefined || (typeof row.lawCheckedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.lawCheckedOn))) &&
    (row.practicePack === undefined || (typeof row.practicePack === 'string' && isFailurePack(row.practicePack)))
}

export function validDriveReport(value: unknown): value is DriveReport {
  const row = value as DriveReport
  if (!row || !validDriveId(row.id) || !integer(row.endedAt,0,8.64e15) ||
      !text(row.title) || !text(row.scenarioId) || !integer(row.ticks,0,3600*HZ) ||
      (row.retryFromTick !== undefined && !integer(row.retryFromTick,0,row.ticks-1)) ||
      !['finished','danger','collision','off-route','timeout'].includes(row.outcome) ||
      (row.lesson !== undefined && !integer(row.lesson,1,1000)) ||
      (row.dailyDay !== undefined && !Number.isSafeInteger(row.dailyDay))) return false
  const stop = row.braking
  if (stop !== undefined && (!stop || !isBrakingSurface(stop.surface) || !isEntrySpeed(stop.entryKmh) ||
      ![stop.beforeBrake,stop.afterBrake].every(n => Number.isFinite(n) && n >= 0))) return false
  return validReportSettings(row) && validSavedAssessment(row.assessment,row.ticks)
}

export function validSavedAssessment(a: DriveReport['assessment'], ticks: number) {
  if (!a || !Array.isArray(a.events) || !a.events.every(event => validEvent(event,ticks)) ||
      !Array.isArray(a.scores) || a.scores.length < 1 || a.scores.length > areas.length || !optionalText(a.suggestion)) return false
  const validScore = (score: typeof a.scores[number]) => score && areas.includes(score.area) &&
    (score.grade === null || integer(score.grade,1,5)) && optionalText(score.strength) &&
    optionalText(score.practiceId) && (score.worst === undefined || validEvent(score.worst,ticks))
  // Drives saved before an assessment area existed lack its row; readers fill it in with withAllAreas.
  return a.scores.every(validScore) && new Set(a.scores.map(score => score.area)).size === a.scores.length &&
    (a.weakest === undefined || validScore(a.weakest))
}

function validReportSettings(report: DriveReport) {
  if (report.clipId !== undefined && (!driveClip(report) || report.dailyDay !== undefined ||
      report.lesson !== undefined || report.junctionTraffic && report.junctionTraffic !== 'scripted')) return false
  if (report.junctionTraffic !== undefined && (!hasAdjustableTraffic(report.scenarioId) ||
      !isJunctionTraffic(report.junctionTraffic))) return false
  if (report.brakingEntryKmh !== undefined && (report.braking || report.outcome === 'finished' ||
      roadScenarios.courseById.get(report.scenarioId)?.task !== 'braking' || !isEntrySpeed(report.brakingEntryKmh))) return false
  return report.assists === undefined || validAssists(report.assists)
}

export function matchesDriveSettings(report: DriveReport, replay: SavedReplay) {
  if (!validReportSettings(report)) return false
  const clip = driveClip(report)
  if (clip && (clip.seed !== replay.seed || clip.version !== replay.version ||
      (replay.trafficDensity ?? 'scripted') !== 'scripted')) return false
  if (report.junctionTraffic !== undefined && report.junctionTraffic !== (replay.trafficDensity ?? 'scripted')) return false
  const speed = report.braking?.entryKmh ?? report.brakingEntryKmh
  if (speed !== undefined && speed !== (replay.entryKmh ?? 30)) return false
  if (report.assists !== undefined && !(validAssists(replay.assists) &&
      report.assists.abs === replay.assists.abs && report.assists.esc === replay.assists.esc)) return false
  return true
}

export function validSharedDrive(value: unknown): value is SharedDrive {
  if (!isPlainObject(value) || Object.keys(value).length !== 2) return false
  const report = value.report as DriveReport, replay = value.replay as SavedReplay
  return validDriveReport(report) && replay?.scenarioId === report.scenarioId &&
    matchesDriveSettings(report, replay) && savedReplayTicks(replay) === report.ticks
}

export function savedReplayTicks(replay: SavedReplay): number | undefined {
  const maxTicks = 3600 * HZ
  if (!replay || !Number.isSafeInteger(replay.seed) || !Array.isArray(replay.runs) || replay.runs.length > maxTicks) return
  try {
    // Check version-specific options with the replay player, without expanding the input runs.
    startRecording(replay)
    let ticks = 0
    for (const run of replay.runs) {
      if (!run || !integer(run.ticks,1,maxTicks-ticks)) return
      checkedInput(run.input,'Uusinta',false,replay.version)
      ticks += run.ticks
    }
    if(validAssistance(replay.assisted,replay.scenarioId,ticks)) return ticks
  } catch { return undefined }
}
