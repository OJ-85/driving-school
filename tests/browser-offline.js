async root => {
  const context = await root.context().browser().newContext()
  context.setDefaultTimeout(15000)
  try {
    let page = await context.newPage()
    const base = await root.evaluate(() => new URL('.', location.href).href)
    const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
    const labels = {
      fi: {picture:'Liikennetilannekuva', pause:'Pidä tauko', settings:'Asetukset', absent:'Ladattavaa enintään', failed:'ei voitu vahvistaa', ready:'Peli on valmis', older:'aiempi offline-versio', saved:'Peli ladattu'},
      sv: {picture:'Bildfråga', pause:'Pausa', settings:'Inställningar', absent:'att ladda ner', failed:'kunde inte bekräftas', ready:'Spelet är klart', older:'äldre offlineversion', saved:'Spelet har laddats ner'},
      en: {picture:'Traffic situation picture', pause:'Pause', settings:'Settings', absent:'MB to download', failed:'could not be verified', ready:'ready to play offline', older:'older offline version', saved:'Game downloaded'},
    }
    const copy = labels[language]
    const openSettings = async (name = copy.settings) => {
      await page.getByRole('button', { name, exact: true }).click()
      await page.locator('#offline-panel summary').click()
    }
    await page.goto(base)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await openSettings('Asetukset')
    const status = page.locator('#offline-status')
    await status.filter({ hasText: 'Ladattavaa enintään' }).waitFor()
    await page.locator('#settings-language').selectOption(language)
    await status.filter({ hasText: copy.absent }).waitFor()
    // The CLI host uses a disposable persistent profile to exercise installability.
    const cdp = await root.context().newCDPSession(root)
    const manifest = await cdp.send('Page.getAppManifest')
    if (manifest.errors.length || JSON.parse(manifest.data).display !== 'standalone') throw Error('Invalid app manifest')
    const eligibility = await cdp.send('Page.getInstallabilityErrors')
    if (eligibility.installabilityErrors.length) throw Error(JSON.stringify(eligibility.installabilityErrors))
    // Reject one file in the release and confirm that the pack never claims readiness.
    const marker = '**/offline-version.json'
    let releaseResponse
    const responseGate = new Promise(resolve => { releaseResponse = resolve })
    await context.route(marker, async route => {
      await responseGate
      await route.fulfill({ contentType: 'application/json', body: '"different release"' })
    })
    const alternate = language === 'en' ? 'sv' : 'en'
    const saving = {fi:'Pidä sivu auki', sv:'Låt sidan vara öppen', en:'Keep this page open'}
    try {
      await page.locator('#offline-save').click()
      await page.locator('#settings-language').selectOption(alternate)
      await status.filter({hasText:saving[alternate]}).waitFor()
      await status.filter({hasText:/\d+\s*%/}).waitFor({timeout:180000})
      if (!await page.locator('#offline-save').isDisabled()) throw Error('Language change re-enabled an active download')
      await page.locator('#settings-language').selectOption(language)
    } finally { releaseResponse() }
    await status.filter({ hasText: copy.failed }).waitFor({timeout:180000})
    await context.unroute(marker)
    // An interrupted save has all immutable files staged but no usable shell. Remove
    // the physics binary and damage an image while preserving its original URL.
    const damaged = await page.evaluate(async () => {
      const cache = await caches.open('ajovuoro-offline:' + new URL('.', location.href).href)
      const keys = await cache.keys()
      const wasm = keys.find(key => key.url.endsWith('.wasm'))
      const image = keys.find(key => key.url.endsWith('.webp'))
      if (!wasm || !image || await cache.match('index.html')) throw Error('Unexpected interrupted package')
      await cache.delete(wasm)
      await cache.put(image, new Response('damaged', { headers: { 'Content-Type': 'image/webp' } }))
      return [wasm.url, image.url].sort()
    })
    const requested = []
    const assets = '**/assets/**'
    await context.route(assets, route => {
      requested.push(route.request().url())
      return route.continue()
    })
    await page.locator('#offline-save').click()
    await status.filter({ hasText: copy.ready }).waitFor({timeout:180000})
    if (JSON.stringify(requested.sort()) !== JSON.stringify(damaged)) {
      throw Error('Retry fetched ' + requested.length + ' immutable files; expected only the missing and damaged files')
    }
    requested.length = 0
    const count = await page.evaluate(async language => {
      const build = JSON.parse((await (await fetch('game-cache.js')).text()).split('\n')[0].replace('const build = ', ''))
      const cache = await caches.open('ajovuoro-offline:' + new URL('.', location.href).href)
      const urls = new Set((await cache.keys()).map(request => request.url))
      // The base pack includes the Kamppi street network. Its 3D layers
      // and the other Helsinki maps require a separate download.
      const optionalMap = /^assets\/(?:kamppi-(?:landscape|details|parts)|kallio-hakaniemi|keha-i|lansisatama)-.*\.js$/
      const other = file => optionalMap.test(file) || (file.match(/-(sv|en)-[\w-]{8}\.webp$/)?.[1] ?? language) !== language
      const files = Object.keys(build.offline).filter(file => !other(file))
      const missing = files.filter(file => !urls.has(new URL(file, location.href).href))
      if (missing.length) throw Error('Missing ' + missing.join(', '))
      const extra = Object.keys(build.offline).filter(file => other(file) && urls.has(new URL(file, location.href).href))
      if (extra.length) throw Error('Saved unselected pictures or maps: ' + extra.join(', '))
      return files.length
    }, language)

    // Simulate an existing release. A failed refresh must preserve its last working shell and marker.
    await page.evaluate(async language => {
      const cache = await caches.open('ajovuoro-offline:' + new URL('.', location.href).href)
      const shell = await cache.match('index.html')
      await cache.put('index.html', new Response(await shell.text(), {
        headers:{'Content-Type':'text/html', 'X-Test-Release':'previous'},
      }))
      await cache.put('offline-version.json', new Response('"previous"'))
      await cache.put('offline-languages.json', new Response(JSON.stringify([language])))
    }, language)
    await page.locator('#offline-panel summary').click()
    await page.locator('#offline-panel summary').click()
    await status.filter({ hasText: copy.older }).waitFor()
    await context.route(marker, route => route.abort())
    await page.locator('#offline-save').click()
    await status.filter({ hasText: copy.failed }).waitFor({timeout:180000})
    const previous = await page.evaluate(async language => {
      const cache = await caches.open('ajovuoro-offline:' + new URL('.', location.href).href)
      return (await (await cache.match('offline-version.json')).json()) === 'previous'
        && (await cache.match('index.html')).headers.get('X-Test-Release') === 'previous'
        && JSON.stringify(await (await cache.match('offline-languages.json')).json()) === JSON.stringify([language])
    }, language)
    if (!previous) throw Error('Failed update replaced existing offline release')
    await context.unroute(marker)
    await page.locator('#offline-save').click()
    await status.filter({ hasText: copy.ready }).waitFor({timeout:180000})
    if (requested.length) throw Error('Update re-downloaded ' + requested.length + ' unchanged assets')
    await context.unroute(assets)
    await page.close()
    await context.setOffline(true)
    page = await context.newPage()
    const response = await page.goto(base)
    if (!response.fromServiceWorker() || response.headers()['x-test-release']) throw Error('Offline startup did not use the updated shell')
    await page.locator('#primary').click()
    await page.getByRole('button', { name: copy.pause }).click()
    await page.reload()
    await page.locator('#solo-mode').click()
    if (!await page.locator('#open-theory').isVisible()) await page.locator('#tools-summary').click()
    await page.locator('#open-theory').click()
    let picture = false
    for (let i = 0; i < 6; i++) {
      await page.locator('#theory-form').waitFor()
      if ((await page.locator('#theory-counter').innerText()).startsWith(copy.picture)) {
        await page.locator('#theory-picture img').first().evaluate(image => image.decode())
        picture = true
        break
      }
      await page.locator('#theory-answers input').first().check()
      await page.locator('#theory-submit').click()
      await page.locator('#theory-next').click()
    }
    if (!picture) throw Error('No offline theory picture')
    await page.reload()
    await openSettings()
    await page.locator('#offline-status').filter({ hasText: copy.ready }).waitFor()
    if (!await page.getByRole('button', {name:copy.saved}).isDisabled()) throw Error('Ready download remained enabled')
    await page.goto(base + 'opettaja.html')
    await page.locator('#report-help').filter({ hasText: 'Jaa edistyminen opettajalle' }).waitFor()
    const fragment = await page.evaluate(() => btoa(JSON.stringify({
      version:1,created:123,drives:1,grades:[[5],[],[],[]],observations:[],
      recent:[{title:'Harjoitus 12',ended:120,lesson:12,outcome:'finished',faults:0}],
    })).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, ''))
    await page.goto(base + 'opettaja.html?lang=sv#' + fragment)
    await page.locator('#report-status').filter({hasText:'Sparade körningar · 1'}).waitFor()
    await page.locator('#report-language').selectOption('en')
    await page.reload()
    await page.locator('#report-status').filter({hasText:'Total saved drives · 1'}).waitFor()
    const openPlan = page.locator('#report-recent button')
    await openPlan.press('Enter')
    if (await page.locator('#report-plan').inputValue() !== '12') throw Error('Wrong offline lesson plan')
    await page.locator('#report-back').press('Enter')
    if (!await openPlan.evaluate(button => button === document.activeElement)) throw Error('Offline return lost focus')
    return { installabilityErrors: 0, files: count, repairedAssets: damaged.length, unchangedAssetTransfers: requested.length, downloadRetried: true, oldPackPreserved: true, offlineLaunch: true, drive: true, theoryPicture: true, instructorPage: true }
  } finally { await context.close() }
}
