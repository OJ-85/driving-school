import { isPlainObject } from '../sim/drive-input'
import type { ExamAttempt, ExamReplayArchive } from './exam'
import { backupExams, mergeExamRecordings, sameResult } from './exam-import'
import { examAttemptsStore, examReplaysStore, openProgress } from './progress'
import { ExamImportError, migrateExport, readBackupAnswers } from './save-format'

// Check only this attempt, without importing settings or other progress.
// Selective recovery promises a complete recording, unlike general import.
export function readExamBackup(file:unknown,attempt:ExamAttempt): ExamReplayArchive | undefined {
  const {progress} = migrateExport(file)
  if (!isPlainObject(progress)) return
  const attempts = progress[examAttemptsStore], recordings = progress[examReplaysStore]
  if (!Array.isArray(attempts) || !Array.isArray(recordings)) return
  const matching = attempts.filter(row => row?.key === attempt.id)
  const selected = recordings.filter(row => (Array.isArray(row?.key) ? row.key[0] : row?.key) === attempt.id)
  try {
    const exam = backupExams(matching,selected).get(attempt.id)
    if (!exam?.summaries || exam.inputs.size !== exam.summaries.length || !sameResult(attempt,exam.attempt)) return
    return exam.summaries.map((summary,i)=>({summary,replay:exam.inputs.get(i)!}))
  } catch (error) {
    if (!(error instanceof ExamImportError)) throw error
  }
}

// Recheck the attempt and current recordings in the write transaction. Another
// tab may have synced a stage or cleared progress while the file was being read.
export async function restoreExamRecordings(attempt:ExamAttempt,stages:ExamReplayArchive) {
  if (!stages.length) throw Error('Empty replay archive')
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction([examAttemptsStore,examReplaysStore],'readwrite')
      const current = tx.objectStore(examAttemptsStore).get(attempt.id)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('Cannot restore recording'))
      current.onsuccess = () => {
        if (!readBackupAnswers(current.result?.answers) || !sameResult(current.result,attempt)) tx.abort()
      }
      mergeExamRecordings(tx.objectStore(examReplaysStore),{
        attempt,
        summaries:stages.map(stage=>stage.summary),
        inputs:new Map(stages.map(({replay},i)=>[i,replay])),
      },()=>tx.abort(),true)
    })
  } finally { db.close() }
}
