// Run only in this test's disposable browser context.
async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {settings:'Asetukset', data:'Omat tiedot', download:'Lataa omat tiedot', erase:'Poista omat tiedot…', confirm:'Poisto on pysyvä.', ready:'valmis ladattavaksi', failed:'poisto epäonnistui', partial:'Asetusten poisto jäi kesken', erased:'tiedot poistettiin'},
    sv: {settings:'Inställningar', data:'Mina uppgifter', download:'Ladda ner mina uppgifter', erase:'Radera mina uppgifter…', confirm:'Raderingen är permanent.', ready:'klar att laddas ner', failed:'inte att radera dina framsteg', partial:'Vissa inställningar finns kvar', erased:'uppgifter har raderats'},
    en: {settings:'Settings', data:'My data', download:'Download my data', erase:'Delete my data…', confirm:'Deletion is permanent.', ready:'ready to download', failed:'could not be deleted', partial:'Some settings remain', erased:'data was deleted'},
  }
  const copy = labels[language]
  const context = await root.context().browser().newContext()
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact:true })
    const check = (v, message) => { if (!v) throw new Error(message) }
    const erase = button(copy.erase)
    const getFile = async () => {
      const waiting = page.waitForEvent('download')
      await page.locator('#export-data').click()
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
      localStorage.setItem('ajovuoro.briefing-language', 'fi')
      localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1,keys:{throttle:'KeyW'}}))
      const db = await new Promise((resolve,reject) => {
        const open = indexedDB.open('ajovuoro')
        open.onsuccess = () => resolve(open.result)
        open.onerror = () => reject(open.error)
      })
      const tx = db.transaction(['passed-tasks','exam-attempts','exam-replays','theory-reviews','theory-review-changes'],'readwrite')
      tx.objectStore('exam-replays').put({scenarioId:'course-inspection-exam',runs:[]},['local-exam',0])
      tx.objectStore('passed-tasks').put(true, 'ohitettu/1')
      tx.objectStore('exam-attempts').put({id:'local-exam', endedAt:1, reason:'Keskeytys'})
      tx.objectStore('theory-reviews').put({id:'test-review',step:0,dueDay:20500})
      tx.objectStore('theory-review-changes').put(1700000000000,'test-review')
      await new Promise((resolve,reject) => { tx.oncomplete = resolve; tx.onabort = () => reject(tx.error) })
      db.close()
    })
    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    check(await page.locator('#lesson-language').inputValue() === language, 'Language pickers differ')
    await page.getByRole('dialog', {name:copy.settings, exact:true}).waitFor()
    await page.getByText(copy.data, {exact:true}).click()
    await button(copy.download).waitFor()
    await page.evaluate(() => {
      const read = Storage.prototype.getItem
      Storage.prototype.getItem = function(key) {
        if (key === 'ajovuoro.media') {
          Storage.prototype.getItem = read
          throw new DOMException('Simulated read error', 'SecurityError')
        }
        return read.call(this, key)
      }
    })
    await button(copy.download).click()
    const exportError = {fi:'Kaikkia tietoja ei voitu lukea', sv:'Alla uppgifter kunde inte läsas', en:'Some data could not be read'}
    await page.locator('#data-status').filter({hasText:exportError[language]}).waitFor()
    const first = await getFile()
    await page.locator('#data-status').filter({hasText:copy.ready}).waitFor()
    const data = first.progress
    const report = data['drive-reports'][0]
    const replay = data['drive-replays'][0]
    check(first.version === 1 && first.format === 'ajovuoro' && Number.isFinite(Date.parse(first.exportedAt)), 'Unknown export')
    check(report.key === replay.key && report.key === report.value.id && replay.value.scenarioId === 'course-inspection' && replay.value.runs.length > 0, 'Lost report or replay')
    check(data['passed-tasks'].some(row => row.key === 'ohitettu/1' && row.value === true), 'Lost completion key')
    check(data['exam-attempts'][0].value.reason === 'Keskeytys' && data['theory-reviews'][0].value.dueDay === 20500, 'Missing exam or review')
    check(Object.keys(first.preferences).length === 5 && first.preferences['ajovuoro.media'].volume === 21 && first.preferences['ajovuoro.instructor-level'] === 'serious' && !('other-game.theme' in first.preferences), 'Incorrect settings scope')
    check(JSON.stringify(data['exam-replays'][0].key) === JSON.stringify(['local-exam',0]) && data['exam-replays'][0].value.scenarioId === 'course-inspection-exam', 'Missing exam stage recording')
    check(data['theory-review-changes'][0].value === 1700000000000, 'Missing review change timestamp')
    check(first.preferences['ajovuoro.briefing-language'] === language, 'Briefing language missing from export')

    const cancelled = page.waitForEvent('dialog')
    const clicking = erase.click()
    const dialog = await cancelled
    const prompt = dialog.message()
    await dialog.dismiss()
    await clicking
    check(prompt.includes(copy.confirm), 'Deletion warning missing or in the wrong language')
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
    await page.locator('#data-status').filter({hasText:copy.failed}).waitFor()
    const retry = await getFile()
    check(JSON.stringify(retry.progress) === JSON.stringify(data) && JSON.stringify(retry.preferences) === JSON.stringify(first.preferences), 'Deletion failure left partial data')

    const second = await context.newPage()
    await second.goto(root.url())
    await second.locator('#guided-mode').click()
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
    await page.locator('#data-status').filter({hasText:copy.partial}).waitFor()
    const partial = await getFile()
    check(Object.values(partial.progress).every(rows => rows.length === 0) && partial.preferences['ajovuoro.media'].volume === 21, 'Wrong partial-deletion notice')
    page.once('dialog', d => d.accept())
    await erase.click()
    const receipt = page.locator('#data-status').filter({hasText:copy.erased})
    await receipt.waitFor()
    check(await receipt.getAttribute('lang') === language, 'Receipt language was lost')
    check(await page.locator('#settings-language').inputValue() === 'fi', 'Cleared language preference survived the reload')
    const empty = await getFile()
    check(Object.keys(empty.progress).length === Object.keys(data).length && Object.values(empty.progress).every(rows => rows.length === 0), 'Some history survived deletion')
    check(Object.keys(empty.preferences).length === 0 && await page.evaluate(() => localStorage.getItem('other-game.theme')) === 'violet', 'Deletion affected wrong settings')
    await second.getByRole('button',{name:'Opetuspolku',exact:true}).click()
    check(await second.locator('#lesson').inputValue() === '1', 'Other tab kept stale lesson progress')
    await button('Sulje').click()
    await button('Edistyminen').click()
    await page.locator('#history-status').filter({hasText:'Ajohistoria on tyhjä'}).waitFor()
    return { fullExport:true, cancelled:true, rollback:true, partialDeletionRetried:true, erased:true, crossTab:true, unrelatedDataPreserved:true }
  } finally { await context.close() }
}
