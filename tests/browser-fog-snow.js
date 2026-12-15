async root => {
  // Isolate precipitation from real-time camera easing between simulated frames.
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'})
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = (ticks=1) => {
        time += ticks*(1000/60+0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror',err => errors.push(err.message))
    await page.goto(root.url())
    const click = id => page.locator('#'+id).evaluate(b=>b.click())
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await click('open-settings')
    await page.locator('#graphics-quality').selectOption('standard')
    await page.getByRole('button',{name:'Sulje',exact:true}).evaluate(b=>b.click())
    const start = async suffix => {
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-pedestrian')
      if (suffix) await page.locator('#exercise-condition').selectOption('koivula-pedestrian'+suffix)
      if (await page.locator('#exercise').inputValue() !== 'koivula-pedestrian'+suffix) throw Error('Condition did not select exercise')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.evaluate(()=>window.advance())
    }
    const sample = () => page.evaluate(() => {
      window.advance()
      const canvas = document.querySelector('.viewport > canvas')
      const capture = document.createElement('canvas')
      capture.width = 192
      capture.height = 120
      const g = capture.getContext('2d')
      g.drawImage(canvas,0,0,192,120)
      // The road's vanishing point and distant trees occupy the middle of the horizon.
      const pixels = g.getImageData(85,49,22,12).data
      const levels = []
      for (let i=0; i<pixels.length; i+=4) levels.push(pixels[i+1])
      levels.sort((a,b)=>a-b)
      const contrast = levels[Math.floor(levels.length*.9)]-levels[Math.floor(levels.length*.1)]
      // Sample the sky below the rear-view mirror and above the moving treetops.
      let hash = 0
      for (const byte of g.getImageData(49,12,85,20).data) hash = Math.imul(hash,31)+byte | 0
      return {contrast,hash}
    })
    await start('')
    const clear = await sample()
    const measurements = {}
    for (const [weather,label] of [['fog','sumu'],['snowfall','lumisade']]) {
      await page.reload()
      await start('-'+weather)
      const first = await sample()
      if (weather === 'fog' && first.contrast > clear.contrast*0.65)
        throw Error('Distant contrast in fog: '+first.contrast+', clear: '+clear.contrast)
      await page.keyboard.down('ArrowDown')
      await page.evaluate(()=>{for(let i=0;i<32;i++) window.advance(8)})
      if (await page.locator('#speed').innerText() !== '0') throw Error('Car must be stationary for precipitation comparison')
      await page.keyboard.down('ArrowLeft')
      await page.evaluate(()=>window.advance())
      await page.keyboard.up('ArrowLeft')
      // Compare the same two simulation ticks in the live drive and both replays.
      await page.evaluate(()=>{for(let i=0;i<12;i++) window.advance(8)})
      const before = await sample()
      await page.evaluate(()=>window.advance(8))
      const after = await sample()
      if ((before.hash !== after.hash) !== (weather === 'snowfall')) throw Error('Unexpected weather motion: '+weather)
      await page.keyboard.up('ArrowDown')
      await page.keyboard.down('ArrowUp')
      await page.evaluate(()=>{
        for(let i=0;i<160 && document.getElementById('review').hidden;i++) window.advance(8)
      })
      await page.keyboard.up('ArrowUp')
      await click('review')
      const verify = async () => {
        if (!(await page.locator('#conditions').innerText()).includes(label)) throw Error('Lost '+label)
        if (await page.locator('#camera').textContent() === 'Vaihda ohjaamoon') await click('camera')
        const marker = Number(await page.locator('#observations option').filter({hasText:'Vasemmalle'}).getAttribute('value'))
        for (const [offset,saved] of [[106,after],[97,before]]) {
          await page.locator('#timeline').evaluate((slider,i)=>{
            slider.value=String(i)
            slider.dispatchEvent(new Event('input',{bubbles:true}))
          },marker+offset)
          const actual = await sample()
          if (actual.hash !== saved.hash) throw Error(weather+' differs at tick '+(marker+offset)+': '+JSON.stringify({stage:await page.locator('#stage').innerText(),actual,saved}))
        }
      }
      await verify()
      await page.reload()
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      await click('open-history')
      await page.locator('#history-replay').waitFor()
      await click('history-replay')
      await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
      await verify()
      measurements[weather] = {distantContrast:first.contrast,flakesMoved:before.hash!==after.hash,archiveMatched:true}
    }
    if (errors.length) throw Error(errors.join('\n'))
    return {clearContrast:clear.contrast,...measurements}
  } finally { await ctx.close() }
}
