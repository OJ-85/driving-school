import type { ExamReplayArchive, ExamReplaySummary } from './exam'
import { savedReplayTicks, validSavedAssessment } from './drive-sync'
import { isPlainObject } from '../sim/drive-input'
import { assistedRoute, assistedTicks } from '../sim/rural-assistance'

export type ExamReplayStage = ExamReplayArchive[number]
// A full driving test currently records up to six sequential stages.
export const maxExamStages = 6

export function examStageTicks(value: unknown): number | undefined {
  if (!isPlainObject(value) || !isPlainObject(value.summary) || !isPlainObject(value.replay)) return
  const { summary, replay } = value as unknown as ExamReplayStage
  if (typeof summary.scenarioId !== 'string' || replay.scenarioId !== summary.scenarioId) return
  const ticks = savedReplayTicks(replay)
  if (ticks !== undefined && (summary.ticks === undefined || summary.ticks === ticks) &&
      validExamSummary(summary,ticks) && summary.assistedTicks===assistedTicks(replay.assisted)) return ticks
}

export function validExamSummary(summary: ExamReplaySummary, limit: number) {
  if (!summary) return false
  const ticks = summary.ticks === undefined ? limit : summary.ticks
  const assisted=summary.assistedTicks
  if (assisted!==undefined && (summary.scenarioId!==assistedRoute || summary.ticks===undefined ||
      !Number.isSafeInteger(assisted) || assisted<0 || assisted>ticks)) return false
  if (!Number.isSafeInteger(ticks) || ticks < 0 || ticks > limit || !validSavedAssessment(summary.assessment,ticks)) return false
  for (const events of [summary.en,summary.sv]) {
    if (!Array.isArray(events) || events.length !== summary.assessment.events.length ||
        !events.every(event => event && typeof event.title === 'string' && event.title.length <= 4096 &&
          typeof event.tip === 'string' && event.tip.length <= 4096)) return false
  }
  return true
}
