import { examResumeKey } from '../controls/storage-keys'
import { advanceSession, startRecording, type Recording, type Session } from '../sim/replay'
import { finishExamStage, type ExamKind, type ExamStageResult } from './exam'
import { packReplay, unpackReplay, type SavedReplay } from './history'

// A reload in the middle of a 45-minute exam should not throw away the stages already driven.
// Only the recordings are kept: each stage's result is rebuilt by replaying it.
export interface ExamProgress { version: 1, kind: ExamKind, seed?: number, savedAt: number, stages: SavedReplay[] }

const maxAge = 24 * 60 * 60 * 1000

export function examProgress(kind: ExamKind, seed: number | undefined, records: Recording[], now = Date.now()): ExamProgress {
  return { version: 1, kind, seed, savedAt: now, stages: records.map(packReplay) }
}

export function readExamProgress(raw: string | null, now = Date.now()): ExamProgress | undefined {
  if (!raw) return undefined
  try {
    const saved = JSON.parse(raw) as Partial<ExamProgress>
    if (saved?.version !== 1 || (saved.kind !== 'short' && saved.kind !== 'full')) return undefined
    if (typeof saved.savedAt !== 'number' || now - saved.savedAt > maxAge || saved.savedAt > now + 60_000) return undefined
    if (!Array.isArray(saved.stages) || !saved.stages.length) return undefined
    if (saved.seed !== undefined && typeof saved.seed !== 'number') return undefined
    return saved as ExamProgress
  } catch { return undefined }
}

// Replays each saved stage to its end. Keeps only the latest frame, since a full exam stage is long.
export function resumeExam(progress: ExamProgress): (ExamStageResult & { end: Session })[] {
  return progress.stages.map(saved => {
    const record = unpackReplay(saved)
    let state = startRecording(record)
    for (const input of record.inputs) state = advanceSession(state, input, record.version)
    return finishExamStage(state, record)
  })
}

export function loadExamProgress(): ExamProgress | undefined {
  try { return readExamProgress(localStorage.getItem(examResumeKey)) } catch { return undefined }
}
export function saveExamProgress(progress: ExamProgress) {
  try { localStorage.setItem(examResumeKey, JSON.stringify(progress)) } catch { /* Storage full or blocked: the exam still runs. */ }
}
export function clearExamProgress() {
  try { localStorage.removeItem(examResumeKey) } catch { /* Nothing to clear. */ }
}
