// Exercise the production WASM chunk and its cold-load and retry paths.
async root => {
  const context = await root.context().browser().newContext({ serviceWorkers: 'block' })
  try {
    let chunks = 0
    await context.route('**/assets/rapier-*.js', route => {
      chunks++
      return chunks === 1 ? route.abort('failed') : route.continue()
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    const exercise = page.getByLabel('Valitse harjoitus')
    if (chunks) throw new Error('Street start loaded course physics')
    await exercise.selectOption('course-steering')
    const retry = button('Yritä latausta uudelleen')
    await retry.waitFor()
    if (!await button('Aloita harjoitus').isDisabled()) throw new Error('Drive offered without physics')
    await retry.click()
    await button('Aloita harjoitus').click({ timeout: 10000 })
    const hit = async title => {
      await page.keyboard.down('ArrowDown')
      await page.keyboard.press('8')
      await page.locator('#gear').filter({ hasText: 'D' }).waitFor()
      await page.keyboard.up('ArrowDown')
      await page.keyboard.down('ArrowUp')
      await button('Katso uusinta').waitFor()
      await page.keyboard.up('ArrowUp')
      await page.locator('#rule-events').getByText(title, { exact: false }).first().waitFor()
      await button('Katso uusinta').click()
      await page.locator('#rule-events').getByRole('button', { name: new RegExp(title) }).click()
      const tick = Number(await page.locator('#timeline').inputValue())
      if (!tick || tick !== Number(await page.locator('#timeline').getAttribute('max'))) throw new Error('Replay contact tick mismatch')
      await button('Palaa palautteeseen').click()
      return tick
    }
    const cone = await hit('Osuma kartioon')
    await exercise.selectOption('koivula-practice')
    await button('Aloita harjoitus').click()
    const edge = await hit('Osuma radan reunaan')
    await page.reload()
    const before = chunks
    await button('Edistyminen').click()
    await button('Katso tallennettu uusinta').click()
    await button('Palaa edistymiseen').waitFor()
    await page.locator('#rule-events').getByRole('button', { name: /Osuma radan reunaan/ }).click()
    const archived = Number(await page.locator('#timeline').inputValue())
    if (chunks <= before || archived !== edge) throw new Error(JSON.stringify({ before, chunks, archived, edge, cone }))
    // The same inputs in a v1 archive must remain readable without downloading WASM.
    await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('ajovuoro')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction('drive-replays', 'readwrite')
          const request = tx.objectStore('drive-replays').openCursor()
          request.onsuccess = () => {
            const cursor = request.result
            if (cursor) { cursor.update({ ...cursor.value, version: 1 }); cursor.continue() }
          }
          tx.oncomplete = resolve
          tx.onabort = () => reject(tx.error)
        })
      } finally { db.close() }
    })
    await page.reload()
    const beforeLegacy = chunks
    await button('Edistyminen').click()
    await button('Katso tallennettu uusinta').click()
    await button('Palaa edistymiseen').waitFor()
    await page.locator('#rule-events').getByRole('button', { name: /Osuma radan reunaan/ }).click()
    if (chunks !== beforeLegacy || Number(await page.locator('#timeline').inputValue()) !== edge) throw new Error('Legacy replay regression')
    return { cone, edge, lazyLoad: true, retry: true, archivedContact: true, legacyArchive: true }
  } finally { await context.close() }
}
