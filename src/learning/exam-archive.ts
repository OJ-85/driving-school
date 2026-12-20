import { examStagesFor, matchesExamStage, type ExamAttempt, type ExamReplaySummary } from './exam'
import { examStageTicks, validExamSummary } from './exam-replay-sync'
import type { SavedReplay } from './history'

export type ExamArchive = {attempt: ExamAttempt, summaries?: ExamReplaySummary[], inputs: Map<number,SavedReplay>}

// History reads the index first and only loads a selected recording on demand.
// Use the same checks for a partial backup or a complete sync transfer.
export function validExamArchive({attempt,summaries,inputs}: ExamArchive) {
  if (summaries === undefined) return !inputs.size
  const plan = examStagesFor(attempt.kind ?? 'short',attempt.route?.seed)
  if (!Array.isArray(summaries) || !summaries.length || !plan || summaries.length > plan.length ||
      (!attempt.reason && summaries.length !== plan.length)) return false
  let duration = 0, present = 0, known = 0
  for (const [index,summary] of summaries.entries()) {
    if (summary?.scenarioId !== plan[index].id) return false
    let ticks = summary.ticks
    if (inputs.has(index)) {
      const replay = inputs.get(index)!
      ticks = examStageTicks({summary,replay})
      if (ticks === undefined || !matchesExamStage(replay,summary.scenarioId,attempt.route?.seed)) return false
      present++
    } else if (!validExamSummary(summary,attempt.ticks)) return false
    if (ticks !== undefined) {
      duration += ticks
      known++
    }
  }
  if (present !== inputs.size || duration > attempt.ticks || (known === summaries.length && duration !== attempt.ticks)) return false
  if (!attempt.reason && summaries.some(s=>s.assessment.events.some(event=>event.severity === 'vaaratilanne'))) return false
  // The result records the lowest observed grade for each area, across all stages.
  return attempt.scores.every(({area,grade}) => {
    const grades = summaries.map(s => s.assessment.scores.find(score => score.area === area)?.grade)
      .filter(n => n != null)
    return grade === (grades.length ? Math.min(...grades) : null)
  })
}
