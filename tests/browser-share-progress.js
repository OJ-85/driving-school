async page => {
  const language = await page.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {progress:'Edistyminen', start:'Aloita tehtävä', finish:'Päätä tarkastus', retry:'Yritä uudelleen',
      create:'Luo lukulinkki', copy:'Kopioi linkki', manual:'valittu linkki', copied:'Linkki kopioitu',
      heading:'Oppilaan edistyminen', count:'Tallennettuja ajoja yhteensä 2', area:'Oman toiminnan hallinta', note:'Lähtötarkastus jäi kesken', repeat:'2/2 ajossa', invalid:'Pyydä oppilaalta uusi linkki'},
    sv: {progress:'Framsteg', start:'Starta uppgiften', finish:'Avsluta kontrollen', retry:'Försök igen',
      create:'Skapa läslänk', copy:'Kopiera länken', manual:'markerade länken', copied:'Länken har kopierats',
      heading:'Elevens framsteg', count:'Sparade körningar · 2', area:'Kontroll över det egna agerandet', note:'Kontrollen före start blev ofullständig', repeat:'i 2 av 2 körningar', invalid:'Be eleven om en ny länk'},
    en: {progress:'Progress', start:'Start task', finish:'Finish inspection', retry:'Try again',
      create:'Create read-only link', copy:'Copy link', manual:'selected link', copied:'Link copied',
      heading:'Learner progress', count:'Total saved drives · 2', area:'Managing your own actions', note:'Pre-drive inspection incomplete', repeat:'in 2 of 2 drives', invalid:'Ask the learner for a new link'},
  }
  const copy = labels[language], browser = page.context().browser()
  const profile = await browser.newContext()
  const teacherProfile = await browser.newContext({ viewport: { width: 360, height: 740 } })
  try {
    const learner = await profile.newPage(), teacher = await teacherProfile.newPage()
    const check = (v, message) => { if (!v) throw new Error(message) }
    const button = name => learner.getByRole('button', { name, exact: true })
    await learner.goto(page.url())
    await button('Edistyminen').click()
    await learner.locator('#history-status').filter({ hasText: 'Ajohistoria on tyhjä' }).waitFor()
    check(!await learner.locator('#share-progress').isVisible(), 'Empty profile offered a report')
    await button('Sulje').click()
    await button('Opetuspolku').click()
    await learner.getByLabel('Valitse oppitunti').selectOption('1')
    await learner.locator('#lesson-language').selectOption(language)
    await button(copy.start).click()
    await button(copy.finish).click()
    await button(copy.retry).click()
    await button(copy.finish).click()
    async function share() {
      await button(copy.progress).click()
      await learner.locator('#share-progress summary').click()
      await button(copy.create).click()
      await learner.locator('#share-url').waitFor()
      return learner.locator('#share-url').inputValue()
    }
    const url = await share()
    check(url === await learner.locator('#preview-share').getAttribute('href'), 'Preview and shared links differ')
    await learner.evaluate(() => Object.defineProperty(navigator,'clipboard',{value:{writeText:async text => {window.copiedLink = text}},configurable:true}))
    await button(copy.copy).click()
    await learner.locator('#share-status').filter({hasText:copy.copied}).waitFor()
    check(await learner.evaluate(() => window.copiedLink) === url, 'Copied link changed')
    await learner.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }))
    await button(copy.copy).click()
    await learner.locator('#share-status').filter({ hasText: copy.manual }).waitFor()
    const requested = []
    teacher.on('request', request => requested.push(request.url()))
    await teacher.goto(url)
    const selector = teacher.locator('#report-language')
    await teacher.locator('#report-status').filter({hasText:copy.count}).waitFor()
    check(await selector.inputValue() === language, 'Link lost sender language')
    for (const locale of ['fi','sv','en']) {
      const expected = labels[locale]
      await selector.selectOption(locale)
      await teacher.getByRole('heading',{name:expected.heading,exact:true}).waitFor()
      const grades = teacher.getByRole('row', { name: new RegExp(expected.area) })
      check(await grades.locator('td').first().textContent() === '3 · 3', 'Shared grades differ from saved drives')
      await teacher.locator('#report-observations li').filter({hasText:expected.note+' · '+expected.repeat}).waitFor()
      const exercise = {fi:'Ajoasento ja lähtötarkastus',sv:'Körställning och kontroll före start',en:'Driving position and pre-drive checks'}[locale]
      const recent = teacher.locator('#report-recent span[lang="'+locale+'"]')
      check((await recent.allTextContents()).join('|') === [exercise,exercise].join('|'), 'Wrong recent exercise titles in ' + locale)
      const outcome = await teacher.locator('#report-recent tr').first().locator('td').last().textContent()
      check(outcome.endsWith(locale === 'fi' ? '1 havainto' : '1 observation'), 'Incorrect observation count in ' + locale)
      check(await teacher.locator('#report-observations span').getAttribute('lang') === locale, 'Wrong observation language')
      check(await teacher.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Report overflows mobile viewport')
      check(teacher.url().split('#')[1] === url.split('#')[1], 'Language switch changed the report')
    }
    await teacher.reload()
    await teacher.locator('#report-status').filter({hasText:labels.en.count}).waitFor()
    check(!requested.some(path => path.includes('/assets/main-') || path.includes('rapier') || path.includes(url.split('#')[1])), 'Unexpected game or report payload request')
    check(await teacher.evaluate(async () => (await indexedDB.databases()).length === 0), 'Report initialized learner storage')
    const legacy = await teacher.evaluate(() => {
      const snapshot = {version:1,created:123,drives:2,grades:[[],[],[],[3,3]],observations:[{area:3,title:'Alkuperäinen havainto',count:2}],
        recent:[{title:'Alkuperäinen ajo',ended:122,outcome:'finished',faults:0}]}
      const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
      return location.origin + location.pathname + '#' + btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '')
    })
    await teacher.goto(legacy)
    await teacher.locator('#report-status').filter({hasText:labels.fi.count}).waitFor()
    await selector.selectOption('sv')
    await teacher.locator('#report-observations span[lang="fi"]').filter({hasText:'Alkuperäinen havainto'}).waitFor()
    await teacher.locator('#report-recent span[lang="fi"]').filter({hasText:'Alkuperäinen ajo'}).waitFor()
    await teacher.goto(teacher.url().split('#')[0] + '#invalid')
    await teacher.locator('#report-status').filter({hasText:labels.sv.invalid}).waitFor()
    check(!await teacher.locator('#report').isVisible(), 'Stale report visible after malformed link')
    await teacher.goBack()
    await teacher.locator('#report').waitFor()

    // A report-only learner profile can still create a complete summary.
    await learner.evaluate(() => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(['drive-reports','drive-replays'],'readwrite')
        const cursor = tx.objectStore('drive-reports').openCursor()
        cursor.onsuccess = () => {
          const row = cursor.result
          if (!row) return
          for (const event of row.value.assessment.events) delete event.titles
          row.update(row.value)
          row.continue()
        }
        tx.objectStore('drive-replays').clear()
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }))
    await learner.reload()
    await teacher.goto(await share())
    await selector.selectOption('en')
    await teacher.locator('#report-observations span[lang="fi"]').filter({hasText:labels.fi.note}).waitFor()
    await teacher.locator('#report-status').filter({hasText:labels.en.count}).waitFor()
    return {language,separateProfiles:true,recurringDrives:2,readOnly:true,mobile:true,manualCopy:true,legacy:true,missingReplay:true}
  } finally { await profile.close(); await teacherProfile.close() }
}
