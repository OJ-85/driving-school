// Use a disposable profile seeded with the previous release's lesson store.
async page => {
  const context = await page.context().browser().newContext()
  const learner = await context.newPage()
  learner.setDefaultTimeout(20000)
  try {
    const base = page.url()
    const oldPage = await page.evaluate(() => new URL('/old-profile', location.href).href)
    await learner.route(oldPage, route => route.fulfill({ contentType: 'text/html', body: '<title>Legacy profile</title>' }))
    await learner.goto(oldPage)
    await learner.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('ajovuoro', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('passed-tasks')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const tx = open.result.transaction('passed-tasks', 'readwrite')
        tx.objectStore('passed-tasks').put(true, '5/koivula-empty')
        tx.oncomplete = () => { open.result.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }))
    await learner.goto(base)
    const button = name => learner.getByRole('button', { name, exact: true })
    const check = (v, message) => { if (!v) throw new Error(message) }
    const count = async n => learner.locator('#history-status').filter({ hasText: 'Suorituksia tässä selaimessa · ' + n }).waitFor()
    await button('Edistyminen').click()
    await learner.locator('#history-status').filter({ hasText: 'Ajohistoria on tyhjä' }).waitFor()
    await button('Sulje').click()
    await button('Opetuspolku').click()
    await learner.getByLabel('Valitse oppitunti').selectOption('5')
    await learner.getByRole('heading', { name: 'Tunnin tehtävät · 1/2 suoritettu' }).waitFor()
    await learner.getByLabel('Valitse oppitunti').selectOption('1')

    await button('Aloita tehtävä').click()
    await button('Päätä tarkastus').click()
    await button('Yritä uudelleen').click()
    await button('Sulje ovi').click()
    await button('Korkea').click()
    await button('Kiinnitä vyö').click()
    for (const [key, name] of [['1', 'Vasen sivupeili'], ['2', 'Taustapeili'], ['3', 'Oikea sivupeili']]) {
      await learner.keyboard.down(key)
      await learner.locator('#gaze').filter({ hasText: name }).waitFor()
      await learner.keyboard.up(key)
    }

    // Fail the replay-store write after the report was queued in the same transaction.
    await learner.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === 'drive-replays') {
          IDBObjectStore.prototype.put = put
          throw new DOMException('Simulated quota error', 'QuotaExceededError')
        }
        return put.apply(this, args)
      }
    })
    await button('Päätä tarkastus').click()
    await learner.locator('#history-save-status').waitFor()
    const beforeRetry = await learner.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('ajovuoro', 2)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction(['passed-tasks', 'drive-reports', 'drive-replays'])
        const pass = tx.objectStore('passed-tasks').get('1/course-inspection')
        const reports = tx.objectStore('drive-reports').count(), replays = tx.objectStore('drive-replays').count()
        tx.oncomplete = () => { db.close(); resolve([!!pass.result, reports.result, replays.result]) }
        tx.onabort = () => reject(tx.error)
      }
    }))
    check(JSON.stringify(beforeRetry) === '[false,1,1]', 'Partial history or pass committed after failure')
    await button('Edistyminen').click()
    await count(2)
    await button('Sulje').click()
    await learner.reload()
    await button('Edistyminen').click()
    await count(2)
    const own = learner.getByRole('row', { name: /Oman toiminnan hallinta/ })
    check(JSON.stringify(await own.locator('button').allTextContents()) === '["3","5"]', 'Wrong chronological grades')
    check((await own.locator('td').last().innerText()) === '4', 'Incorrect trend average')
    await own.locator('button').first().click()
    await learner.getByRole('button', { name: /Lähtötarkastus jäi kesken/ }).click()
    await button('Palaa edistymiseen').waitFor()
    check(Number(await learner.locator('#timeline').inputValue()) === Number(await learner.locator('#timeline').getAttribute('max')), 'Wrong archived replay tick')
    await button('Palaa edistymiseen').click()
    await count(2)
    await learner.locator('#saved-events').filter({hasText: 'Lähtötarkastus jäi kesken'}).waitFor()
    await learner.locator('#history-practice').click()
    check(await learner.getByLabel('Valitse harjoitus').inputValue() === 'course-inspection', 'Wrong recommended exercise')
    await button('Opetuspolku').click()
    check(await learner.getByLabel('Valitse oppitunti').inputValue() === '2', 'Passed lesson was not saved')
    return { migrated: true, atomicRetry: true, attempts: 2, grades: [3, 5], archivedEvent: true }
  } finally { await context.close() }
}
