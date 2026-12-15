// Complete the reflection for an actual full driving test on a second device.
async root => {
  const browser = root.context().browser()
  const a = await browser.newContext(), b = await browser.newContext()
  try {
    await a.addInitScript(() => {
      const draw = crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues = values => values instanceof Uint32Array && values.length === 1 ? values.fill(60) : draw(values)
    })
    const first = await a.newPage(), second = await b.newPage()
    const field = (page,id) => page.locator('#'+id)
    const has = (page,id,text) => field(page,id).filter({hasText:text}).waitFor()
    const settings = async page => {
      await field(page,'open-settings').click()
      await field(page,'settings-language').selectOption('en')
      const panel = field(page,'lesson-sync')
      if (!await panel.evaluate(node => node.open)) await panel.locator('summary').click()
    }
    const close = page => page.locator('#settings form[method="dialog"] button').click()
    const sync = async (page, message = 'Driving tests in history: 1') => {
      await field(page,'sync-merge').click()
      await has(page,'sync-status',message)
    }
    await Promise.all([first.goto(root.url()),second.goto(root.url())])
    await field(first,'exam-mode').click()
    await field(first,'exam-format').selectOption('full')
    await field(first,'primary').click()
    for (const action of ['inspect-component','approve-component','finish']) {
      await first.locator('[data-cabin="'+action+'"]').click()
    }
    await field(first,'self-assessment').waitFor()
    await settings(first)
    await field(first,'sync-create').click()
    await has(first,'sync-status','Account created')
    const code = await field(first,'sync-code').inputValue()
    await sync(first)

    await settings(second)
    await field(second,'sync-code').fill(code)
    const endpoint = '**/api/lesson-sync/exam-history-evidence'
    await second.route(endpoint,route => route.abort())
    await sync(second,'Driving test history sync was interrupted')
    await second.unroute(endpoint)
    const recordings = '**/api/lesson-sync/exam-replay'
    await second.route(recordings,route => route.abort())
    await sync(second,'Driving test history sync was interrupted')
    await second.unroute(recordings)
    await sync(second,'Driving tests with synced recordings: 1')
    await close(second)
    await field(second,'open-history').click()
    await has(second,'history-exam','Full driving test · Self-assessment pending')
    if (await field(second,'history-exam-stages').isVisible()) throw Error('Replay revealed before reflection')
    if (await field(second,'history-exam-detail').isVisible()) throw Error('Grades revealed before reflection')
    const form = field(second,'history-reflection')
    for (const [i,value] of ['2','unsure','4','5'].entries()) await form.locator('select').nth(i).selectOption(value)
    await form.locator('button').click()
    await has(second,'history-exam-summary','You approved a faulty component for use.')
    await has(second,'history-exam-evidence','What to practise')
    async function replayEvent(page) {
      const event = page.locator('#history-exam-runs ul button').first()
      await event.click()
      const timeline = field(page,'timeline')
      await timeline.waitFor()
      const tick = Number(await timeline.inputValue())
      if (!(tick > 0)) throw Error('Expected the recorded inspection event')
      await field(page,'primary').click()
      await event.waitFor()
      return tick
    }
    const eventTick = await replayEvent(second)
    const advice = await field(second,'history-exam-evidence').innerText()
    await has(second,'history-exam-next-practice','Vehicle condition check')
    await second.locator('#history form[method="dialog"] button').first().click()
    await settings(second)
    await sync(second)
    await sync(first)
    await close(first)
    await has(first,'title','Driving test failed')
    if (await field(first,'exam-evidence').innerText() !== advice) throw Error('Device feedback differs')
    await field(first,'open-history').click()
    await has(first,'history-exam-summary','Route:')
    await has(first,'history-practice-packs','Incomplete pre-drive inspection')
    await has(first,'exam-readiness','0/3')
    if (await replayEvent(first) !== eventTick) throw Error('Transferred replay opened at a different tick')
    const ratings = await first.locator('#history-exam-grades tr td:nth-child(2)').allTextContents()
    if (ratings.join('|') !== '2|Unable to assess|4|5') throw Error('Incorrect synced ratings '+ratings)
    if (await first.locator('#history-exam option').count() !== 1) throw Error('Duplicated driving test')
    await close(second)
    await second.reload()
    await field(second,'open-history').click()
    await has(second,'history-exam-summary','You approved a faulty component for use.')
    if (await field(second,'history-exam-evidence').innerText() !== advice) throw Error('Reload lost synced feedback')
    if (await replayEvent(second) !== eventTick) throw Error('Reload lost the transferred replay')
    await has(second,'history-exam-next-practice','Vehicle condition check')
    // An older short-test profile can span several upload and download pages.
    await first.evaluate(() => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('exam-attempts','readwrite')
        const store = tx.objectStore('exam-attempts'), read = store.getAll()
        read.onsuccess = () => {
          const {kind,route,evidence,practiceId,...prior} = read.result[0]
          for (let i=0; i<42; i++) store.put({...prior,id:'historical-'+i,endedAt:prior.endedAt-i-1})
        }
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    for (const page of [first,second]) {
      await page.locator('#history form[method="dialog"] button').click()
      await settings(page)
      await field(page,'sync-code').fill(code)
      await sync(page,'Driving tests in history: 43')
      await close(page)
    }
    await field(second,'open-history').click()
    await has(second,'exam-history-status','43')
    await field(second,'history-exam').selectOption('historical-41')
    if (!(await field(second,'history-exam').locator('option:checked').innerText()).includes('Short driving test')) throw Error('Legacy test format lost')
    if (await field(second,'history-exam-evidence').isVisible()) throw Error('Legacy exam acquired observations')
    await second.setViewportSize({width:390,height:844})
    for (const [language,action,help] of [
      ['sv','Öppna synkroniseringsinställningarna','samma kontokod'],
      ['fi','Avaa synkronointiasetukset','samalla tilikoodilla'],
    ]) {
      await field(second,'history-exam-recover').click()
      await field(second,'settings-language').selectOption(language)
      await close(second)
      await has(second,'history-exam-replay-status',help)
      await has(second,'history-exam-recover',action)
      if (await field(second,'history-exam').inputValue() !== 'historical-41') throw Error('Recovery changed the selected exam')
      if (await field(second,'history').evaluate(el=>el.scrollWidth>el.clientWidth+1)) throw Error('Recovery overflows the dialog')
    }
    await field(second,'history-exam').selectOption({index:0})
    await field(second,'saved-exam-run-0').waitFor()
    if (await field(second,'history-exam-recover').isVisible()) throw Error('Intact exam offers recovery')
    return {fullTest:true,eventTick,interruptedSyncRetried:true,reflectionTransferred:true,evidenceTransferred:true,ratings,persisted:true,archived:43}
  } finally { await Promise.all([a.close(),b.close()]) }
}
