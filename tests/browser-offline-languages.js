// Two learners using the same offline installation may select different languages.
async root => {
  const context = await root.context().browser().newContext()
  context.setDefaultTimeout(15000)
  let releaseShell, releaseEnglish, interruptUpdate
  try {
    const swedish = await context.newPage(), english = await context.newPage()
    const ready = {fi:'Peli on valmis', sv:'Spelet är klart', en:'ready to play offline'}
    const status = (page,text) => page.locator('#offline-status').filter({hasText:text})
    async function settings(page, language) {
      await page.goto(root.url())
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#offline-panel summary').click()
      await page.waitForFunction(() => !document.getElementById('offline-save').disabled)
    }
    await settings(swedish,'sv')
    await settings(english,'en')
    let shellArrived
    const shellPending = new Promise(resolve => { shellArrived = resolve })
    const shellGate = new Promise(resolve => { releaseShell = resolve })
    await context.route('**/offline-version.json', async route => {
      shellArrived()
      await shellGate
      await route.continue()
    })
    const englishGate = new Promise(resolve => { releaseEnglish = resolve })
    await context.route(/-en-[\w-]{8}\.webp$/, async route => {
      await englishGate
      await route.continue()
    })
    await swedish.locator('#offline-save').click()
    await shellPending
    await english.locator('#offline-save').click()
    await status(english,'Keep this page open').waitFor()
    await swedish.locator('#settings-language').selectOption('en')
    releaseShell()
    await status(swedish,'MB to download').waitFor({timeout:90000})
    releaseEnglish()
    await status(english,ready.en).waitFor({timeout:90000})
    await status(swedish,ready.en).waitFor()
    await swedish.locator('#settings-language').selectOption('fi')
    await status(swedish,ready.fi).waitFor()
    await context.unrouteAll({behavior:'wait'})

    // Model an installation from the previous release, which used an unversioned locale list.
    await swedish.evaluate(async () => {
      const base = new URL('.', location.href)
      const cache = await caches.open('ajovuoro-offline:' + base)
      await cache.put(new URL('offline-version.json',base), new Response('"previous"'))
      await cache.put(new URL('offline-languages.json',base), new Response('["sv","en"]'))
    })
    const panel = swedish.locator('#offline-panel summary')
    await panel.click()
    await panel.click()
    await status(swedish,'aiempi offline-versio').waitFor()
    const englishPanel = english.locator('#offline-panel summary')
    await englishPanel.click()
    await englishPanel.click()
    await status(english,'older offline version').waitFor()
    let updateArrived
    const updating = new Promise(resolve => { updateArrived = resolve })
    const interruption = new Promise(resolve => { interruptUpdate = resolve })
    await context.route('**/offline-version.json', async route => {
      updateArrived()
      await interruption
      await route.abort()
    }, {times:1})
    await swedish.locator('#offline-save').click()
    await updating
    await english.locator('#offline-save').click()
    await status(english,'Keep this page open').waitFor()
    interruptUpdate()
    await status(swedish,'ei voitu vahvistaa').waitFor()
    await status(english,ready.en).waitFor({timeout:90000})
    await status(swedish,ready.fi).waitFor({timeout:90000})
    const pictures = await swedish.evaluate(async () => {
      const worker = await fetch('game-cache.js').then(response => response.text())
      const {files} = JSON.parse(worker.split('\n')[0].replace('const build = ',''))
      return ['sv','en'].map(lang => files.find(file => new RegExp('-'+lang+'-[\\w-]{8}\\.webp$').test(file)))
    })
    await context.setOffline(true)
    for (const [i,lang] of ['sv','en'].entries()) {
      await swedish.locator('#settings-language').selectOption(lang)
      await status(swedish,ready[lang]).waitFor()
      await swedish.evaluate(async file => {
        const picture = new Image()
        picture.src = file
        await picture.decode()
        if (!picture.naturalWidth) throw Error('Empty offline theory picture')
      },pictures[i])
    }
    // Older installs could commit the shell before their language list. A missing
    // English picture must not hide a complete Swedish package or report English ready.
    await swedish.evaluate(async missing => {
      const base = new URL('.',location.href)
      const cache = await caches.open('ajovuoro-offline:' + base)
      await cache.delete(new URL(missing,base))
      for (const key of await cache.keys()) {
        if (new URL(key.url).pathname.includes('/offline-languages')) await cache.delete(key)
      }
    },pictures[1])
    await swedish.locator('#settings-language').selectOption('sv')
    await status(swedish,ready.sv).waitFor()
    await swedish.locator('#settings-language').selectOption('en')
    await status(swedish,'MB to download').waitFor()
    return {concurrentLanguages:true, switchedDuringSave:true, recoveredQueuedUpdate:true, updatedLanguages:['fi','sv','en'], incompleteLegacyDetected:true}
  } finally { releaseShell?.(); releaseEnglish?.(); interruptUpdate?.(); await context.close() }
}
