import { examResumeKey } from '../controls/storage-keys'
import { advanceSession, startRecording, type Recording } from '../sim/replay'
import { examStagesFor, examVerdict, finishExamStage, matchesExamStage, type ExamKind } from './exam'
import { savedReplayTicks } from './drive-sync'
import { packReplay, unpackReplay, type SavedReplay } from './history'

// A reload in the middle of a 45-minute exam should not throw away the stages already driven.
// Save inputs only. The optional in-progress drive never counts as a completed stage.
export interface ExamProgress {
  version: 1
  kind: ExamKind
  seed?: number
  savedAt: number
  stages: SavedReplay[]
  paused?: SavedReplay
}

const maxAge = 24 * 60 * 60 * 1000

export function examProgress(kind: ExamKind, seed: number | undefined, records: Recording[], now = Date.now()): ExamProgress {
  return { version: 1, kind, seed, savedAt: now, stages: records.map(packReplay) }
}

// Reuse the packed, completed stages so that a pause near the end of the
// exam doesn't need to reprocess the whole rural drive.
export function pausedExamProgress(boundary:ExamProgress,record:Recording,now=Date.now()):ExamProgress {
  return {...boundary,savedAt:now,paused:packReplay(record)}
}

export function readExamProgress(raw: string | null, now = Date.now()): ExamProgress | undefined {
  if (!raw) return undefined
  try {
    const saved = JSON.parse(raw) as ExamProgress
    if (saved?.version !== 1 || (saved.kind !== 'short' && saved.kind !== 'full')) return undefined
    if (!Number.isSafeInteger(saved.savedAt) || saved.savedAt < 0 || now - saved.savedAt > maxAge || saved.savedAt > now + 60_000) return
    if (saved.seed !== undefined && (!Number.isInteger(saved.seed) || saved.seed < 0 || saved.seed > 0xffffffff)) return
    const plan = examStagesFor(saved.kind,saved.seed)
    if (!Array.isArray(saved.stages) || !saved.stages.length || saved.stages.length >= plan.length) return
    for (const [index,stage] of saved.stages.entries()) {
      if (!stage || !matchesExamStage(stage,plan[index].id,saved.seed) || !savedReplayTicks(stage)) return
    }
    if (saved.paused !== undefined && (!saved.paused ||
        !matchesExamStage(saved.paused,plan[saved.stages.length].id,saved.seed) || !savedReplayTicks(saved.paused))) return
    return saved
  } catch { return undefined }
}

// Only completed stages can advance the exam. A pause must end in a live
// drive, including when a previous stage has the same recording format.
export async function resumeExam(progress: ExamProgress, checkpoint?: (stage:number)=>Promise<void>) {
  const stages: ReturnType<typeof finishExamStage>[] = []
  async function replay(saved:SavedReplay) {
    const record = unpackReplay(saved)
    let state = startRecording(record)
    let lastYield = performance.now()
    for (const [index,input] of record.inputs.entries()) {
      if (state.outcome !== 'driving') throw Error('Input after the end of an exam stage')
      if (checkpoint && (index === 0 || (index % 256 === 0 && performance.now()-lastYield >= 12))) {
        await checkpoint(stages.length)
        lastYield = performance.now()
      }
      state = advanceSession(state, input, record.version)
    }
    return {record,state}
  }
  for (const saved of progress.stages) {
    const {record,state}=await replay(saved)
    if (state.outcome === 'driving') throw Error('Incomplete exam stage')
    stages.push(finishExamStage(state,record))
    if (examVerdict(stages,progress.kind,progress.seed).complete) throw Error('Exam already ended')
  }
  const paused=progress.paused && await replay(progress.paused)
  if(paused && paused.state.outcome!=='driving') throw Error('Paused exam stage already ended')
  return {stages,paused}
}

export function loadExamProgress() {
  try { return localStorage.getItem(examResumeKey) } catch { return null }
}
export function saveExamProgress(progress: ExamProgress) {
  try { localStorage.setItem(examResumeKey, JSON.stringify(progress)); return true } catch { return false }
}
export function clearExamProgress() {
  try { localStorage.removeItem(examResumeKey) } catch { /* Nothing to clear. */ }
}
