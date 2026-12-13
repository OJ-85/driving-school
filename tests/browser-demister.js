async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = (ticks=1) => {
        time += ticks*(1000/60+.000001)
        const work = pending
        pending = []
        work.forEach(fn=>fn(time))
      }
    })
    const page = await ctx.newPage()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const frames = (n,ticks=8) => page.evaluate(([n,ticks])=>{for(let i=0;i<n;i++) window.advance(ticks)},[n,ticks])
    const click = id => page.locator('#'+id).evaluate(el=>el.click())
    const language = await root.evaluate(() => new URL(location.href).searchParams.get('checkLanguage') || 'fi')
    const labels = {
      fi:['Huurteenpoisto','Lasit huurussa','Tien reunat näkyvät','Lasit kirkkaat'],
      sv:['Avimning','Rutorna är immiga','Vägkanterna syns','Rutorna är klara'],
      en:['Demister','Windows misted','Road edges visible','Windows clear'],
    }[language]
    const button = page.getByRole('button',{name:labels[0],exact:true})
    const replay = {
      fi:['Havainnot ja huurteenpoisto','Huurteenpoisto päälle','Huurteenpoisto pois','Lasit huurtuivat','Vaihda ohjaamoon'],
      sv:['Observationer och avimning','Avimning på','Avimning av','Rutorna immade igen','Visa från förarplatsen'],
      en:['Observations and demisting','Demister on','Demister off','Windows misted up','Switch to driver view'],
    }[language]
    const glass = page.locator('#glass-state')
    const sample = () => page.evaluate(() => {
      const timeline=document.getElementById('timeline')
      if (!document.getElementById('replay-tools').hidden) timeline.dispatchEvent(new Event('input',{bubbles:true}))
      window.advance()
      const copy = document.createElement('canvas')
      copy.width=192; copy.height=120
      const g = copy.getContext('2d')
      g.drawImage(document.querySelector('.viewport > canvas'),0,0,192,120)
      const pixels = g.getImageData(68,39,55,33).data
      const levels = []
      for(let i=0;i<pixels.length;i+=4) levels.push(pixels[i+1])
      levels.sort((a,b)=>a-b)
      return levels[Math.floor(levels.length*.9)]-levels[Math.floor(levels.length*.1)]
    })
    await page.goto(root.url())
    await ready()
    await click('open-settings')
    await page.locator('#graphics-quality').selectOption('standard')
    await page.locator('#settings-language').evaluate((select,value)=>{
      select.value=value
      select.dispatchEvent(new Event('change',{bubbles:true}))
    },language)
    await page.locator('#settings form[method="dialog"] button').evaluate(b=>b.click())
    await page.locator('#exercise').selectOption('koivula-pedestrian-cold-start')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await frames(2)
    const sideContrast = async () => {
      await page.keyboard.down('ArrowLeft')
      const contrast = await sample()
      await page.keyboard.up('ArrowLeft')
      return contrast
    }
    if (await glass.getAttribute('lang')!==language || await button.getAttribute('lang')!==language) throw Error('Wrong instrument language')
    const misted = await sample()
    const mistedSide = await sideContrast()
    await page.keyboard.press('u')
    await frames(15)
    await page.keyboard.press('Escape')
    await frames(48)
    if (await glass.textContent()!==labels[1] || !await button.isDisabled()) throw Error('Paused glass advanced')
    await page.getByRole('button',{name:{fi:'Jatka ajoa',sv:'Fortsätt köra',en:'Resume driving'}[language],exact:true}).evaluate(b=>b.click())
    await frames(20)
    if (await glass.textContent()!==labels[2]) throw Error('Missing partial visibility reading')
    await frames(27)
    const clear = await sample()
    const clearSide = await sideContrast()
    if (clearSide <= mistedSide*3) throw Error('Side window contrast: '+JSON.stringify({clearSide,mistedSide}))
    if (clear <= misted*3 || await glass.textContent()!==labels[3]) throw Error('Driver contrast: '+JSON.stringify({clear,misted}))
    await button.evaluate(b=>b.click())
    await frames(1,1)
    const atSwitchOff = await glass.textContent()
    if (atSwitchOff!==labels[2]) throw Error('Missing first moisture reading after switch-off')
    await frames(48)
    if (await glass.textContent()!==labels[1]) throw Error('Glass did not mist again')
    await page.keyboard.press('u')
    await frames(24)
    await page.keyboard.down('ArrowUp')
    await frames(135)
    await page.keyboard.up('ArrowUp')
    await click('review')
    const verify = async () => {
      const log = page.getByLabel(replay[0])
      const at = label => log.locator('option').filter({hasText:label}).first().getAttribute('value')
      const on = Number(await at(replay[1])), off = Number(await at(replay[2]))
      if (!on || off-on<360 || !await at(replay[3])) throw Error('Missing archived events')
      const seek = async tick => {
        await page.locator('#timeline').evaluate((slider,i)=>{
          slider.value=String(i)
          slider.dispatchEvent(new Event('input',{bubbles:true}))
        },tick)
        await frames(1)
      }
      if (await page.locator('#camera').textContent()===replay[4]) await click('camera')
      await seek(off)
      if (!await button.isDisabled() || await button.getAttribute('aria-pressed')!=='false') throw Error('Wrong replay switch')
      if (await glass.textContent()!==atSwitchOff) throw Error('Replay changed the switch-off reading')
      const clearReplay=await sample()
      await seek(on)
      if (await button.getAttribute('aria-pressed')!=='true') throw Error('Switch lost when rewinding')
      if (await glass.textContent()!==labels[1]) throw Error('Wrong misted replay reading')
      const mistedReplay=await sample()
      if (clearReplay <= mistedReplay*3) throw Error('Rewind failed to restore mist: '+JSON.stringify({on,off,misted,clear,mistedReplay,clearReplay,glass:await glass.textContent(),camera:await page.locator('#camera').textContent()}))
      return {on,off,mistedReplay,clearReplay}
    }
    const original = await verify()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    const archived = await verify()
    if (JSON.stringify(original)!==JSON.stringify(archived)) throw Error('Archive changed glass')
    return {misted,clear,mistedSide,clearSide,...archived}
  } finally { await ctx.close() }
}
