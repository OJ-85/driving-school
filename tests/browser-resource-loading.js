// Run against vite preview in Chrome or Edge. Each case starts with a fresh browser profile.
async root => {
  const browser = root.context().browser()
  const url = await root.evaluate(() => new URL('.', location.href).href)
  async function checkRetry(pattern) {
    const context = await browser.newContext({ serviceWorkers: 'block' })
    try {
      const page = await context.newPage()
      let hold
      const request = new Promise(resolve => { hold = resolve })
      await page.route(pattern, route => hold(route), { times: 1 })
      await page.goto(url, { waitUntil: 'commit' })
      const route = await request
      await page.getByRole('progressbar', { name: 'Ladataan ajonäkymää' }).waitFor()
      if (await page.getByRole('button', { name: 'Aloita harjoitus' }).isVisible()) throw new Error('Controls exposed before boot')
      await route.abort()
      await page.getByText('Ajonäkymän lataaminen epäonnistui.').waitFor()
      await page.getByRole('link', { name: 'Yritä uudelleen' }).click()
      await page.getByRole('button', { name: 'Aloita harjoitus' }).waitFor()
    } finally { await context.close() }
  }
  await checkRetry('**/assets/index-*.js')
  await checkRetry('**/assets/main-*.js')

  // All transfers use the throttled page target, including the first Rapier download.
  const cold = await browser.newContext({ serviceWorkers: 'block' })
  let firstDrive
  try {
    const page = await cold.newPage()
    const cdp = await cold.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 40, downloadThroughput: 2500000, uploadThroughput: 2500000,
    })
    let bytes = 0
    cdp.on('Network.loadingFinished', event => { bytes += event.encodedDataLength })
    await page.goto(url)
    await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
    await page.getByRole('button', { name: 'Pidä tauko' }).waitFor()
    const ms = await page.evaluate(() => performance.now())
    firstDrive = { milliseconds: Math.round(ms), bytes }
    if (ms >= 15000 || bytes > 10000000 || bytes <= 0) throw new Error(JSON.stringify(firstDrive))
  } finally { await cold.close() }

  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    const button = name => page.getByRole('button', { name, exact: true })
    await page.goto(url + 'ajovuoro.svg')
    const previous = 'ajovuoro-assets:' + url + ':old-release'
    const sibling = 'ajovuoro-assets:' + url + 'another-game/:old-release'
    await page.evaluate(async keys => { for (const key of keys) await caches.open(key) }, [previous, sibling])
    await page.goto(url)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const keys = await page.evaluate(() => caches.keys())
    if (keys.includes(previous) || !keys.includes(sibling)) throw new Error('Incorrect cache cleanup on activation')
    await button('Aloita harjoitus').waitFor()
    const cachedPaths = () => page.evaluate(async () => {
      const key = (await caches.keys()).find(k => k.startsWith('ajovuoro-assets:' + new URL('.', location.href).href + ':'))
      return key ? (await (await caches.open(key)).keys()).map(r => new URL(r.url).pathname) : []
    })
    if ((await cachedPaths()).some(p => /rapier-|\.wasm$|\.mp3$/.test(p))) throw new Error('Unused exercise downloaded')
    await button('Aloita harjoitus').click()
    await button('Pidä tauko').click()
    await button('Asetukset').click()
    await page.getByText('Ääni', { exact: true }).click()
    const clip = page.waitForResponse(r => /\/assets\/start-[\w-]+\.mp3$/.test(r.url()))
    await button('Kuuntele reittiohje').click()
    await clip
    await page.waitForFunction(async () => {
      const entries = await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).map(r => r.url)))
      return entries.flat().some(p => /\/start-[\w-]+\.mp3$/.test(p))
    })
    const paths = await cachedPaths()
    // The driving view shares CSS with the optional device test. Check each
    // stylesheet the game actually loaded, independent of the shared chunk name.
    const styles = await page.evaluate(() => [...document.styleSheets].flatMap(sheet =>
      sheet.href ? [new URL(sheet.href).pathname] : []))
    if (!styles.length || styles.some(path => !paths.includes(path))) throw Error('Missing cached stylesheet '+styles)
    if (paths.some(path => /\/device-test-/.test(path))) throw Error('Unused device test downloaded')
    for (const pattern of [/\/main-.*\.js$/, /\/rapier-.*\.js$/, /\/rapier_wasm2d_bg-.*\.wasm$/, /\/start-.*\.mp3$/]) {
      if (!paths.some(p => pattern.test(p))) throw new Error('Missing cached resource ' + pattern + ': ' + paths.join(', '))
    }
    if (paths.filter(p => p.endsWith('.mp3')).length !== 1) throw new Error('Unused voice files downloaded')
    // A second document must use the active worker. Disable the network after it opens
    // and request the exact assets again to distinguish stored responses from a worker network pass-through.
    await page.reload()
    await button('Aloita harjoitus').waitFor()
    await context.setOffline(true)
    const reused = await page.evaluate(async paths => {
      const sizes = []
      for (const path of paths) {
        const response = await fetch(path).catch(error => { throw new Error('Cache miss for ' + path + ': ' + error.message) })
        if (!response.ok) throw new Error('Cached request failed: ' + path)
        sizes.push((await response.arrayBuffer()).byteLength)
      }
      return sizes
    }, paths)
    if (reused.some(size => !size)) throw new Error('Empty cached resource')
    await button('Aloita harjoitus').click()
    await button('Pidä tauko').waitFor()
    return { firstDrive, cachedAssets: paths.length, reusedBytes: reused.reduce((a, b) => a + b, 0), retries: 2 }
  } finally { await context.close() }
}
