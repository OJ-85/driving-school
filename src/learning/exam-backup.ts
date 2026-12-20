import { isPlainObject } from '../sim/drive-input'
import type { ExamAttempt, ExamReplayArchive, ExamReplaySummary } from './exam'
import { validExamArchive } from './exam-archive'
import { backupExams, mergeExamRecordings, sameExam, sameResult } from './exam-import'
import { validExamGrade, validExamTime, validSharedExam } from './exam-sync'
import { examAttemptsStore, examReplaysStore, openProgress } from './progress'
import { ExamImportError, migrateExport, readBackupAnswers } from './save-format'

// A damaged or ambiguous entry must not prevent recovery of a different test.
export function readResultBackup(file:unknown,ids:ReadonlySet<string>) {
  const {progress} = migrateExport(file)
  const rows = isPlainObject(progress) && progress[examAttemptsStore]
  const results = new Map<string,ExamAttempt>()
  if (!Array.isArray(rows)) return results
  const seen = new Set<string>()
  for (const row of rows) {
    const id = row?.key
    if (!ids.has(id)) continue
    if (seen.has(id)) {
      results.delete(id)
      continue
    }
    seen.add(id)
    try {
      const exam = backupExams([row],[]).get(id)
      if (exam) results.set(id,exam.attempt)
    } catch (error) {
      if (!(error instanceof ExamImportError)) throw error
    }
  }
  return results
}

// Only fill gaps in the date and grades. Keep the verdict, reflection (including
// an unfinished one), feedback and practice recommendations from this device.
export function repairResult(local:unknown,backup:ExamAttempt,summaries?:ExamReplaySummary[]) {
  if (!isPlainObject(local) || validSharedExam({...local,answers:undefined})) return
  const endedAt = validExamTime(local.endedAt) ? local.endedAt : backup.endedAt
  const dated = {...local,endedAt}
  if (!sameExam(dated,backup) || local.reason !== backup.reason) return
  if (summaries !== undefined && !validExamArchive({attempt:backup,summaries,inputs:new Map()})) return
  const candidate = {...dated,answers:undefined}
  if (validSharedExam(candidate)) {
    if (sameResult(candidate,backup)) return dated
    return
  }
  // A file alone cannot establish grades. Require the original local stage
  // assessments and reject even one conflicting, intact area grade.
  if (!summaries) return
  if (Array.isArray(local.scores) && local.scores.some(score =>
    validExamGrade(score?.grade) && !backup.scores.some(s => s.area === score.area && s.grade === score.grade))) return
  const repaired = {...dated,scores:backup.scores}
  if (validSharedExam({...repaired,answers:undefined})) return repaired
}

export async function restoreResults(results:ReadonlyMap<string,ExamAttempt>,current:()=>boolean) {
  if (!results.size) return 0
  const db = await openProgress()
  try {
    return await new Promise<number>((resolve,reject) => {
      const tx = db.transaction([examAttemptsStore,examReplaysStore],'readwrite')
      const attempts = tx.objectStore(examAttemptsStore), recordings = tx.objectStore(examReplaysStore)
      let count = 0
      tx.oncomplete = () => resolve(count)
      tx.onabort = () => reject(tx.error ?? new Error('Cannot restore results'))
      for (const [id,backup] of results) {
        const row = attempts.get(id)
        const index = recordings.get(id)
        index.onsuccess = () => {
          if (!current()) return tx.abort()
          const repaired = repairResult(row.result,backup,index.result)
          if (!repaired) return
          attempts.put(repaired)
          count++
        }
      }
    })
  } finally { db.close() }
}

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
