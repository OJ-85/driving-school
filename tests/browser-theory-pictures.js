// Decode the production catalog, then complete a picture question after its image request fails.
async root => {
  const catalog = await root.evaluate(async () => {
    const worker = await (await fetch('game-cache.js')).text()
    const manifest = JSON.parse(worker.split('\n')[0].replace('const build = ',''))
    const pictures = manifest.files.filter(file => file.endsWith('.webp') && file.includes('/kuva-'))
    const names = new Set(pictures.map(file=>file.replace(/-[\w-]{8}\.webp$/,'')))
    const originals = [...names].filter(name=>!/-(sv|en)$/.test(name))
    const translated = originals.filter(name=>names.has(name+'-sv') && names.has(name+'-en'))
    if (originals.length < 500 || translated.length < 478 || originals.length+2*translated.length !== pictures.length)
      throw Error('Incomplete picture catalog: '+JSON.stringify({originals:originals.length,translated:translated.length,files:pictures.length}))
    const inspections = pictures.filter(file=>file.includes('/kuva-inspection-'))
    if (inspections.length < 16) throw Error('Missing inspection close-ups')
    // Bound the number of uncompressed frames kept in flight.
    async function decode(file) {
      const image = new Image()
      image.src = file
      try { await image.decode() } catch { throw Error('Cannot decode '+file) }
      const expected = file.includes('/kuva-inspection-') ? '900x510' : '800x600'
      const size = image.naturalWidth+'x'+image.naturalHeight
      if (size !== expected) throw Error(file+' is '+size+', expected '+expected)
    }
    for (let i=0;i<pictures.length;i+=4) await Promise.all(pictures.slice(i,i+4).map(decode))
    return {decoded:pictures.length,originals:originals.length,translated:translated.length,inspections:inspections.length}
  })
  // Keep the failure case isolated from the images the catalog just cached.
  const ctx = await root.context().browser().newContext({serviceWorkers:'block', viewport:{width:390,height:844}})
  try {
    const page = await ctx.newPage()
    await page.goto(root.url())
    let blocked = 0
    await page.route('**/kuva-*.webp', route => { blocked++; return route.abort() })
    await page.locator('#open-theory').click()
    for (let i=0; i<6; i++) {
      await page.locator('#theory-form').waitFor()
      const isPicture = (await page.locator('#theory-counter').innerText()).startsWith('Liikennetilannekuva')
      if (isPicture) {
        await page.locator('#theory-description[open]').waitFor()
        if (!blocked || (await page.locator('#theory-description p').innerText()).length < 20 ||
          !(await page.locator('#theory-media-status').innerText()).includes('Kuvan lataaminen epäonnistui') ||
          await page.locator('#theory-picture img').count()) throw Error('Missing picture fallback')
      }
      await page.locator('#theory-answers input').first().check()
      await page.locator('#theory-submit').click()
      if (isPicture) {
        await page.locator('#theory-verdict').waitFor()
        return {...catalog, answeredWithDescription:true}
      }
      await page.locator('#theory-next').click()
    }
    throw Error('Missing picture question')
  } finally { await ctx.close() }
}
