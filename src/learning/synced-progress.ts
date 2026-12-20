import { openProgress } from './progress'
import { mergeTheoryCards, passedTasks, readTheorySnapshot, theoryStores } from './theory-storage'
import type { TheoryCard } from './theory-review'
import { lessonCompletionKeys } from './lessons'
import { clipCompletionKeys } from './hazard-catalog'

// The question ids come with the question bank, which loads on first sync rather than at startup.
const theorySync = () => import('./theory-sync')

export async function readSyncPayload() {
  const { theoryIds } = await theorySync()
  const db = await openProgress()
  try {
    return await new Promise<{keys:string[],clips:string[],theory:TheoryCard[]}>((resolve,reject) => {
      const tx = db.transaction(theoryStores)
      readTheorySnapshot(tx,theoryIds,(marks,cards) => resolve({
        keys:marks.filter(key => lessonCompletionKeys.has(key)),
        clips:marks.filter(key => clipCompletionKeys.has(key)),
        theory:[...cards.values()],
      }))
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function applySyncedProgress(marks: string[], cards: TheoryCard[]) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(theoryStores,'readwrite')
      const passed = tx.objectStore(passedTasks)
      for (const key of marks) passed.put(true,key)
      mergeTheoryCards(tx,cards)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}
