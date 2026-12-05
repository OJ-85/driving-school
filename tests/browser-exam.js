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
    await collision.focus()
    await page.keyboard.press('Enter')
    const timeline = page.locator('#timeline')
    await timeline.waitFor()
    const impact = await timeline.getAttribute('max')
    if (await timeline.inputValue() !== impact || Number(impact) <= 0) throw Error('Wrong exam collision frame')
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
    return 'Exam reports, both replays, fresh retry and recovery of pending self-assessment verified'
  } finally { await context.close() }
}
