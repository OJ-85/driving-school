async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: { progress:'Edistyminen', choose:'Valitse tuntisuunnitelma', empty:'ei vielä ole', motorway:'Moottoritieltä Koivulan liittymään',
      start:'Aloita harjoitus', finish:'Päätä tarkastus', retry:'Yritä uudelleen', review:'Katso uusinta', count:'Ajoja tarkastelussa · 3',
      repeat:'2/3 ajossa', event:'Lähtötarkastus jäi kesken', back:'Palaa edistymiseen', ice:'Jarrutusmatka jäällä', latest:'Katso viimeisin havainto' },
    sv: { progress:'Framsteg', choose:'Välj lektionsplan', empty:'ännu inga körningar', motorway:'Från motorvägen till avfarten mot Koivula',
      start:'Starta övningen', finish:'Avsluta kontrollen', retry:'Försök igen', review:'Visa reprisen', count:'Granskade körningar · 3',
      repeat:'i 2 av 3 körningar', event:'Kontrollen före start blev ofullständig', back:'Tillbaka till framstegen', ice:'Bromssträcka på is', latest:'Visa den senaste observationen' },
    en: { progress:'Progress', choose:'Choose a lesson plan', empty:'no drives for this lesson yet', motorway:'Taking the Koivula motorway exit',
      start:'Start exercise', finish:'Finish inspection', retry:'Try again', review:'Watch replay', count:'Drives reviewed · 3',
      repeat:'in 2 of 3 drives', event:'Pre-drive inspection incomplete', back:'Return to progress', ice:'Braking distance on ice', latest:'Watch the latest observation' },
  }[language]
  const context = await root.context().browser().newContext()
  const learner = await context.newPage()
  learner.setDefaultTimeout(20000)
  try {
    await learner.goto(root.url())
    const button = name => learner.getByRole('button', {name,exact:true})
    const plan = learner.getByLabel(labels.choose)
    const details = learner.locator('#instructor-plans')
    const check = (v, message) => { if (!v) throw new Error(message) }
    const openPlans = async () => {
      await button(labels.progress).click()
      await details.locator('summary').waitFor()
      if (!await plan.isVisible()) await details.locator('summary').click()
    }
    await button('Opetuspolku').click()
    await learner.locator('#lesson-language').selectOption(language)
    await openPlans()
    check(await plan.locator('option').count() === 20, 'Expected 20 selectable lesson plans')
    await learner.locator('#plan-evidence').filter({hasText:labels.empty}).waitFor()
    await plan.selectOption('16')
    await learner.locator('#plan-tasks button').filter({hasText:labels.motorway}).click()
    await learner.locator('#title').filter({hasText:labels.motorway}).waitFor()
    check(await learner.locator('#exercise').inputValue() === 'rantavayla-koivula', 'Wrong motorway exercise')
    await openPlans()
    check(await plan.inputValue() === '16', 'Plan selection lost while practising')
    await plan.selectOption('1')
    await learner.locator('#plan-tasks button').click()
    await button(labels.start).click()
    await button(labels.finish).click()
    await button(labels.retry).click()
    await button(labels.finish).click()
    await button(labels.review).waitFor()
    await button(labels.retry).click()
    for (const control of ['door','seat-high','belt']) {
      const field = learner.locator('[data-cabin="'+control+'"]')
      await field.click()
      await learner.locator('[data-cabin="'+control+'"][aria-pressed="true"]').waitFor()
    }
    const mirrors = {fi:['Vasen sivupeili','Taustapeili','Oikea sivupeili'], sv:['Vänster sidospegel','Innerbackspegel','Höger sidospegel'],
      en:['Left side mirror','Interior mirror','Right side mirror']}[language]
    for (const [i, mirror] of mirrors.entries()) {
      await learner.keyboard.down(String(i+1))
      await learner.locator('#gaze').filter({hasText:mirror}).waitFor()
      await learner.keyboard.up(String(i+1))
    }
    await button(labels.finish).click()
    await learner.locator('#feedback-title').filter({hasText:{fi:'Tavoite saavutettu',sv:'Målet uppnått',en:'Objective achieved'}[language]}).waitFor()
    await openPlans()
    await learner.locator('#plan-evidence').filter({hasText:labels.count}).waitFor()
    await learner.reload()
    await openPlans()
    const issue = learner.locator('#plan-observations li').filter({hasText:labels.repeat})
    const jump = issue.getByRole('button',{name:new RegExp(labels.latest+'.*'+labels.event)})
    await jump.click()
    await button(labels.back).waitFor()
    const timeline = learner.locator('#timeline')
    check(Number(await timeline.inputValue()) > 0 && await timeline.inputValue() === await timeline.getAttribute('max'),
      'Replay did not open at the inspection feedback tick')
    await learner.locator('#rule-events').filter({hasText:labels.event}).waitFor()
    await button(labels.back).click()
    // The hidden picker still holds the previous drive while IndexedDB reloads the plans.
    await jump.waitFor()
    check(await jump.evaluate(el=>el===document.activeElement),'Return lost the recurring observation')
    await learner.locator('#saved-events').filter({hasText:labels.event}).waitFor()
    const reportId = await learner.locator('#history-drive').inputValue()
    await plan.selectOption('20')
    check(await learner.locator('#plan-tasks button').count() === 4, 'Incomplete stopping-distance lesson')
    await learner.locator('#plan-tasks').getByRole('button',{name:labels.ice+' · 50 km/h',exact:true}).click()
    check(await learner.locator('#exercise').inputValue() === 'course-braking-ice', 'Wrong exercise')
    check(await learner.locator('#entry-speed').inputValue() === '50', 'Wrong entry speed')
    check((await learner.locator('#description').innerText()).includes('50 km/h'), 'Briefing lost starting speed')
    // Old profiles may retain a report without the corresponding replay.
    await learner.evaluate(id => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('drive-replays','readwrite')
        tx.objectStore('drive-replays').delete(id)
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }),reportId)
    await learner.reload()
    await openPlans()
    await issue.locator('span[lang="fi"]').filter({hasText:'Lähtötarkastus jäi kesken'}).first().waitFor()
    const feedback = {fi:'Näytä ajopalaute',sv:'Visa återkoppling',en:'Show drive feedback'}[language]
    await issue.getByRole('button',{name:new RegExp(feedback)}).click()
    await learner.locator('#history-replay-status:focus').filter({hasText:{fi:'ei voitu avata',sv:'kunde inte öppnas',en:'could not be opened'}[language]}).waitFor()
    check(await learner.locator('#history-drive').inputValue() === reportId, 'Opened wrong report')
    check(!await learner.locator('#history-replay').isVisible(), 'Missing replay still offered')
    await learner.locator('#history .history-heading button').click()
    await button({fi:'Opetuspolku',sv:'Lektionsplan',en:'Learning path'}[language]).click()
    check(await learner.locator('#lesson').inputValue() === '1', 'Standalone practice advanced the guided path')
    return {language,lessons:20,recurringAcrossDrives:2,archivedReplay:true,entryKmh:50,reportOnly:true}
  } finally { await context.close() }
}
