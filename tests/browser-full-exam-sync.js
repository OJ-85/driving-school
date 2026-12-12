// Run against the sync-enabled preview after full-exam-fixture.mjs --preview --replays.
async root => {
  const browser = root.context().browser()
  const origin = await browser.newContext(), destination = await browser.newContext()
  try {
    const first = await origin.newPage(), second = await destination.newPage()
    await Promise.all([first.goto(root.url()),second.goto(root.url())])
    await first.waitForFunction(() => !document.documentElement.hasAttribute('data-startup') &&
      !document.getElementById('guided-mode').hasAttribute('aria-busy'))
    const fixture = await first.evaluate(async () => {
      const {attempt,stages} = await (await fetch('output/playwright/full-exam-replays.json')).json()
      if (stages.length !== 6) throw Error('Expected the full driving test')
      const db = await new Promise((ok,fail) => {
        const open = indexedDB.open('ajovuoro')
        open.onsuccess = () => ok(open.result)
        open.onerror = () => fail(open.error)
      })
      const tx = db.transaction(['exam-attempts','exam-replays'],'readwrite')
      tx.objectStore('exam-attempts').put(attempt)
      const replays = tx.objectStore('exam-replays')
      replays.put(stages.map(stage => stage.summary),attempt.id)
      stages.forEach((stage,index) => replays.put(stage.replay,[attempt.id,index]))
      await new Promise((ok,fail) => { tx.oncomplete = ok; tx.onabort = () => fail(tx.error) })
      db.close()
      return {id:attempt.id,ticks:attempt.ticks}
    })
    async function settings(page) {
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption('en')
      await page.locator('#lesson-sync summary').click()
    }
    const done = 'Driving tests with synced recordings: 1'
    const failed = 'Driving test history sync was interrupted'
    async function sync(page,text) {
      await page.locator('#sync-merge').click()
      await page.locator('#sync-status').filter({hasText:text}).waitFor()
    }
    await settings(first)
    await first.locator('#sync-create').click()
    await first.locator('#sync-status').filter({hasText:'Account created'}).waitFor()
    const code = await first.locator('#sync-code').inputValue()
    const endpoint = '**/api/lesson-sync/exam-replay'
    const uploads = []
    let interrupt = true
    await first.route(endpoint,route => {
      const {index} = route.request().postDataJSON()
      uploads.push(index)
      if (interrupt && index === 2) { interrupt = false; return route.abort() }
      return route.continue()
    })
    await sync(first,failed)
    await sync(first,done)
    if (uploads.join() !== '0,1,2,2,3,4,5') throw Error('Unexpected upload order ' + uploads)
    await settings(second)
    await second.locator('#sync-code').fill(code)
    await second.route(endpoint,route => route.request().postDataJSON().index === 3 ? route.abort() : route.continue())
    await sync(second,failed)
    const savedStages = () => second.evaluate(async id => {
      const db = await new Promise(ok => { const r = indexedDB.open('ajovuoro'); r.onsuccess = () => ok(r.result) })
      const store = db.transaction('exam-replays').objectStore('exam-replays')
      const read = key => new Promise(ok => { const r = store.get(key); r.onsuccess = () => ok(r.result) })
      const [summaries,...replays] = await Promise.all([read(id),...Array.from({length:6},(_,i) => read([id,i]))])
      db.close()
      if (!summaries && replays.some(Boolean)) throw Error('Partial replay was committed')
      return summaries?.map((summary,i) => ({summary,replay:replays[i]}))
    },fixture.id)
    if (await savedStages()) throw Error('Interrupted download exposed a partial exam')
    await second.unroute(endpoint)
    await sync(second,done)
    await second.reload()
    const expected = await first.evaluate(async () => (await (await fetch('output/playwright/full-exam-replays.json')).json()).stages)
    if (JSON.stringify(await savedStages()) !== JSON.stringify(expected)) throw Error('Stage summaries or control inputs changed')
    await second.locator('#open-history').click()
    const form = second.locator('#history-reflection')
    for (const select of await form.locator('select').all()) await select.selectOption('5')
    await form.locator('button').click()
    await second.locator('#saved-exam-run-5').waitFor()
    await second.locator('#saved-exam-run-4').click()
    await second.locator('#timeline').waitFor()
    const ticks = expected[4].replay.runs.reduce((sum,run) => sum + run.ticks,0)
    if (Number(await second.locator('#timeline').getAttribute('max')) !== ticks) throw Error('Parking replay duration changed')
    return {stages:6,totalTicks:fixture.ticks,parkingTicks:ticks,uploads,atomicDownload:true}
  } finally { await Promise.all([origin.close(),destination.close()]) }
}
