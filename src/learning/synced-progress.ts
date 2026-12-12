import { openProgress, passedTasks, theoryChanges, theoryReviews } from './progress'
import { theoryPassKey, type TheoryReview } from './theory-review'
import type { TheoryCard } from './theory-sync'
import { lessonCompletionKeys } from './lessons'
import { clipCompletionKeys } from './hazard-catalog'

const stores = [passedTasks,theoryReviews,theoryChanges]

// The question ids come with the question bank, which loads on first sync rather than at startup.
const theorySync = () => import('./theory-sync')

// Read all parts in one transaction. Run the callback while the transaction
// is active so an answer saved during a network request joins the merge.
function readSnapshot(tx: IDBTransaction, theoryIds: ReadonlySet<string>, use: (marks: string[], cards: Map<string,TheoryCard>) => void) {
  const keys = tx.objectStore(passedTasks).getAllKeys()
  const queue: IDBRequest<TheoryReview[]> = tx.objectStore(theoryReviews).getAll()
  const changes = tx.objectStore(theoryChanges)
  const ids = changes.getAllKeys(), stamps = changes.getAll()
  stamps.onsuccess = () => {
    const marks = keys.result.filter((key): key is string => typeof key === 'string')
    const passed = new Set(marks)
    const reviews = new Map(queue.result.map(row => [row.id,row]))
    const updated = new Map(ids.result.map((key,i) => [key,stamps.result[i] as number]))
    const cards = new Map<string,TheoryCard>()
    for (const id of theoryIds) {
      const review = reviews.get(id), correct = passed.has(theoryPassKey(id))
      if (correct || review || updated.has(id)) cards.set(id,{
        id, passed:correct, updated:updated.get(id) ?? 0, step:review?.step ?? null, dueDay:review?.dueDay ?? 0,
      })
    }
    use(marks,cards)
  }
}

export async function readSyncPayload() {
  const { theoryIds } = await theorySync()
  const db = await openProgress()
  try {
    return await new Promise<{keys:string[],clips:string[],theory:TheoryCard[]}>((resolve,reject) => {
      const tx = db.transaction(stores)
      readSnapshot(tx,theoryIds,(marks,cards) => resolve({
        keys:marks.filter(key => lessonCompletionKeys.has(key)),
        clips:marks.filter(key => clipCompletionKeys.has(key)),
        theory:[...cards.values()],
      }))
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}

export async function applySyncedProgress(marks: string[], cards: TheoryCard[]) {
  const { theoryIds, mergeTheoryCard } = await theorySync()
  const db = await openProgress()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(stores,'readwrite')
      const passed = tx.objectStore(passedTasks)
      for (const key of marks) passed.put(true,key)
      readSnapshot(tx,theoryIds,(_,local) => {
        for (const incoming of cards) {
          const prior = local.get(incoming.id), card = mergeTheoryCard(prior,incoming)
          if (card.passed && !prior?.passed) passed.put(true,theoryPassKey(card.id))
          if (card.updated === prior?.updated && card.step === prior.step && card.dueDay === prior.dueDay) continue
          tx.objectStore(theoryChanges).put(card.updated,card.id)
          const queue = tx.objectStore(theoryReviews)
          if (card.step === null) queue.delete(card.id)
          else queue.put({id:card.id,step:card.step,dueDay:card.dueDay})
        }
      })
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}
