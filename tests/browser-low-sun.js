async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'no-preference'})
  try {
    await ctx.addInitScript(() => {
      let callbacks = [], time = 1000
      performance.now = () => time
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
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await ready()
    const pick = page.getByLabel('Valitse harjoitus')
    const click = id => page.locator('#'+id).evaluate(b => b.click())
    // Both E1 sign textures are inside the measured crop. Wait for the renderer's
    // image loader before comparing a cold scene with an already loaded one.
    const signsReady = () => page.waitForFunction(()=>document.querySelector('.viewport > canvas').ariaBusy!=='true',null,{polling:25})
    const start = async id => {
      await pick.selectOption(id)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.evaluate(() => window.advance())
      await signsReady()
    }
    const sample = () => page.evaluate(() => {
      window.advance()
      const canvas = document.querySelector('.viewport > canvas')
      const frame = document.createElement('canvas')
      frame.width = 120
      frame.height = 80
      const g = frame.getContext('2d')
      g.drawImage(canvas,0,0,120,80)
      // Measure the warm veil around the sun, independently of the sky gradient.
      const patch = g.getImageData(58,27,10,9).data
      let warm = 0
      for (let i=0; i<patch.length; i+=4)
        if (patch[i]>210 && patch[i+1]>185 && patch[i]>patch[i+2]+15) warm++
      // The crop spans the sky, pedestrian and crossing, clear of the mirrors.
      const bytes = g.getImageData(44,23,34,32).data
      return {warm,pixels:Array.from(bytes)}
    })
    // Allow isolated antialiasing differences when the graphics pipeline changes views.
    function compare(actual,expected,label) {
      let changed=0
      for (let i=0;i<actual.pixels.length;i+=4) {
        if ([0,1,2].some(c=>Math.abs(actual.pixels[i+c]-expected.pixels[i+c])>2)) changed++
      }
      if (changed>3 || Math.abs(actual.warm-expected.warm)>2)
        throw Error(label+' differed in '+changed+' pixels, glare '+actual.warm+' vs '+expected.warm)
    }
    const settle = () => page.evaluate(()=>{for(let i=0;i<29;i++)window.advance()})
    await start('koivula-pedestrian')
    await settle()
    const day = await sample()
    await page.keyboard.press('Escape')
    await click('leave')
    await start('koivula-pedestrian-low-sun')
    if (!(await page.locator('#conditions').innerText()).includes('matala aurinko')) throw Error('Missing low-sun briefing')
    await page.keyboard.down('ArrowLeft')
    // Let the turn settle in live driving. Seek directly to the same frames in replay.
    await settle()
    const side = await sample()
    await page.keyboard.up('ArrowLeft')
    await settle()
    const front = await sample()
    if (front.warm<50 || side.warm>10 || day.warm>10)
      throw Error('Expected glare only when facing the low sun: '+[day.warm,front.warm,side.warm])
    await page.keyboard.down('ArrowUp')
    await page.evaluate(() => {
      for (let i=0; i<550 && document.getElementById('review').hidden; i++) window.advance()
    })
    await page.keyboard.up('ArrowUp')
    await click('review')
    const verify = async () => {
      if (!(await page.locator('#conditions').innerText()).includes('matala aurinko')) throw Error('Lost sun conditions')
      if (await page.locator('#camera').textContent() === 'Vaihda ohjaamoon') await click('camera')
      await page.evaluate(()=>window.advance())
      await signsReady()
      const left = page.locator('#observations option').filter({hasText:'Vasemmalle'})
      const tick = Number(await left.getAttribute('value'))
      await page.locator('#observations').selectOption(String(tick))
      const glance = await sample()
      const seek = async offset => {
        await page.locator('#timeline').evaluate((slider,value) => {
          slider.value = String(value)
          slider.dispatchEvent(new Event('input',{bubbles:true}))
        },tick+offset)
        return sample()
      }
      for (const [offset,expected] of [[59,front],[29,side],[0,glance],[59,front]]) {
        const actual=await seek(offset)
        compare(actual,expected,'Paused view at tick '+(tick+offset))
        if (process.env.SUN_SHOTS && offset!==0) await page.screenshot({path:'output/sun-replay-'+offset+'.png'})
      }
      await page.locator('#rule-events').getByRole('button',{name:/Osuma jalankulkijaan/}).evaluate(b => b.click())
      return Number(await page.locator('#timeline').inputValue())
    }
    const contact = await verify()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    if (!contact || await verify() !== contact) throw Error('Archived contact tick changed')
    // Repeat the sequence on this renderer to catch leaking light direction or glare in a dry daytime drive.
    await page.reload()
    await ready()
    await start('koivula-pedestrian-low-sun')
    await page.keyboard.press('Escape')
    await click('leave')
    await start('koivula-pedestrian')
    await settle()
    compare(await sample(),day,'Restored daytime lighting')
    if (errors.length) throw Error(errors.join('\n'))
    return {day:day.warm,front:front.warm,side:side.warm,contactTick:contact,replayMatched:true,dayRestored:true}
  } finally { await ctx.close() }
}
