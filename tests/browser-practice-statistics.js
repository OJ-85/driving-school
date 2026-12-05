// Run against a build with VITE_PRACTICE_STATS=1 and a disposable statistics database.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addCookies([{name:'test-cookie',value:'must-stay-local',url:root.url()}])
    const page = await context.newPage()
    const endpoint = '/api/practice-statistics'
    const requests = []
    page.on('request', request => { if (request.url().endsWith(endpoint)) requests.push(request) })
    const check = (v, message) => { if (!v) throw Error(message) }
    const consent = page.locator('#share-practice-statistics')
    const settings = async () => {
      await page.locator('#open-settings').click()
      if (!await consent.isVisible()) await page.locator('#data-panel summary').click()
    }
    const close = () => page.locator('#settings form[method="dialog"] button').click()
    const start = async () => {
      await page.locator('#exercise').selectOption('course-inspection')
      await page.locator('#primary').click()
    }
    const finish = async () => {
      await page.locator('[data-cabin="finish"]').click()
      await page.locator('#review').waitFor()
    }
    await page.goto(root.url())
    await settings()
    check(!await consent.isChecked(),'Initial consent should be off')
    for (const [language, name] of [['sv','Delta i övningsstatistiken'],['en','Contribute to practice statistics'],['fi','Osallistu harjoitustilastoihin']]) {
      await page.locator('#settings-language').selectOption(language)
      await page.getByRole('checkbox',{name,exact:true}).waitFor()
    }
    await close()
    await start()
    await finish()
    await settings()
    check(requests.length === 0,'Unconsented drive sent a statistic')
    await consent.check()
    await close()
    await page.reload()
    await start()
    const received = page.waitForResponse(r => r.url().endsWith(endpoint))
    await finish()
    check((await received).status() === 204,'Counter did not accept the sample')
    const sample = requests[0].postDataJSON()
    const headers = await requests[0].allHeaders()
    check(!headers.cookie && !headers.referer && !headers.authorization, 'Unexpected identity header')
    check(Object.keys(sample).sort().join() === 'area,result,scenario,seconds' && sample.scenario === 'course-inspection'
      && sample.area === 'Oman toiminnan hallinta' && sample.result === 'mistake' && sample.seconds % 10 === 0, 'Wrong inspection summary')
    await page.locator('#review').click()
    await page.locator('#primary').click()
    await page.reload()
    await start()
    for (const action of ['door','seat-high','belt']) await page.locator('[data-cabin="'+action+'"]').click()
    for (const [key,label] of [['1','Vasen sivupeili'],['2','Taustapeili'],['3','Oikea sivupeili']]) {
      await page.keyboard.down(key)
      await page.locator('#gaze').filter({hasText:label}).waitFor()
      await page.keyboard.up(key)
    }
    const clean = page.waitForResponse(r => r.url().endsWith(endpoint))
    await finish()
    const cleanSample = (await clean).request().postDataJSON()
    check(cleanSample.result === 'finished' && cleanSample.area === null && cleanSample.seconds === null,'Unexpected details on a clean drive')
    await settings()
    check(await consent.isChecked(), 'Consent did not survive reload')
    await consent.uncheck()
    await close()
    await page.reload()
    await start()
    await finish()
    check(requests.length === 2,'Replay or opted-out drive incremented the counter')
    return {sample, cleanSample, noCookie:true, noReferrer:true, defaultOff:true, optedOut:true}
  } finally { await context.close() }
}
