// Run only in this test's disposable browser context.
async root => {
  const context = await root.context().browser().newContext()
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact:true })
    const check = (v, message) => { if (!v) throw new Error(message) }
    const erase = button('Poista omat tiedot…')
    const getFile = async () => {
      const waiting = page.waitForEvent('download')
      await button('Lataa omat tiedot').click()
      const file = await waiting
      check(/^ajovuoro-omat-tiedot-.*\.json$/.test(file.suggestedFilename()), 'Wrong filename')
      const stream = await file.createReadStream()
      stream.setEncoding('utf8')
      let json = ''
      for await (const chunk of stream) json += chunk
      return JSON.parse(json)
    }
    await button('Opetuspolku').click()
    await button('Aloita tehtävä').click()
    await button('Päätä tarkastus').click()
    await button('Katso uusinta').waitFor()
    await page.evaluate(async () => {
      localStorage.setItem('other-game.theme', 'violet')
      localStorage.setItem('ajovuoro.media', JSON.stringify({version:1, volume:21}))
      localStorage.setItem('ajovuoro.instructor-level', 'serious')
      localStorage.setItem('ajovuoro.lesson-series', 'risk')
      localStorage.setItem('ajovuoro.briefing-language', 'sv')
      localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1,keys:{throttle:'KeyW'}}))
      const db = await new Promise((resolve,reject) => {
        const open = indexedDB.open('ajovuoro')
        open.onsuccess = () => resolve(open.result)
        open.onerror = () => reject(open.error)
      })
      const tx = db.transaction(['passed-tasks','exam-attempts','theory-reviews'],'readwrite')
      tx.objectStore('passed-tasks').put(true, 'ohitettu/1')
      tx.objectStore('exam-attempts').put({id:'local-exam', endedAt:1, reason:'Keskeytys'})
      tx.objectStore('theory-reviews').put({id:'test-review',step:0,dueDay:20500})
      await new Promise((resolve,reject) => { tx.oncomplete = resolve; tx.onabort = () => reject(tx.error) })
      db.close()
    })
    await button('Asetukset').click()
    await page.getByText('Omat tiedot', {exact:true}).click()
    const first = await getFile()
    const data = first.progress
    const report = data['drive-reports'][0]
    const replay = data['drive-replays'][0]
    check(first.version === 1 && first.format === 'ajovuoro' && Number.isFinite(Date.parse(first.exportedAt)), 'Unknown export')
    check(report.key === replay.key && report.key === report.value.id && replay.value.scenarioId === 'course-inspection' && replay.value.runs.length > 0, 'Lost report or replay')
    check(data['passed-tasks'].some(row => row.key === 'ohitettu/1' && row.value === true), 'Lost completion key')
    check(data['exam-attempts'][0].value.reason === 'Keskeytys' && data['theory-reviews'][0].value.dueDay === 20500, 'Missing exam or review')
    check(Object.keys(first.preferences).length === 5 && first.preferences['ajovuoro.media'].volume === 21 && first.preferences['ajovuoro.instructor-level'] === 'serious' && !('other-game.theme' in first.preferences), 'Incorrect settings scope')
    check(first.preferences['ajovuoro.briefing-language'] === 'sv', 'Briefing language missing from export')

    page.once('dialog', d => d.dismiss())
    await erase.click()
    check(JSON.stringify((await getFile()).progress) === JSON.stringify(data), 'Cancelled deletion changed history')
    await page.evaluate(() => {
      const clear = IDBObjectStore.prototype.clear
      IDBObjectStore.prototype.clear = function() {
        if (this.name === 'exam-attempts') {
          IDBObjectStore.prototype.clear = clear
          throw new DOMException('Simulated storage error', 'UnknownError')
        }
        return clear.call(this)
      }
    })
    page.once('dialog', d => d.accept())
    await erase.click()
    await page.locator('#data-status').filter({hasText:'poisto epäonnistui'}).waitFor()
    const retry = await getFile()
    check(JSON.stringify(retry.progress) === JSON.stringify(data) && JSON.stringify(retry.preferences) === JSON.stringify(first.preferences), 'Deletion failure left partial data')

    const second = await context.newPage()
    await second.goto(root.url())
    await second.getByRole('button',{name:'Opetuspolku',exact:true}).click()
    // Browser preferences have separate storage permissions from IndexedDB.
    await page.evaluate(() => {
      const remove = Storage.prototype.removeItem
      Storage.prototype.removeItem = function(key) {
        if (key === 'ajovuoro.media') throw new DOMException('Simulated settings error', 'SecurityError')
        return remove.call(this, key)
      }
    })
    const otherReload = second.waitForEvent('domcontentloaded')
    page.once('dialog', d => d.accept())
    await erase.click()
    await otherReload
    await page.locator('#data-status').filter({hasText:'Asetusten poisto jäi kesken'}).waitFor()
    const partial = await getFile()
    check(Object.values(partial.progress).every(rows => rows.length === 0) && partial.preferences['ajovuoro.media'].volume === 21, 'Wrong partial-deletion notice')
    page.once('dialog', d => d.accept())
    await erase.click()
    await page.locator('#data-status').filter({hasText:'tiedot poistettiin'}).waitFor()
    const empty = await getFile()
    check(Object.keys(empty.progress).length === 5 && Object.values(empty.progress).every(rows => rows.length === 0), 'Some history survived deletion')
    check(Object.keys(empty.preferences).length === 0 && await page.evaluate(() => localStorage.getItem('other-game.theme')) === 'violet', 'Deletion affected wrong settings')
    await second.getByRole('button',{name:'Opetuspolku',exact:true}).click()
    check(await second.locator('#lesson').inputValue() === '1', 'Other tab kept stale lesson progress')
    await button('Sulje').click()
    await button('Edistyminen').click()
    await page.locator('#history-status').filter({hasText:'Ajohistoria on tyhjä'}).waitFor()
    return { fullExport:true, cancelled:true, rollback:true, partialDeletionRetried:true, erased:true, crossTab:true, unrelatedDataPreserved:true }
  } finally { await context.close() }
}
