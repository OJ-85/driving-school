// Decode the production catalog, then complete a picture question after its image request fails.
async root => {
  const ctx = await root.context().browser().newContext({serviceWorkers:'block', viewport:{width:390,height:844}})
  try {
    const page = await ctx.newPage()
    await page.goto(root.url())
    const count = await page.evaluate(async () => {
      const worker = await (await fetch('game-cache.js')).text()
      const manifest = JSON.parse(worker.split('\n')[0].replace('const build = ',''))
      const pictures = manifest.files.filter(file => file.endsWith('.webp') && file.includes('/kuva-'))
      if (pictures.length < 50) throw Error('Missing production pictures')
      for (const file of pictures) {
        const image = new Image()
        image.src = file
        await image.decode()
        if (image.naturalWidth !== 800 || image.naturalHeight !== 600) throw Error('Invalid image: '+file)
      }
      return pictures.length
    })
    await page.route('**/*.webp', route => route.abort())
    await page.locator('#open-theory').click()
    for (let i=0; i<6; i++) {
      await page.locator('#theory-form').waitFor()
      const isPicture = (await page.locator('#theory-counter').innerText()).startsWith('Liikennetilannekuva')
      if (isPicture) {
        await page.locator('#theory-description[open]').waitFor()
        if ((await page.locator('#theory-description p').innerText()).length < 20 ||
          !(await page.locator('#theory-media-status').innerText()).includes('Kuvan lataaminen epäonnistui') ||
          await page.locator('#theory-picture img').count()) throw Error('Missing picture fallback')
      }
      await page.locator('#theory-answers input').first().check()
      await page.locator('#theory-submit').click()
      if (isPicture) {
        await page.locator('#theory-verdict').waitFor()
        return {decoded:count, answeredWithDescription:true}
      }
      await page.locator('#theory-next').click()
    }
    throw Error('Missing picture question')
  } finally { await ctx.close() }
}
