import { isPlainObject } from '../sim/drive-input'
import { examStagesFor, matchesExamStage, type ExamAttempt, type ExamReplayArchive } from './exam'
import { examStageTicks, type ExamReplayStage } from './exam-replay-sync'
import { examAttemptsStore, examReplaysStore, openProgress } from './progress'
import { migrateExport } from './save-format'

function sameExam(value:unknown,attempt:ExamAttempt) {
  return isPlainObject(value) && value.id === attempt.id && value.endedAt === attempt.endedAt &&
    value.ticks === attempt.ticks && (value.kind ?? 'short') === (attempt.kind ?? 'short') &&
    (isPlainObject(value.route) ? value.route.seed : undefined) === attempt.route?.seed
}

// This is a selective repair. Never pass the file to the general data importer.
export function readExamBackup(file:unknown,attempt:ExamAttempt): ExamReplayArchive | undefined {
  const {progress} = migrateExport(file)
  if (!isPlainObject(progress)) return
  const attempts = progress[examAttemptsStore], recordings = progress[examReplaysStore]
  if (!Array.isArray(attempts) || !Array.isArray(recordings)) return
  const matching = attempts.filter(row => row?.key === attempt.id)
  if (matching.length !== 1 || !sameExam(matching[0].value,attempt)) return
  const headers = recordings.filter(row => row?.key === attempt.id)
  if (headers.length !== 1 || !Array.isArray(headers[0].value)) return
  const summaries = headers[0].value
  const plan = examStagesFor(attempt.kind ?? 'short',attempt.route?.seed)
  if (!summaries.length || summaries.length > plan.length || (!attempt.reason && summaries.length !== plan.length)) return
  const inputs = new Map<number,unknown>()
  for (const row of recordings) {
    if (!Array.isArray(row?.key) || row.key[0] !== attempt.id) continue
    const index = row.key[1]
    if (row.key.length !== 2 || !Number.isInteger(index) || index < 0 || index >= summaries.length || inputs.has(index)) return
    inputs.set(index,row.value)
  }
  const stages:ExamReplayArchive = []
  let total = 0
  for (const [index,summary] of summaries.entries()) {
    const stage = {summary,replay:inputs.get(index)} as ExamReplayStage
    const ticks = examStageTicks(stage)
    if (ticks === undefined || !matchesExamStage(stage.replay,plan[index].id,attempt.route?.seed)) return
    total += ticks
    stages.push(stage)
  }
  if (total === attempt.ticks) return stages
}

// Recheck the attempt and current recordings in the write transaction. Another
// tab may have synced a stage or cleared progress while the file was being read.
export async function restoreExamRecordings(attempt:ExamAttempt,stages:ExamReplayArchive) {
  if (!stages.length) throw Error('Empty replay archive')
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction([examAttemptsStore,examReplaysStore],'readwrite')
      const store = tx.objectStore(examReplaysStore)
      const current = tx.objectStore(examAttemptsStore).get(attempt.id)
      const header = store.get(attempt.id)
      const inputs = stages.map((_,index)=>store.get([attempt.id,index]))
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('Cannot restore recording'))
      inputs[inputs.length-1].onsuccess = () => {
        if (!sameExam(current.result,attempt) || !current.result.answers) return tx.abort()
        const summaries = header.result ?? stages.map(stage=>stage.summary)
        if (!Array.isArray(summaries) || summaries.length !== stages.length) return tx.abort()
        let duration = 0
        for (const [index,stage] of stages.entries()) {
          const summary = summaries[index]
          if (summary?.scenarioId !== stage.summary.scenarioId) return tx.abort()
          const replay = inputs[index].result ?? stage.replay
          const ticks = examStageTicks({summary,replay})
          if (ticks === undefined || !matchesExamStage(replay,summary.scenarioId,attempt.route?.seed)) return tx.abort()
          duration += ticks
        }
        if (duration !== attempt.ticks) return tx.abort()
        try {
          if (header.result === undefined) store.add(summaries,attempt.id)
          stages.forEach(({replay},index)=>{
            if (inputs[index].result === undefined) store.add(replay,[attempt.id,index])
          })
        } catch { tx.abort() }
      }
    })
  } finally { db.close() }
}
