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
    // Include a test result in the learner's profile before generating even the default link.
    const ended = Date.UTC(2026,10,14)
    await learner.evaluate(ended => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(['drive-reports','exam-attempts'],'readwrite')
        const cursor = tx.objectStore('drive-reports').openCursor()
        cursor.onsuccess = () => {
          const scores = cursor.result.value.assessment.scores.map(({area}) => ({area, grade:4}))
          tx.objectStore('exam-attempts').put({id:'private-test',kind:'short',endedAt:ended,ticks:54000,scores,reason:null})
        }
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }), ended)
    const decode = link => JSON.parse(Buffer.from(new URL(link).hash.slice(1),'base64url').toString('utf8'))
    async function share() {
      await button(copy.progress).click()
      await learner.locator('#share-progress summary').click()
      const legend = {fi:'Lisätiedot tähän lukulinkkiin',sv:'Ytterligare uppgifter i denna läslänk',en:'Additional details for this link'}
      await learner.getByRole('group',{name:legend[language]}).waitFor()
      if (process.env.SHARING_SHOTS) {
        await learner.setViewportSize({width:390,height:844})
        await learner.locator('#share-progress').evaluate(n => n.scrollIntoView({block:'start'}))
        await learner.screenshot({path:'output/share-'+language+'.png'})
      }
      await button(copy.create).click()
      await learner.locator('#share-url').waitFor()
      const link = await learner.locator('#share-url').inputValue(), snapshot = decode(link)
      check(snapshot.recent?.length === 2 && !('exam' in snapshot) && !('lessons' in snapshot) &&
        !('recommendation' in snapshot) && !await learner.locator('#share-recommendation').isChecked(), 'Unexpected default details')
      return link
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
    check(!await teacher.locator('#report-recommendation').isVisible(), 'Default link suggested an exercise')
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
      const plans = teacher.locator('#report-recent button')
      check(await plans.count() === 2, 'Expected one plan for each shared lesson drive')
      await plans.last().press('Enter')
      check(await teacher.locator('#report-plan').inputValue() === '1', 'Wrong plan for shared drive')
      await teacher.locator('#report-back').press('Enter')
      check(await plans.last().evaluate(node => node === document.activeElement), 'Lost the second drive on return')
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
    // Change one field at a time and inspect the actual fragment, including when removing consent.
    const selected = new Set(['recent'])
    for (const key of ['exam','lessons','exam','recent','exam','lessons','exam']) {
      await learner.locator('#share-'+key).click()
      if (!selected.delete(key)) selected.add(key)
      check(await learner.evaluate(() => document.querySelector('#share-result').hidden &&
        !document.querySelector('#share-url').value && !document.querySelector('#preview-share').hasAttribute('href')), 'Stale link')
      await button(copy.create).click()
      await learner.locator('#share-url').waitFor()
      const link = await learner.locator('#share-url').inputValue(), snapshot = decode(link)
      for (const field of ['exam','lessons','recent']) {
        check((field in snapshot) === selected.has(field), 'Unexpected disclosure for '+field)
      }
      if (snapshot.exam) check(snapshot.exam.ended === ended && snapshot.exam.passed === null && snapshot.exam.attempts === 1 &&
        Object.keys(snapshot.exam).sort().join() === 'attempts,ended,kind,passed', 'Shared a verdict before the self-assessment')
      check(snapshot.grades.length === 4 && snapshot.observations.length === 1, 'Lost basic report')
      await teacher.goto(link)
      await teacher.waitForFunction(([recent,lessons,exam]) =>
        !document.querySelector('#report').hidden &&
        document.querySelector('#report-recent-section').hidden === !recent &&
        document.querySelector('#report-path-section').hidden === !(lessons || exam) &&
        document.querySelector('#report-lessons').hidden === !lessons &&
        /2026/.test(document.querySelector('#report-exam').textContent) === exam,
        ['recent','lessons','exam'].map(field => selected.has(field)))
      if (snapshot.exam) {
        const pending = {fi:'itsearviointi kesken',sv:'egen bedömning saknas',en:'self-assessment pending'}
        await teacher.locator('#report-exam').filter({hasText:pending[language]}).waitFor()
      }
      if (!selected.has('recent')) check(await teacher.locator('#report-recent button').count() === 0, 'Unshared drives exposed plan navigation')
    }
    // Share only the suggested exercise alongside the basic grades and recurring findings.
    const option = learner.locator('#share-recommendation')
    const practice = learner.locator('#history-practice')
    await practice.waitFor()
    await option.press('Space')
    check(await learner.locator('#share-url').inputValue() === '', 'Adding practice kept an old link')
    await button(copy.create).click()
    await learner.locator('#share-url').waitFor()
    const suggestedLink = await learner.locator('#share-url').inputValue()
    const { recommendation, ...basic } = decode(suggestedLink)
    check(Object.keys(basic).sort().join() === 'created,drives,grades,observations,version', 'Practice shared unrelated progress')
    check(recommendation.area === 3 && recommendation.lesson === 1 &&
      Object.keys(recommendation).sort().join() === 'area,lesson,title,titles', 'Unexpected recommendation fields')
    const exercise = language === 'fi' ? recommendation.title : recommendation.titles[language]
    check((await practice.textContent()).includes(exercise) &&
      (await option.evaluate(node => node.labels[0].textContent)).includes(exercise), 'Suggestion differs from learner view')
    await teacher.setViewportSize({width:320,height:680})
    await teacher.goto(suggestedLink)
    await teacher.reload()
    const plan = teacher.locator('#report-practice-plan')
    await plan.waitFor()
    check(!await teacher.locator('#report-recent-section').isVisible(), 'Recommendation exposed recent drives')
    for (const locale of ['fi','sv','en']) {
      await selector.selectOption(locale)
      const expected = locale === 'fi' ? recommendation.title : recommendation.titles[locale]
      await teacher.locator('#report-practice').filter({hasText:labels[locale].area}).locator('span[lang="'+locale+'"]').filter({hasText:expected}).waitFor()
      await plan.press('Enter')
      check(await teacher.evaluate(() => document.activeElement.id === 'report-plan' && document.activeElement.value === '1'), 'Wrong suggested plan')
      await selector.selectOption(locale === 'fi' ? 'sv' : 'fi')
      await teacher.locator('#report-back').press('Enter')
      check(await plan.evaluate(node => node === document.activeElement), 'Lost the recommendation on return')
      check(await teacher.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Practice overflows narrow report')
    }
    await plan.press('Enter')
    await option.uncheck()
    check(await learner.locator('#share-url').inputValue() === '', 'Removing practice kept an old link')
    await button(copy.create).click()
    await learner.locator('#share-url').waitFor()
    const basicLink = await learner.locator('#share-url').inputValue()
    check(!('recommendation' in decode(basicLink)), 'Exercise still shared')
    await teacher.goto(basicLink)
    await teacher.locator('#report-recommendation').waitFor({state:'hidden'})
    check(!await teacher.locator('#report-back').isVisible() && !await teacher.locator('#report-practice').textContent(), 'Previous suggestion remains')
    // A newly created dated link can include the verdict after submission.
    const form=learner.locator('#history-reflection')
    for (const select of await form.locator('select').all()) await select.selectOption('unsure')
    await form.locator('button').click()
    await learner.locator('#history-exam-detail').waitFor()
    await learner.locator('#share-exam').check()
    await button(copy.create).click()
    await learner.locator('#share-url').waitFor()
    const completed=decode(await learner.locator('#share-url').inputValue())
    check(completed.exam.passed===true && !('answers' in completed.exam),'Missing verdict or shared ratings')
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
    return {language,separateProfiles:true,sharingCombinations:9,suggestedPlan:true,recurringDrives:2,readOnly:true,mobile:true,manualCopy:true,legacy:true,missingReplay:true}
  } finally { await profile.close(); await teacherProfile.close() }
}
