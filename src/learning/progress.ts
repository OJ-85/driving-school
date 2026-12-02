// Each passed task has its own key. Concurrent tabs and repeated passes cannot overwrite another task.
const store = 'passed-tasks'
function openProgress(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ajovuoro', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(store)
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

export async function savePass(key: string) {
  const db = await openProgress()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      tx.objectStore(store).put(true, key)
    })
  } finally { db.close() }
}
