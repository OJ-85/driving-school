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
      // Include two synthetic driver changes in the backup and interrupted transfers.
      stages[2].replay.assisted=[[1,600],[901,1800]]
      stages[2].summary.assistedTicks=1500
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
      return {id:attempt.id,ticks:attempt.ticks,expected:stages}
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
    const savedStages = (page=second) => page.evaluate(async id => {
      const db = await new Promise(ok => { const r = indexedDB.open('ajovuoro'); r.onsuccess = () => ok(r.result) })
      const store = db.transaction('exam-replays').objectStore('exam-replays')
      const read = key => new Promise(ok => { const r = store.get(key); r.onsuccess = () => ok(r.result) })
      const [summaries,...replays] = await Promise.all([read(id),...Array.from({length:6},(_,i) => read([id,i]))])
      db.close()
      if (!summaries && replays.some(Boolean)) throw Error('Partial replay was committed')
      return summaries?.map((summary,i) => ({summary,replay:replays[i]}))
    },fixture.id)
    const removeStage = (page,index) => page.evaluate(([id,index]) => new Promise((resolve,reject) => {
      const request = indexedDB.open('ajovuoro')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('exam-replays','readwrite')
        tx.objectStore('exam-replays').delete([id,index])
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }),[fixture.id,index])
    const {expected}=fixture
    // Export the complete generated route and recover the missing rural drive
    // locally before the first sync. Check every stage against the original.
    await first.locator('#open-settings').click()
    await first.locator('#data-panel summary').click()
    const pending = first.waitForEvent('download')
    await first.locator('#export-data').click()
    const file = await (await pending).path()
    await removeStage(first,2)
    const choosing = first.waitForEvent('filechooser')
    await first.locator('#import-data').click()
    await (await choosing).setFiles(file)
    await first.locator('#data-status').filter({hasText:'Tiedot tuotiin'}).waitFor()
    await first.locator('#settings form[method="dialog"] button').click()
    if (JSON.stringify(await savedStages(first)) !== JSON.stringify(expected)) throw Error('Full exam backup changed stage data')
    await settings(first)
    await first.locator('#sync-create').click()
    await first.locator('#sync-status').filter({hasText:'Account created'}).waitFor()
    const code = await first.locator('#sync-code').inputValue()
    const endpoint = '**/api/lesson-sync/exam-replay'
    const uploads = []
    let interrupt = true
    await first.route(endpoint,route => {
      const {index,stage} = route.request().postDataJSON()
      if (!stage) return route.continue()
      uploads.push(index)
      if (interrupt && index === 2) { interrupt = false; return route.abort() }
      return route.continue()
    })
    await sync(first,failed)
    await removeStage(first,0)
    await sync(first,done)
    if (JSON.stringify(await savedStages(first)) !== JSON.stringify(expected)) throw Error('Resumed upload did not restore the inspection')
    if (uploads.join() !== '0,1,2,2,3,4,5') throw Error('Unexpected upload order ' + uploads)
    await settings(second)
    await second.locator('#sync-code').fill(code)
    await second.route(endpoint,route => route.request().postDataJSON().index === 3 ? route.abort() : route.continue())
    await sync(second,failed)
    if (await savedStages()) throw Error('Interrupted download exposed a partial exam')
    await second.unroute(endpoint)
    await sync(second,done)
    if (JSON.stringify(await savedStages()) !== JSON.stringify(expected)) throw Error('Stage summaries or control inputs changed')

    // Keep the summary and lose just the parking inputs. A failed repair
    // must leave all remaining stages usable until the next successful sync.
    await removeStage(second,4)
    const partial = await savedStages()
    if (partial[4].replay || !partial[4].summary) throw Error('Expected only the parking recording to be missing')
    await second.reload()
    await second.locator('#open-history').click()
    const form = second.locator('#history-reflection')
    await form.waitFor()
    const recover = second.locator('#history-exam-recover')
    const warning = second.locator('#history-exam-replay-status')
    if (await recover.isVisible()) throw Error('Recovery revealed before self-assessment')
    for (const select of await form.locator('select').all()) await select.selectOption('5')
    await form.locator('button').click()
    await warning.filter({hasText:'same account code'}).waitFor()
    await second.locator('#history-exam-summary .rural-time').filter({hasText:'the game drove for 25 s'}).waitFor()
    const focused = id => second.waitForFunction(id => document.activeElement?.id === id,id)
    const requests = []
    second.on('request',req => { if (req.url().includes('/api/lesson-sync/')) requests.push(req.url()) })
    await recover.focus()
    await second.keyboard.press('Enter')
    await focused('sync-code')
    await second.locator('#sync-code').fill(code)
    await second.keyboard.press('Escape')
    await focused('history-exam-replay-status')
    if (requests.length) throw Error('Opening recovery started a transfer')
    await recover.click()
    await focused('sync-merge')
    await second.route(endpoint,route => route.request().postDataJSON().index === 4 ? route.abort() : route.continue())
    await sync(second,failed)
    if (JSON.stringify(await savedStages()) !== JSON.stringify(partial)) throw Error('Interrupted repair changed local recordings')
    await second.unroute(endpoint)
    await sync(second,done)
    if (JSON.stringify(await savedStages()) !== JSON.stringify(expected)) throw Error('Missing parking stage was not restored')
    const redundant = []
    await second.route(endpoint,route => { redundant.push(route.request().postDataJSON().index); return route.abort() })
    await sync(second,done)
    if (redundant.length) throw Error('Repeated transfers for a complete replay')
    await second.locator('#settings form[method="dialog"] button').click()
    await focused('saved-exam-run-4')
    if (await warning.textContent() || await recover.isVisible() ||
        await second.locator('#history-exam').inputValue() !== fixture.id) throw Error('Lost selection or stale warning after repair')
    await second.locator('#saved-exam-run-5').waitFor()
    await second.keyboard.press('Enter')
    await second.locator('#timeline').waitFor()
    const ticks = expected[4].replay.runs.reduce((sum,run) => sum + run.ticks,0)
    if (Number(await second.locator('#timeline').getAttribute('max')) !== ticks) throw Error('Parking replay duration changed')
    await second.reload()
    await second.locator('#open-history').click()
    await second.locator('#saved-exam-run-4').waitFor()
    if (await warning.textContent()) throw Error('Repair did not survive reload')

    // Close settings while the last stage is in flight. The history view
    // must pick up the completed recording without a second manual sync.
    await removeStage(second,5)
    await second.locator('#saved-exam-run-5').click()
    await recover.click()
    await second.locator('#sync-code').fill(code)
    await second.unroute(endpoint)
    let resume
    const hold = new Promise(resolve => { resume = resolve })
    await second.route(endpoint,async route => {
      if (route.request().postDataJSON().index === 5) await hold
      await route.continue()
    })
    const last = second.waitForRequest(req => req.url().endsWith('/exam-replay') && req.postDataJSON().index === 5)
    await second.locator('#sync-merge').click()
    await last
    try {
      await second.keyboard.press('Escape')
      await focused('history-exam-replay-status')
    } finally { resume() }
    await focused('saved-exam-run-5')
    if (await warning.textContent() || await recover.isVisible()) throw Error('Stale warning after background repair')
    // Same scenario ID, different generated road. All six keys are still
    // present, so recovery needs to validate this exam before skipping it.
    await second.unroute(endpoint)
    const wrong = {...expected[2].replay,seed:(expected[2].replay.seed+1)>>>0}
    await second.evaluate(([id,replay])=>new Promise((resolve,reject)=>{
      const request = indexedDB.open('ajovuoro')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('exam-replays','readwrite')
        tx.objectStore('exam-replays').put(replay,[id,2])
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }),[fixture.id,wrong])
    await second.locator('#saved-exam-run-2').click()
    await warning.filter({hasText:'recording is damaged'}).waitFor()
    await focused('history-exam-replay-status')
    if (await second.locator('#saved-exam-run-2').count()) throw Error('Wrong generated route remained playable')
    await recover.click()
    await sync(second,done)
    if (JSON.stringify(await savedStages()) !== JSON.stringify(expected)) throw Error('The original generated route was not restored')
    await second.keyboard.press('Escape')
    await focused('saved-exam-run-2')
    if (await recover.isVisible()) throw Error('Stale warning after route repair')
    return {stages:6,totalTicks:fixture.ticks,parkingTicks:ticks,uploads,localRuralRestore:true,atomicDownload:true,repairedParking:true,repairedInspection:true,backgroundRepair:true,repairedRoute:true}
  } finally { await Promise.all([origin.close(),destination.close()]) }
}
