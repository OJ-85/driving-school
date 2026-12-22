import { examResumeKey } from '../controls/storage-keys'
import { advanceSession, startRecording, type Recording } from '../sim/replay'
import { examStagesFor, examVerdict, finishExamStage, matchesExamStage, type ExamKind } from './exam'
import { savedReplayTicks } from './drive-sync'
import { packReplay, unpackReplay, type SavedReplay } from './history'
import { examDrafts, openProgress } from './progress'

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
export function currentExamSave(savedAt:number,now=Date.now()) {
  return Number.isSafeInteger(savedAt) && savedAt>=0 && now-savedAt<=maxAge && savedAt<=now+60_000
}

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
    if (!currentExamSave(saved.savedAt,now)) return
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

export function examProgressKey() {
  try { return localStorage.getItem(examResumeKey) } catch { return null }
}

// Keep short pauses synchronous, including the last pause before a tab closes.
// A wheel can generate a different sample every tick, exceeding Web Storage
// well before the end of one rural stage. Store the exact same JSON in IndexedDB.
const inlineLimit=512*1024
const prefix='idb:'
let revision=0

async function draft<T>(mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest<T>) {
  const db=await openProgress()
  try {
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(examDrafts,mode)
      const request=run(tx.objectStore(examDrafts))
      tx.oncomplete=()=>resolve(request.result)
      tx.onabort=()=>reject(tx.error)
    })
  } finally { db.close() }
}

export async function loadExamProgress(key:string) {
  const raw=key.startsWith(prefix) ? await draft('readonly',store=>store.get(key)) : key
  return typeof raw==='string' ? readExamProgress(raw) : undefined
}

function discard(key:string|null) {
  if(key?.startsWith(prefix)) void draft('readwrite',store=>store.delete(key)).catch(()=>{})
}

export async function saveExamProgress(progress:ExamProgress) {
  const request=++revision
  const previous=examProgressKey()
  let pending:string|undefined
  try {
    const raw=JSON.stringify(progress)
    if(raw.length>inlineLimit) {
      const key=prefix+crypto.getRandomValues(new Uint32Array(4)).join('-')
      await draft('readwrite',store=>store.add(raw,key))
      pending=key
      // A newer pause, a finished test or another tab can win during the write.
      if(request!==revision || examProgressKey()!==previous) return false
    }
    localStorage.setItem(examResumeKey,pending ?? raw)
    pending=undefined
    discard(previous)
    return true
  } catch { return false }
  finally { if(pending) discard(pending) }
}
export function clearExamProgress() {
  revision++
  const key=examProgressKey()
  try { localStorage.removeItem(examResumeKey) } catch { return }
  discard(key)
}
