import type { ExamAttempt, ExamReplayArchive } from '../learning/exam'
import { validExamArchive } from '../learning/exam-archive'
import { maxExamStages } from '../learning/exam-replay-sync'
import type { SavedReplay } from '../learning/history'
import { readExamReplaySummaries, readExamReplay, saveExamReplays } from '../learning/progress'

type Send = (resource: string, body: unknown) => Promise<Response>

async function localStages(attempt:ExamAttempt,local:ReadonlySet<number>,start:number,expected?:number) {
  const summaries = await readExamReplaySummaries(attempt.id)
  if (!Array.isArray(summaries) || !summaries.length || summaries.length > maxExamStages ||
      (expected !== undefined && expected !== summaries.length)) return
  for (let i=start;i<summaries.length;i++) if (!local.has(i)) return
  const inputs = new Map<number,SavedReplay>()
  for (let i=start;i<summaries.length;i++) {
    const replay = await readExamReplay(attempt.id,i)
    if (!replay) return
    inputs.set(i,replay)
  }
  if (validExamArchive({attempt,summaries,inputs})) return {summaries,inputs}
}

export async function syncExamReplay(send: Send, attempt: ExamAttempt, local: ReadonlySet<number> | undefined, status?: { saved: number, total: number }, verifyLocal = false) {
  const {id} = attempt
  if (status && (!Number.isInteger(status.total) || status.total < 1 || status.total > maxExamStages ||
      !Number.isInteger(status.saved) || status.saved < 1 || status.saved > status.total)) throw Error('Invalid exam replay status')
  let total: number
  if (status && status.saved === status.total) {
    total = status.total
    // Keep ordinary sync key-only. An explicit recovery can target a damaged
    // stage whose key is still present, so verify that exam before skipping it.
    if (local && Array.from({length:total}).every((_,i)=>local.has(i)) &&
        (!verifyLocal || await localStages(attempt,local,0,total))) return 'shared'
  } else {
    if (!local) return 'absent'
    const start = status?.saved ?? 0
    const upload = await localStages(attempt,local,start,status?.total)
    if (!upload) return 'skipped'
    total = upload.summaries.length
    for (const [index,replay] of upload.inputs) {
      const response = await send('exam-replay',{id,index,total,stage:{summary:upload.summaries[index],replay}})
      if ([400,409,413].includes(response.status)) return 'skipped'
      if (!response.ok) throw Error('Exam replay upload failed')
    }
    if (!start || await localStages(attempt,local,0,total)) return 'shared'
  }

  // Even the uploading device can lose a previously sent stage before it
  // resumes. Validate the entire remote archive before replacing local data.
  const stages: ExamReplayArchive = []
  for (let index = 0; index < total; index++) {
    const response = await send('exam-replay',{id,index})
    if (!response.ok) throw Error('Exam replay download failed')
    const stage = await response.json()
    if (!stage?.summary || !stage.replay) return 'skipped'
    stages.push(stage)
  }
  const summaries = stages.map(stage=>stage.summary)
  const inputs = new Map(stages.map(({replay},i)=>[i,replay]))
  if (!validExamArchive({attempt,summaries,inputs})) return 'skipped'
  await saveExamReplays(id,stages)
  return 'shared'
}
