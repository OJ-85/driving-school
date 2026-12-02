import type { DriveReport, SavedReplay } from './history'
import type { ExamAttempt } from './exam'

const store = 'passed-tasks'
const reports = 'drive-reports'
const replays = 'drive-replays'
const exams = 'exam-attempts'
function openProgress(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ajovuoro', 3)
    request.onupgradeneeded = event => {
      if (event.oldVersion < 1) request.result.createObjectStore(store)
      if (event.oldVersion < 2) {
        request.result.createObjectStore(reports, { keyPath: 'id' })
        request.result.createObjectStore(replays)
      }
      if (event.oldVersion < 3) request.result.createObjectStore(exams, { keyPath: 'id' })
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      request.onsuccess = () => request.result.close()
      reject(new Error('Edistymistietokanta on varattu.'))
    }
    request.onsuccess = () => resolve(request.result)
  })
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

export async function savePassedTask(key: string) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(store,'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      tx.objectStore(store).put(true,key)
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

export function readExamAttempts(): Promise<ExamAttempt[]> {
  return readHistory(exams, store => store.getAll())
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
        if (!prior.result?.answers) store.put(attempt)
      }
    })
  } finally { db.close() }
}

export function readReports(): Promise<DriveReport[]> {
  return readHistory(reports, store => store.getAll())
}

export function readReplay(id: string): Promise<SavedReplay | undefined> {
  return readHistory(replays, store => store.get(id))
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
        tx.objectStore(replays).put(replay, report.id)
        if (passKey) tx.objectStore(store).put(true, passKey)
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally { db.close() }
}
