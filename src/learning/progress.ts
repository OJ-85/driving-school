import { cleanFinish, type DriveReport, type SavedReplay } from './history'
import { validDriveReport, validSharedDrive } from './drive-sync'
import type { ExamAttempt, ExamReplayArchive, ExamReplaySummary } from './exam'
import { readableExamHistory, validEvidence, validExamId } from './exam-sync'
import { DriveImportError, ExamImportError, readBackupAnswers, withAllAreas } from './save-format'
import { nextTheoryReview, theoryPassKey, validTheorySchedule, type TheoryCard, type TheoryReview } from './theory-review'
import { mergeTheoryCards, passedTasks as store, theoryChanges, theoryReviews, theoryStores } from './theory-storage'

export { store as passedTasks, theoryReviews, theoryChanges }
const reports = 'drive-reports'
const replays = 'drive-replays'
const exams = 'exam-attempts'
const examReplays = 'exam-replays'
export const examDrafts = 'exam-drafts'
export { exams as examAttemptsStore, examReplays as examReplaysStore }
export function openProgress(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ajovuoro', 7)
    request.onupgradeneeded = event => {
      if (event.oldVersion < 1) request.result.createObjectStore(store)
      if (event.oldVersion < 2) {
        request.result.createObjectStore(reports, { keyPath: 'id' })
        request.result.createObjectStore(replays)
      }
      if (event.oldVersion < 3) request.result.createObjectStore(exams, { keyPath: 'id' })
      if (event.oldVersion < 4) request.result.createObjectStore(theoryReviews, { keyPath: 'id' })
      if (event.oldVersion < 5) request.result.createObjectStore(theoryChanges)
      if (event.oldVersion < 6) request.result.createObjectStore(examReplays)
      if (event.oldVersion < 7) request.result.createObjectStore(examDrafts)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      request.onsuccess = () => request.result.close()
      reject(new Error('Edistymistietokanta on varattu.'))
    }
    request.onsuccess = () => resolve(request.result)
  })
}

// Read keys and values together: replays and task completions use out-of-line keys.
export async function exportProgress() {
  const db = await openProgress()
  try {
    // Unfinished driving tests stay in this profile, as with inline saves.
    const names = Array.from(db.objectStoreNames).filter(name=>name!==examDrafts)
    return await new Promise<Record<string, { key: IDBValidKey, value: unknown }[]>>((resolve, reject) => {
      const tx = db.transaction(names)
      const pending = names.map(name => {
        const records = tx.objectStore(name)
        return { name, keys: records.getAllKeys(), values: records.getAll() }
      })
      tx.oncomplete = () => resolve(Object.fromEntries(pending.map(({name, keys, values}) => [
        name, keys.result.map((key, index) => {
          const value = values.result[index]
          // Self-assessments use a Map in IndexedDB. Keep the area names and explicit null grades in JSON.
          if (name === exams && value.answers instanceof Map) {
            return { key, value: { ...value, answers: Object.fromEntries(value.answers) } }
          }
          return { key, value }
        }),
      ])))
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

/** Store names an export may restore, and whether each keeps its key inside the value. */
export const importableStores = { [store]: false, [reports]: true, [replays]: false, [exams]: true,
  [theoryReviews]: true, [theoryChanges]: false, [examReplays]: false } as const

type ExportRow = { key: IDBValidKey, value: unknown }
const validKey = (key: unknown): key is IDBValidKey => typeof key === 'string' || (typeof key === 'number' && Number.isFinite(key))
  || (Array.isArray(key) && key.length > 0 && key.every(validKey))

/** Checks a data export's progress section and returns only rows that fit the known stores. */
export function importRows(progress: unknown) {
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) throw new Error('Tiedostosta puuttuvat edistymistiedot.')
  const rows: Record<string, ExportRow[]> = {}
  for (const [name, inline] of Object.entries(importableStores)) {
    const list = (progress as Record<string, unknown>)[name]
    if (list === undefined) continue
    if (!Array.isArray(list)) {
      if (name === reports || name === replays) throw new DriveImportError()
      if (name === exams || name === examReplays) throw new ExamImportError()
      throw new Error('Virheellinen tietovarasto: ' + name)
    }
    rows[name] = list.filter((row): row is ExportRow => !!row && typeof row === 'object' && validKey(row.key) && row.value !== undefined
      && (!inline || (!!row.value && typeof row.value === 'object' && (row.value as { id?: unknown }).id === row.key)))
    if ((name === reports || name === replays) && rows[name].length !== list.length) throw new DriveImportError()
    if ((name === exams || name === examReplays) && rows[name].length !== list.length) throw new ExamImportError()
    // Dropping a malformed review but keeping its timestamp would mark it complete.
    if ((name === theoryReviews || name === theoryChanges) && rows[name].length !== list.length)
      throw new Error('Virheellinen teoriakertaus.')
  }
  return rows
}

/** A change without a scheduled review means the final interval was completed.
 * Files from before the change log only contain active reviews. Passed tasks
 * are restored independently so they survive schedule changes in either direction. */
export function backupReviewCards(rows: Record<string,ExportRow[]>) {
  const cards = new Map<string,TheoryCard>()
  const changes = new Map<string,number>()
  if (!rows[theoryReviews] && rows[theoryChanges]?.length) throw new Error('Kertausjono puuttuu.')
  for (const {key,value} of rows[theoryChanges] ?? []) {
    if (typeof key !== 'string' || !key || changes.has(key) || typeof value !== 'number')
      throw new Error('Virheellinen kertausaika.')
    changes.set(key,value)
  }
  for (const {key,value} of rows[theoryReviews] ?? []) {
    const review = value as TheoryReview
    if (typeof key !== 'string' || !key || cards.has(key) || !Number.isInteger(review.step))
      throw new Error('Virheellinen teoriakertaus.')
    cards.set(key,{id:key,passed:false,updated:changes.get(key) ?? 0,step:review.step,dueDay:review.dueDay})
    changes.delete(key)
  }
  for (const [id,updated] of changes) cards.set(id,{id,passed:false,updated,step:null,dueDay:0})
  const result = [...cards.values()]
  if (!result.every(validTheorySchedule)) throw new Error('Virheellinen kertausaikataulu.')
  return result
}

/** Restore matching rows without losing submitted ratings absent from an older export. */
export async function importProgress(progress: unknown) {
  const rows = importRows(progress)
  const cards = backupReviewCards(rows)
  const restoreDrives = rows[reports]?.length || rows[replays]?.length
    ? (await import('./drive-backup')).prepareDriveImport(rows[reports] ?? [],rows[replays] ?? []) : undefined
  const restoreExams = rows[exams]?.length || rows[examReplays]?.length
    ? (await import('./exam-import')).prepareExamImport(rows[exams] ?? [],rows[examReplays] ?? []) : undefined
  const db = await openProgress()
  try {
    const names = Object.keys(rows).filter(name => db.objectStoreNames.contains(name))
    if (!names.length) return 0
    await new Promise<void>((resolve, reject) => {
      const stores = new Set(names)
      if (cards.length) for (const name of theoryStores) stores.add(name)
      if (restoreDrives) { stores.add(reports); stores.add(replays) }
      if (restoreExams) { stores.add(exams); stores.add(examReplays) }
      const tx = db.transaction([...stores], 'readwrite')
      let conflict: Error | undefined
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(conflict ?? tx.error)
      try {
        restoreDrives?.(tx.objectStore(reports),tx.objectStore(replays),() => {
          conflict = new DriveImportError()
          tx.abort()
        })
        restoreExams?.(tx.objectStore(exams),tx.objectStore(examReplays),() => {
          conflict = new ExamImportError()
          tx.abort()
        })
        for (const {key,value} of rows[store] ?? []) tx.objectStore(store).put(value,key)
        mergeTheoryCards(tx,cards)
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
    return names.reduce((sum,name) => sum + rows[name].length,0)
  } finally { db.close() }
}

export async function clearProgress() {
  const db = await openProgress()
  try {
    const names = Array.from(db.objectStoreNames)
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(names, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      try {
        for (const name of names) tx.objectStore(name).clear()
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally { db.close() }
}

export async function readProgress(): Promise<Set<string>> {
  const db = await openProgress()
  try {
    return await new Promise<Set<string>>((resolve, reject) => {
      const request = db.transaction(store).objectStore(store).getAllKeys()
      request.onsuccess = () => resolve(new Set(request.result.filter((key): key is string => typeof key === 'string')))
      request.onerror = () => reject(request.error)
    })
  } finally { db.close() }
}

export async function readTheoryProgress() {
  const db = await openProgress()
  try {
    return await new Promise<{passed:Set<string>, reviews:Map<string,TheoryReview>}>((resolve,reject) => {
      const tx = db.transaction([store,theoryReviews])
      const keys = tx.objectStore(store).getAllKeys()
      const queue: IDBRequest<TheoryReview[]> = tx.objectStore(theoryReviews).getAll()
      tx.oncomplete = () => resolve({
        passed:new Set(keys.result.filter((key): key is string => typeof key === 'string')),
        reviews:new Map(queue.result.map(review => [review.id,review])),
      })
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function saveTheoryAnswer(id: string, correct: boolean, day: number) {
  const results = await saveTheoryAnswers([{id,correct}],day)
  return results.get(id)
}

export async function saveTheoryAnswers(entries: {id:string,correct:boolean}[], day: number) {
  const db = await openProgress()
  try {
    return await new Promise<Map<string,TheoryReview | undefined>>((resolve,reject) => {
      const tx = db.transaction([store,theoryReviews,theoryChanges],'readwrite')
      const queue = tx.objectStore(theoryReviews)
      const results = new Map<string,TheoryReview | undefined>()
      tx.oncomplete = () => resolve(results)
      tx.onabort = () => reject(tx.error)
      for (const {id,correct} of entries) {
        const prior: IDBRequest<TheoryReview | undefined> = queue.get(id)
        prior.onsuccess = () => {
          // A single write transaction keeps review dates consistent across tabs.
          const next = nextTheoryReview(id,prior.result,correct,day)
          results.set(id,next)
          if (next !== prior.result) {
            // Retain the last change even after the final review leaves the queue.
            const changes = tx.objectStore(theoryChanges)
            const stamp = changes.get(id)
            stamp.onsuccess = () => changes.put(Math.max(Date.now(),(stamp.result ?? 0)+1),id)
            if (next) queue.put(next)
            else queue.delete(id)
          }
          if (correct) tx.objectStore(store).put(true,theoryPassKey(id))
        }
      }
    })
  } finally { db.close() }
}

export function savePassedTask(key: string) {
  return savePassedTasks([key])
}

export async function savePassedTasks(keys: readonly string[]) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(store,'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      const tasks = tx.objectStore(store)
      for (const key of keys) tasks.put(true,key)
    })
  } finally { db.close() }
}

async function readHistory<T>(name: string, query: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openProgress()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = query(db.transaction(name).objectStore(name))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally { db.close() }
}

export async function readExamHistory() {
  const rows = await readHistory<unknown[]>(exams, store => store.getAll())
  return readableExamHistory(rows)
}

export async function saveExamReplays(id:string, stages:ExamReplayArchive) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(examReplays,'readwrite'), store = tx.objectStore(examReplays)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      try {
        store.put(stages.map(stage => stage.summary),id)
        stages.forEach((stage,index) => store.put(stage.replay,[id,index]))
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally { db.close() }
}

export async function savedExamReplayStages() {
  // Read only keys, even for long recordings. IndexedDB returns the summary
  // strings before the [attempt ID, stage index] keys in this same snapshot.
  const keys = await readHistory(examReplays, store => store.getAllKeys())
  const stages = new Map<string,Set<number>>()
  for (const key of keys) {
    if (typeof key === 'string') stages.set(key,new Set())
    else if (Array.isArray(key) && key.length === 2 && typeof key[0] === 'string' && typeof key[1] === 'number')
      stages.get(key[0])?.add(key[1])
  }
  return stages
}

export function readExamReplaySummaries(id:string): Promise<ExamReplaySummary[] | undefined> {
  return readHistory(examReplays,store => store.get(id))
}

// Read the selected exam in one snapshot. Leave the (potentially large)
// input recordings in IndexedDB until the learner actually starts a replay.
export async function readExamReplayIndex(id:string) {
  const db = await openProgress()
  try {
    return await new Promise<{summaries?:ExamReplaySummary[],available:Set<number>}>((resolve,reject) => {
      const tx = db.transaction(examReplays)
      const store = tx.objectStore(examReplays)
      const summaries = store.get(id)
      const keys = store.getAllKeys(IDBKeyRange.bound([id,0],[id,Infinity]))
      tx.onabort = () => reject(tx.error)
      tx.oncomplete = () => {
        const available = new Set<number>()
        for (const key of keys.result)
          if (Array.isArray(key) && key.length === 2 && typeof key[1] === 'number') available.add(key[1])
        resolve({summaries:summaries.result,available})
      }
    })
  } finally { db.close() }
}

export function readExamReplay(id:string,index:number): Promise<SavedReplay | undefined> {
  return readHistory(examReplays,store => store.get([id,index]))
}

export async function saveExamAttempt(attempt: ExamAttempt) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(exams, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      const store = tx.objectStore(exams)
      const prior = store.get(attempt.id)
      prior.onsuccess = () => {
        // A delayed initial save or a retry from another tab must preserve submitted ratings.
        if (readBackupAnswers(prior.result?.answers)) return
        const evidence = prior.result?.evidence ?? attempt.evidence
        const practiceId = prior.result?.practiceId ?? attempt.practiceId
        store.put({...attempt,...(evidence && {evidence}),...(practiceId && {practiceId})})
      }
    })
  } finally { db.close() }
}

// Read and write in the caller's transaction so a concurrent submission
// cannot slip between checking the previous attempt and restoring it.
function mergeExamRow(store:IDBObjectStore,attempt:ExamAttempt) {
  const prior = store.get(attempt.id)
  prior.onsuccess = () => {
    // Older servers omit evidence and exercise links. Keep local additions
    // only when they are readable, or the repaired row would still be hidden.
    const local = prior.result
    const answers = attempt.answers ?? local?.answers
    const evidence = attempt.evidence ?? (validEvidence(local?.evidence) ? local.evidence : undefined)
    const practiceId = attempt.practiceId ?? (validExamId(local?.practiceId) ? local.practiceId : undefined)
    try {
      store.put({...attempt,...(answers && {answers}),...(evidence && {evidence}),...(practiceId && {practiceId})})
    } catch { store.transaction.abort() }
  }
}

// The server keeps the first submitted self-assessment for each attempt.
export async function mergeExamHistory(attempts: ExamAttempt[]) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(exams,'readwrite'), store = tx.objectStore(exams)
      for (const attempt of attempts) mergeExamRow(store,attempt)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function readDriveProgress() {
  const db = await openProgress()
  try {
    const snapshot = await new Promise<{ reports: unknown[], passed: Set<string>, replayIds: Set<IDBValidKey> }>((resolve, reject) => {
      const tx = db.transaction([reports, store, replays])
      const rows: IDBRequest<DriveReport[]> = tx.objectStore(reports).getAll()
      const keys = tx.objectStore(store).getAllKeys()
      const recordings = tx.objectStore(replays).getAllKeys()
      tx.oncomplete = () => resolve({
        replayIds: new Set(recordings.result),
        reports: rows.result,
        passed: new Set(keys.result.filter((key): key is string => typeof key === 'string')),
      })
      tx.onabort = () => reject(tx.error)
    })
    // Older imports could store incomplete reports. Keep the originals in the
    // export, but only use readable assessments for trends and achievements.
    const readable = snapshot.reports.filter(validDriveReport)
    return {
      ...snapshot,
      partial: readable.length !== snapshot.reports.length,
      reports: readable.map(report => ({ ...report, assessment: withAllAreas(report.assessment) })),
    }
  } finally { db.close() }
}

/** Exercises with at least one saved clean finish, for the done marks on extra practice. */
export async function readFinishedExercises() {
  const rows = await readHistory<unknown[]>(reports, store => store.getAll())
  return new Set(rows.filter(validDriveReport).filter(cleanFinish).map(report => report.scenarioId))
}

export async function savedDriveIds() {
  const db = await openProgress()
  try {
    return await new Promise<Set<string>>((resolve,reject) => {
      const tx = db.transaction([reports,replays])
      const reportKeys = tx.objectStore(reports).getAllKeys(), replayKeys = tx.objectStore(replays).getAllKeys()
      tx.oncomplete = () => {
        const paired = new Set(replayKeys.result)
        resolve(new Set(reportKeys.result.filter((id): id is string => typeof id === 'string' && paired.has(id))))
      }
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function readSavedDrive(id: string) {
  const db = await openProgress()
  try {
    const pair = await new Promise<{report:unknown,replay:unknown}>((resolve,reject) => {
      const tx = db.transaction([reports,replays])
      const report = tx.objectStore(reports).get(id), replay = tx.objectStore(replays).get(id)
      tx.oncomplete = () => resolve({report:report.result,replay:replay.result})
      tx.onabort = () => reject(tx.error)
    })
    if (!validSharedDrive(pair)) return
    return {report:{...pair.report,assessment:withAllAreas(pair.report.assessment)},replay:pair.replay}
  } finally { db.close() }
}

export function readReplay(id: string): Promise<SavedReplay | undefined> {
  return readHistory(replays, store => store.get(id))
}

/** Replays are the bulk of saved data. Only the newest ones are kept; every report and its grades stay. */
export const keptReplays = 400
function pruneReplays(tx: IDBTransaction) {
  const rows: IDBRequest<DriveReport[]> = tx.objectStore(reports).getAll()
  const keys = tx.objectStore(replays).getAllKeys()
  keys.onsuccess = () => {
    const withReplay = new Set(keys.result)
    const oldest = rows.result.filter(report => withReplay.has(report.id)).sort((a, b) => b.endedAt - a.endedAt).slice(keptReplays)
    for (const report of oldest) tx.objectStore(replays).delete(report.id)
  }
}

export async function saveDrive(report: DriveReport, replay: SavedReplay, passKey?: string) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([reports, replays, store], 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      try {
        tx.objectStore(reports).put(report)
        const saved = tx.objectStore(replays)
        saved.put(replay, report.id)
        if (passKey) tx.objectStore(store).put(true, passKey)
        const count = saved.count()
        count.onsuccess = () => { if (count.result > keptReplays) pruneReplays(tx) }
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally { db.close() }
}
