// The Helsinki 3D map layers are an optional offline part, offered with their size once the game is saved (B-83).
async root => {
  const context = await root.context().browser().newContext()
  context.setDefaultTimeout(15000)
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.locator('#open-settings').click()
    await page.locator('#settings-language').selectOption('en')
    await page.locator('#offline-panel summary').click()
    await page.waitForFunction(() => !document.getElementById('offline-save').disabled)
    const helsinki = page.locator('#offline-helsinki'), status = page.locator('#offline-helsinki-status')
    if (await helsinki.isVisible()) throw Error('Helsinki maps offered before the game is saved')
    const layers = await page.evaluate(async () => {
      const worker = await fetch('game-cache.js').then(response => response.text())
      const {files} = JSON.parse(worker.split('\n')[0].replace('const build = ',''))
      return {lansisatama: files.find(file => /^assets\/lansisatama-v\d+-[\w-]{8}\.js$/.test(file)),
        network: files.find(file => /^assets\/kamppi-v\d+-[\w-]{8}\.js$/.test(file))}
    })
    if (!layers.lansisatama || !layers.network) throw Error('Helsinki data chunks not found: ' + JSON.stringify(layers))
    const cached = file => page.evaluate(async file => {
      const base = new URL('.', location.href)
      return !!await (await caches.open('ajovuoro-offline:' + base)).match(new URL(file, base).href)
    }, file)
    await page.locator('#offline-save').click()
    await page.locator('#offline-status').filter({hasText:'ready to play offline'}).waitFor({timeout:90000})
    // The street network is part of the game; the 3D layers wait for their own button.
    if (!await cached(layers.network)) throw Error('Kamppi street network missing from the base package')
    if (await cached(layers.lansisatama)) throw Error('Helsinki 3D layers saved without being asked')
    await status.filter({hasText:/Optional, about [\d.]+ MB/}).waitFor()
    const offered = await status.innerText()
    // Offline without the layers, the Kamppi street map still opens and its 3D view says what it needs.
    await context.setOffline(true)
    await page.keyboard.press('Escape')
    if (!await page.locator('#tools-menu').evaluate(el => el.open)) await page.locator('#tools-summary').click()
    await page.locator('#open-kamppi-map').click()
    await page.locator('#kamppi-info').filter({hasText:'Mannerheimintie'}).waitFor()
    await page.locator('#kamppi-view').click()
    await page.locator('#kamppi-info').filter({hasText:'Offline it needs the Helsinki 3D maps'}).waitFor()
    if (!await page.locator('#kamppi-drawing').isVisible()) throw Error('Street map hidden after the 3D view failed')
    await page.keyboard.press('Escape')
    await context.setOffline(false)
    await page.locator('#open-settings').click()
    if (!await page.locator('#offline-panel').evaluate(el => el.open)) await page.locator('#offline-panel summary').click()
    await status.filter({hasText:/Optional, about/}).waitFor()
    await helsinki.click()
    await status.filter({hasText:'available offline'}).waitFor({timeout:90000})
    if (await helsinki.innerText() !== 'Helsinki 3D maps downloaded' || !await helsinki.isDisabled()) throw Error('Helsinki button did not settle')
    if (!await cached(layers.lansisatama)) throw Error('Helsinki 3D layers not saved')
    // A reopened panel keeps both parts.
    await page.locator('#offline-panel summary').click()
    await page.locator('#offline-panel summary').click()
    await status.filter({hasText:'available offline'}).waitFor()
    await page.locator('#offline-status').filter({hasText:'ready to play offline'}).waitFor()
    return {offered, saved:true}
  } finally { await context.close() }
}
