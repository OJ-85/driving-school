async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi:{settings:'Asetukset', close:'Sulje', feedback:'Ilmoita palautteen virheestä', open:'Ilmoita virheestä', target:'Ajohetki tai arvioitava tapahtuma', details:'Ilmoituksen ajotiedot', groups:'Lähtötarkastus,Koivulan koereitti', scenario:'Skenaario', contact:'Osuma jalankulkijaan'},
    sv:{settings:'Inställningar', close:'Stäng', feedback:'Rapportera ett fel i responsen', open:'Rapportera ett fel', target:'Tidpunkt eller händelse', details:'Köruppgifter i rapporten', groups:'Kontroll före körprovet,Provkörningsrutten i Koivula', scenario:'Scenario', contact:'Kollision med fotgängaren'},
    en:{settings:'Settings', close:'Close', feedback:'Report a feedback issue', open:'Report an issue', target:'Driving moment or assessed event', details:'Driving data in this report', groups:'Driving test inspection,Koivula driving test route', scenario:'Scenario', contact:'Collision with the pedestrian'},
  }
  const copy = labels[language]
  const context = await root.context().browser().newContext({ viewport: { width: 390, height: 844 } })
  try {
    await context.addInitScript(()=>{
      const getRandomValues=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(0) : getRandomValues(array)
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    await page.evaluate(() => {
      const panel = document.getElementById('instructor-remark')
      window.examRemarks = []
      new MutationObserver(() => { if (panel.textContent) window.examRemarks.push(panel.textContent) })
        .observe(panel, { childList: true })
    })
    const finishInspection=async()=>{
      await button('Kierrä auto ja katso renkaat').click()
      await button('Kohde on kunnossa').click()
      await page.locator('[data-cabin="finish"]').click()
    }
    const title = text => page.getByRole('heading', { name: text, exact: true }).waitFor()
    await button('Opetuspolku').click()
    await button('Koeajo').click()
    await title('Lyhyt koeajo')
    await button('Aloita koeajo').click()
    await finishInspection()
    await title('Koivulan koereitti')
    await button('Aloita osuus').click()
    await page.keyboard.press('Escape')
    await title('Tauko')
    await button('Jatka ajoa').click()
    await page.keyboard.down('ArrowUp')
    try {
      await title('Arvioi oma ajosi')
    } finally { await page.keyboard.up('ArrowUp') }
    const form = page.getByRole('form', { name: 'Arvioi oma ajosi' })
    const reveal = button('Näytä koeajon tulos')
    const report = page.getByRole('table', { name: 'Osa-alueiden arviot' })
    const ratings = ['5','unsure','2','4']
    const areas = ['Ajoneuvon käsittely', 'Muiden huomioiminen', 'Liikennetilanteiden ennakointi ja hallinta', 'Oman toiminnan hallinta']
    await form.getByLabel(areas[0], { exact: true }).selectOption(ratings[0])
    await reveal.click()
    if (!await form.isVisible() || await report.isVisible() || await button('Uusi koeajo').isVisible()) throw new Error('Incomplete reflection revealed the result')
    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    await button(copy.close).click()
    const localizedForm = page.locator('#self-assessment')
    if (await localizedForm.locator('select').first().inputValue() !== '5') throw new Error('Settings discarded partial reflection')
    for (let i = 1; i < areas.length; i++) await localizedForm.locator('select').nth(i).selectOption(ratings[i])
    await localizedForm.locator('button').click()
    await title({fi:'Koeajo hylätty',sv:'Underkänt körprov',en:'Driving test failed'}[language])
    if (!await page.locator('#exam-report table').evaluate(el => el.getBoundingClientRect().right <= document.documentElement.clientWidth)) throw new Error('Comparison extends past the mobile viewport')
    await button(copy.feedback).click()
    const issue = page.getByRole('dialog', { name: copy.open })
    const target = issue.getByLabel(copy.target)
    const groups = await target.locator('optgroup').evaluateAll(groups => groups.map(group => group.label))
    if (groups.join() !== copy.groups) throw new Error('Exam report missing stage')
    await target.selectOption(await target.locator('optgroup').first().locator('option').last().getAttribute('value'))
    await issue.getByText(copy.details, { exact: true }).click()
    await issue.locator('#issue-context').filter({ hasText: copy.scenario + ': course-inspection-exam' }).waitFor()
    await target.selectOption(await target.locator('optgroup').last().locator('option').last().getAttribute('value'))
    await issue.locator('#issue-context').filter({ hasText: copy.contact }).waitFor()
    await issue.getByRole('button', { name: copy.close }).click()
    const collision = page.locator('#exam-runs ul button').filter({hasText:copy.contact})
    const contactTitle = await collision.locator('span').textContent()
    await collision.focus()
    await page.keyboard.press('Enter')
    const timeline = page.locator('#timeline')
    await timeline.waitFor()
    const impact = await timeline.getAttribute('max')
    if (await timeline.inputValue() !== impact || Number(impact) <= 0) throw Error('Wrong exam collision frame')
    async function checkIssueTarget() {
      await button(copy.feedback).click()
      const selected=await target.evaluate(node=>node.selectedOptions[0].textContent)
      if (!selected.endsWith(' · '+contactTitle)) throw Error('Expected '+contactTitle+' but got '+selected)
      await page.keyboard.press('Escape')
      if (await timeline.inputValue() !== impact) throw Error('Reporting moved the exam replay')
    }
    await checkIssueTarget()
    async function checkCrossing() {
      const guide=page.locator('#junction-guide')
      if(await guide.getAttribute('lang')!==language) throw Error('Wrong route guide language')
      if(await page.locator('#other-label').textContent()!=={fi:'Muut tienkäyttäjät',sv:'Övriga trafikanter',en:'Other road users'}[language])
        throw Error('Wrong road user legend')
      const hit=guide.locator('[data-moment^="contact-"]')
      if(!(await hit.textContent()).includes(copy.contact) || await hit.getAttribute('aria-current')!=='time')
        throw Error('Missing collision marker')
      const walker=guide.locator('[data-moment="walker-0"]')
      const selected=await hit.evaluate(node=>getComputedStyle(node).backgroundColor)
      await walker.click()
      if(await walker.evaluate(node=>getComputedStyle(node).backgroundColor)!==selected) throw Error('Hover obscures current moment')
      const first=await timeline.inputValue()
      if(!(Number(first)>0 && Number(first)<Number(impact))) throw Error('Wrong pedestrian start time')
      await page.waitForFunction(()=>document.querySelector('#exam-person').getAttribute('d') &&
        document.querySelector('#trace-traffic-future').getAttribute('d'))
      const framed=await page.evaluate(()=>{
        const bounds=selector=>document.querySelector(selector).getBoundingClientRect()
        const person=bounds('#exam-person'),road=bounds('canvas')
        return person.top>bounds('#junction-caption').bottom && person.bottom<road.bottom &&
          person.left>road.left && person.right<road.right
      })
      if(!framed) throw Error('Pedestrian obscured in the overhead view')
      if(process.env.EXAM_SCREENSHOTS) {
        await page.screenshot({path:'output/exam-crossing-'+language+'.png'})
        await page.locator('canvas').first().scrollIntoViewIfNeeded()
        await page.screenshot({path:'output/exam-crossing-road-'+language+'.png'})
      }
      await hit.click()
      await page.waitForFunction(()=>document.querySelector('#trace-traffic-future').getAttribute('d')==='' &&
        document.querySelector('#trace-player-future').getAttribute('d')==='')
      if(await timeline.inputValue()!==impact) throw Error('Impact was not the final frame')
      return first
    }
    const crossingStart=await checkCrossing()
    const camera = page.locator('#camera')
    if (await camera.textContent() !== {fi:'Vaihda ohjaamoon',sv:'Visa från förarplatsen',en:'Switch to driver view'}[language]) throw Error('Wrong camera or replay language')
    await camera.click()
    if (await timeline.inputValue() !== impact) throw Error('Camera switch changed the event frame')
    await page.locator('#primary').click()
    if (!await collision.evaluate(node => node === document.activeElement)) throw Error('Return lost the selected event')
    if (!(await collision.locator('..').locator('a').getAttribute('href'))?.includes('finlex.fi')) throw Error('Missing rule source on exam event')
    await button(copy.settings).click()
    await page.locator('#settings-language').selectOption('fi')
    await button('Sulje').click()
    const ownGrades = () => report.locator('tbody tr td:first-of-type').allTextContents()
    const expected = '5,En osaa arvioida,2,4'
    if ((await ownGrades()).join() !== expected) throw new Error('Report omitted learner ratings')
    for (const stage of ['Lähtötarkastus', 'Koivulan koereitti']) {
      await button('Katso uusinta · ' + stage).click()
      await title(stage)
      await button('Palaa koeajon palautteeseen').click()
      await title('Koeajo hylätty')
      if ((await ownGrades()).join() !== expected) throw new Error('Replay lost the reflection')
    }
    if ((await page.evaluate(() => window.examRemarks)).length) throw new Error('Practice instructor appeared during exam or replay')
    await button('Uusi koeajo').click()
    await title('Lyhyt koeajo')
    await button('Aloita koeajo').click()
    await finishInspection()
    await button('Aloita osuus').click()
    await page.keyboard.down('ArrowUp')
    try { await title('Arvioi oma ajosi') } finally { await page.keyboard.up('ArrowUp') }
    for (const area of areas) {
      if (await form.getByLabel(area, { exact: true }).inputValue() !== '') throw new Error('New exam reused old choices')
      await form.getByLabel(area, { exact: true }).selectOption('5')
    }
    await page.evaluate(() => {
      const original = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, ...args) {
        if (this.name === 'exam-attempts' && value.answers) {
          IDBObjectStore.prototype.put = original
          this.transaction.abort()
          return
        }
        return original.call(this, value, ...args)
      }
    })
    await reveal.click()
    await title('Koeajo hylätty')
    await page.locator('#exam-save-status').waitFor()
    await button('Edistyminen').click()
    await page.locator('#exam-history-status').filter({ hasText: '· 2' }).waitFor()
    await page.locator('#exam-save-status').waitFor({ state: 'hidden' })
    await button('Sulje').click()
    await button('Uusi koeajo').click()
    await button('Aloita koeajo').click()
    await page.keyboard.press('Escape')
    await button('Palaa harjoitusvalintaan').click()
    await page.locator('#exercise').waitFor()
    await button('Edistyminen').click()
    await page.locator('#history-status').filter({ hasText: 'Ajohistoria on tyhjä' }).waitFor()
    await page.locator('#exam-history-status').filter({ hasText: '· 2' }).waitFor()
    await page.locator('#history-exam').selectOption({ index: 1 })
    const historical = page.locator('#history-exam-grades tr td:first-of-type')
    if ((await historical.allTextContents()).join() !== expected) throw new Error('History lost submitted answers')
    await button('Sulje').click()
    await button('Koeajo').click()
    await button('Aloita koeajo').click()
    await finishInspection()
    await button('Aloita osuus').click()
    await page.keyboard.down('ArrowUp')
    try { await title('Arvioi oma ajosi') } finally { await page.keyboard.up('ArrowUp') }
    await page.waitForFunction(async () => {
      const db = await new Promise(resolve => { const r = indexedDB.open('ajovuoro'); r.onsuccess = () => resolve(r.result) })
      const count = await new Promise(resolve => { const r = db.transaction('exam-attempts').objectStore('exam-attempts').count(); r.onsuccess = () => resolve(r.result) })
      db.close()
      return count === 3
    })
    await page.reload()
    await button('Edistyminen').click()
    const pending = page.getByRole('form', { name: 'Koeajon itsearviointi' })
    await pending.waitFor()
    if (await page.locator('#exam-streak').isVisible() || await page.locator('#history-exam-detail').isVisible()) throw new Error('Premature verdict in history')
    for (const area of areas) await pending.getByLabel(area, { exact: true }).selectOption('unsure')
    await pending.getByRole('button', { name: 'Näytä koeajon tulos' }).click()
    await page.locator('#exam-readiness').filter({ hasText: '0/3' }).waitFor()
    await page.locator('#history-exam-summary').filter({ hasText: 'keskeytti' }).waitFor()
    await button('Sulje').click()
    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    await button(copy.close).click()
    await page.locator('#open-history').click()
    await page.locator('#history-exam').selectOption({index:2})
    const savedId = await page.locator('#history-exam').inputValue()
    const savedEvent = page.locator('#history-exam-runs ul button').filter({hasText:copy.contact})
    await savedEvent.focus()
    await page.keyboard.press('Enter')
    await timeline.waitFor()
    if (await timeline.inputValue() !== impact || await timeline.getAttribute('max') !== impact) throw Error('Saved collision opened at a different tick')
    await checkIssueTarget()
    if(await checkCrossing()!==crossingStart) throw Error('Saved pedestrian timing changed')
    await title(copy.groups.split(',')[1])
    await camera.click()
    if (await timeline.inputValue() !== impact) throw Error('Saved replay changed time on camera switch')
    await page.locator('#primary').click()
    await page.waitForFunction(id => document.activeElement?.id === id, await savedEvent.getAttribute('id'))
    if (await page.locator('#history-exam').inputValue() !== savedId) throw Error('Return lost the selected exam')
    await page.locator('#saved-exam-run-0').click()
    await title(copy.groups.split(',')[0])
    await page.locator('#primary').click()
    await page.waitForFunction(() => document.activeElement?.id === 'saved-exam-run-0')
    await page.evaluate(async id => {
      const db = await new Promise(resolve => { const r = indexedDB.open('ajovuoro'); r.onsuccess = () => resolve(r.result) })
      const tx = db.transaction('exam-replays','readwrite')
      tx.objectStore('exam-replays').delete([id,1])
      await new Promise(resolve => { tx.oncomplete = resolve })
      db.close()
    },savedId)
    const historyCount = await page.locator('#exam-history-status').textContent()
    const readiness = await page.locator('#exam-readiness').textContent()
    const warning = page.locator('#history-exam-replay-status')
    const missing = {fi:'Osa koeajon tallenteista',sv:'Vissa delar av körprovet',en:'Some stages have no recording'}[language]
    const restore = page.locator('#history-exam-restore')
    await savedEvent.focus()
    await page.keyboard.press('Enter')
    await warning.filter({hasText:missing}).waitFor()
    await restore.filter({hasText:{fi:'Palauta tallenne',sv:'Återställ inspelning',en:'Restore recording'}[language]}).waitFor()
    if (await page.locator('#lesson-sync').evaluate(el=>el.hidden) &&
        await page.locator('#history-exam-recover').isVisible()) throw Error('Static build offered unavailable sync')
    if (!await warning.evaluate(el=>document.activeElement===el)) throw Error('Lost focus after the recording disappeared')
    const broken = page.locator('#history-exam-runs > li').nth(1)
    if (await broken.locator('button').count() || !(await broken.textContent()).includes(copy.contact) ||
        !await broken.locator('a[href*="finlex.fi"]').count()) throw Error('Missing stage lost feedback or still offers replay')
    if (!await page.locator('#history-exam-grades').isVisible() ||
        await page.locator('#exam-history-status').textContent() !== historyCount ||
        await page.locator('#exam-readiness').textContent() !== readiness) throw Error('Missing recording changed the report')
    await page.locator('#saved-exam-run-0').click()
    await title(copy.groups.split(',')[0])
    await page.locator('#primary').click()
    await warning.filter({hasText:missing}).waitFor()
    await page.locator('#history-exam').selectOption({index:0})
    await savedEvent.waitFor()
    if (await warning.textContent() || await restore.isVisible()) throw Error('Warning carried over to a complete exam')
    await page.locator('#history-exam').selectOption(savedId)
    await warning.filter({hasText:missing}).waitFor()
    // Keep the remaining key, but damage the packed inputs after the list opens.
    await page.evaluate(async id => {
      const db = await new Promise(resolve => { const r = indexedDB.open('ajovuoro'); r.onsuccess = () => resolve(r.result) })
      const tx = db.transaction('exam-replays','readwrite')
      const store = tx.objectStore('exam-replays')
      const stage = store.get([id,0])
      stage.onsuccess = () => {
        stage.result.runs[0].ticks = Number.MAX_SAFE_INTEGER
        store.put(stage.result,[id,0])
      }
      await new Promise((resolve,reject) => { tx.oncomplete = resolve; tx.onabort = () => reject(tx.error) })
      db.close()
    },savedId)
    await page.locator('#saved-exam-run-0').press('Enter')
    await warning.filter({hasText:{fi:'tallenne on vioittunut',sv:'är skadad',en:'recording is damaged'}[language]}).waitFor()
    if (await page.locator('#history-exam-runs button').count() || !await restore.isVisible() ||
        await page.locator('#exam-readiness').textContent() !== readiness) throw Error('Damaged stage changed readiness or remained playable')
    if (await page.locator('#history').evaluate(el=>el.scrollWidth>el.clientWidth+1)) throw Error('History overflows at 390px')
    return 'Exam reports, reflection recovery and localized stage and event replays after reload verified'
  } finally { await context.close() }
}
