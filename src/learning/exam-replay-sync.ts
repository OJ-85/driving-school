import type { ExamReplayArchive, ExamReplaySummary } from './exam'
import { savedReplayTicks, validSavedAssessment } from './drive-sync'
import { isPlainObject } from '../sim/drive-input'

export type ExamReplayStage = ExamReplayArchive[number]
// A full driving test currently records up to six sequential stages.
export const maxExamStages = 6

export function examStageTicks(value: unknown): number | undefined {
  if (!isPlainObject(value) || !isPlainObject(value.summary) || !isPlainObject(value.replay)) return
  const { summary, replay } = value as unknown as ExamReplayStage
  if (typeof summary.scenarioId !== 'string' || replay.scenarioId !== summary.scenarioId) return
  const ticks = savedReplayTicks(replay)
  if (ticks !== undefined && validExamSummary(summary,ticks)) return ticks
}

export function validExamSummary(summary: ExamReplaySummary, ticks: number) {
  if (!summary || !validSavedAssessment(summary.assessment,ticks)) return false
  for (const events of [summary.en,summary.sv]) {
    if (!Array.isArray(events) || events.length !== summary.assessment.events.length ||
        !events.every(event => event && typeof event.title === 'string' && event.title.length <= 4096 &&
          typeof event.tip === 'string' && event.tip.length <= 4096)) return false
  }
  return true
}
