import { mergeTheoryCard, theoryPassKey, type TheoryCard, type TheoryReview } from './theory-review'

export const passedTasks = 'passed-tasks'
export const theoryReviews = 'theory-reviews'
export const theoryChanges = 'theory-review-changes'
export const theoryStores = [passedTasks,theoryReviews,theoryChanges]

// Read all parts in one transaction. Run the callback while the transaction
// is active so an answer saved while reading a file or syncing joins the merge.
export function readTheorySnapshot(tx: IDBTransaction, theoryIds: ReadonlySet<string>, use: (marks: string[], cards: Map<string,TheoryCard>) => void) {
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

export function mergeTheoryCards(tx: IDBTransaction, cards: TheoryCard[]) {
  if (!cards.length) return
  const passed = tx.objectStore(passedTasks)
  readTheorySnapshot(tx,new Set(cards.map(card=>card.id)),(_,local) => {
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
}
