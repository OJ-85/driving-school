async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let callbacks = [], time = 0
      window.requestAnimationFrame = fn => callbacks.push(fn)
      window.advance = () => {
        time += 1000/60 + 0.000001
        const work = callbacks
        callbacks = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (/shader error|VALIDATE_STATUS/i.test(m.text())) errors.push(m.text()) })
    await page.goto(root.url())
    const pick = page.getByLabel('Valitse harjoitus')
    const click = id => page.locator('#'+id).evaluate(b => b.click())
    const start = async id => {
      await pick.selectOption(id)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.evaluate(() => window.advance())
    }
    const sample = () => page.evaluate(() => {
      window.advance()
      const canvas = document.querySelector('.viewport > canvas')
      const frame = document.createElement('canvas')
      frame.width = 120
      frame.height = 80
      const g = frame.getContext('2d')
      g.drawImage(canvas,0,0,120,80)
      const center = Array.from(g.getImageData(63,20,1,1).data).slice(0,3)
      const upper = g.getImageData(0,0,120,23).data
      const clearSky = [233,202,158]
      let clearPixels = 0
      for (let i=0; i<upper.length; i+=4) {
        if (clearSky.every((v,c) => Math.abs(upper[i+c]-v) <= 1)) clearPixels++
      }
      // The crop spans the sky, pedestrian and crossing, clear of the mirrors.
      const bytes = g.getImageData(44,23,34,32).data
      let hash = 0
      for (const byte of bytes) hash = Math.imul(hash,31)+byte | 0
      return {center,clearPixels,hash}
    })
    await start('koivula-pedestrian')
    const day = await sample()
    await page.keyboard.press('Escape')
    await click('leave')
    await start('koivula-pedestrian-low-sun')
    if (!(await page.locator('#conditions').innerText()).includes('matala aurinko')) throw Error('Missing low-sun briefing')
    await page.keyboard.down('ArrowLeft')
    const side = await sample()
    await page.keyboard.up('ArrowLeft')
    const front = await sample()
    if (side.clearPixels < 40 || front.center[1] < 212 || front.center[2] < 168)
      throw Error('Expected clear sky to the side and glare ahead: '+JSON.stringify({front,side}))
    await page.keyboard.down('ArrowUp')
    await page.evaluate(() => {
      for (let i=0; i<550 && document.getElementById('review').hidden; i++) window.advance()
    })
    await page.keyboard.up('ArrowUp')
    await click('review')
    const verify = async () => {
      if (!(await page.locator('#conditions').innerText()).includes('matala aurinko')) throw Error('Lost sun conditions')
      if (await page.locator('#camera').textContent() === 'Vaihda ohjaamoon') await click('camera')
      const left = page.locator('#observations option').filter({hasText:'Vasemmalle'})
      const tick = Number(await left.getAttribute('value'))
      await page.locator('#observations').selectOption(String(tick))
      if ((await sample()).hash !== side.hash) throw Error('Side view differs from the original')
      await page.locator('#timeline').evaluate((slider,value) => {
        slider.value = String(value)
        slider.dispatchEvent(new Event('input',{bubbles:true}))
      },tick+1)
      if ((await sample()).hash !== front.hash) throw Error('Forward glare differs from the original')
      await page.getByRole('button',{name:/Osuma jalankulkijaan/}).evaluate(b => b.click())
      return Number(await page.locator('#timeline').inputValue())
    }
    const contact = await verify()
    await page.reload()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    if (!contact || await verify() !== contact) throw Error('Archived contact tick changed')
    // Repeat the sequence on this renderer to catch leaking light direction or glare in a dry daytime drive.
    await page.reload()
    await start('koivula-pedestrian-low-sun')
    await page.keyboard.press('Escape')
    await click('leave')
    await start('koivula-pedestrian')
    if ((await sample()).hash !== day.hash) throw Error('Daytime lighting was not restored')
    if (errors.length) throw Error(errors.join('\n'))
    return {frontSky:front.center,clearSideSkyPixels:side.clearPixels,contactTick:contact,replayMatched:true,dayRestored:true}
  } finally { await ctx.close() }
}
