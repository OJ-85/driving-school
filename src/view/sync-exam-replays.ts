import type { ExamAttempt, ExamReplayArchive } from '../learning/exam'
import { examStageTicks, maxExamStages } from '../learning/exam-replay-sync'
import { readExamReplaySummaries, readExamReplay, saveExamReplays } from '../learning/progress'

type Send = (resource: string, body: unknown) => Promise<Response>

export async function syncExamReplay(send: Send, attempt: ExamAttempt, local: boolean, status?: { saved: number, total: number }) {
  const {id} = attempt
  if (status && (!Number.isInteger(status.total) || status.total < 1 || status.total > maxExamStages ||
      !Number.isInteger(status.saved) || status.saved < 1 || status.saved > status.total)) throw Error('Invalid exam replay status')
  if (status && status.saved === status.total) {
    if (!local) {
      const stages: ExamReplayArchive = []
      let duration = 0
      for (let index = 0; index < status.total; index++) {
        const response = await send('exam-replay',{id,index})
        if (!response.ok) throw Error('Exam replay download failed')
        const stage = await response.json()
        const ticks = examStageTicks(stage)
        if (ticks === undefined) return 'skipped'
        duration += ticks
        stages.push(stage)
      }
      if (duration !== attempt.ticks) return 'skipped'
      await saveExamReplays(id,stages)
    }
    return 'shared'
  }

  if (!local) return 'absent'
  const summaries = await readExamReplaySummaries(id)
  if (!summaries?.length || summaries.length > maxExamStages || (status && status.total !== summaries.length)) return 'skipped'
  for (let index = status?.saved ?? 0; index < summaries.length; index++) {
    const replay = await readExamReplay(id,index)
    if (!replay) return 'skipped'
    const response = await send('exam-replay',{id,index,total:summaries.length,stage:{summary:summaries[index],replay}})
    if ([400,409,413].includes(response.status)) return 'skipped'
    if (!response.ok) throw Error('Exam replay upload failed')
  }
  return 'shared'
}
