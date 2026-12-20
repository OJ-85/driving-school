async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.rainFrames = count => {
        for (let i=0; i<count; i++) {
          const callbacks = pending
          pending = []
          time += 1000/60 + 0.000001
          callbacks.forEach(fn => fn(time))
        }
      }
    })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror',err => errors.push(err.message))
    page.on('console',msg => { if (/shader error|VALIDATE_STATUS/i.test(msg.text())) errors.push(msg.text()) })
    await page.goto(root.url())
    const language = await root.evaluate(() => new URL(location.href).searchParams.get('checkLanguage') || 'fi')
    const labels = {fi:['Pyyhkimet päällä','Pyyhkimet pois'],sv:['Torkare på','Torkare av'],en:['Wipers on','Wipers off']}[language]
    const pick = page.locator('#exercise')
    const frames = count => page.evaluate(count => window.rainFrames(count), count)
    const click = id => page.locator('#'+id).evaluate(button => button.click())
    const start = async () => {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await frames(1)
      await page.locator('#mirrors').waitFor()
    }
    const scene = async () => {
      const area = await page.locator('.viewport > canvas').boundingBox()
      return page.screenshot({clip:{x:Math.round(area.x+area.width*0.39),y:Math.round(area.y+area.height*0.30),
        width:Math.round(area.width*0.22),height:Math.round(area.height*0.35)}})
    }
    const status = () => page.locator('#wiper-state').innerText()
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await click('open-settings')
    await page.locator('#settings-language').evaluate((select,value)=>{
      select.value=value
      select.dispatchEvent(new Event('change',{bubbles:true}))
    },language)
    await page.locator('#settings form[method="dialog"] button').evaluate(b=>b.click())
    await pick.selectOption('koivula-rain-yield')
    if (!(await page.locator('#conditions').innerText()).includes({fi:'vesisade',sv:'regn',en:'rain'}[language])) throw Error('Dry junction briefing')
    await page.locator('#traffic-density').selectOption('busy')
    await start()
    const cue = () => page.locator('#description').innerText()
    const [wipe,scan,watch] = {
      fi:['Kytke pyyhkimet päälle (V)','Tarkista sivukadut','Valitse riittävän pitkä väli'],
      sv:['Slå på vindrutetorkarna (V)','Kontrollera sidogatorna','Välj en tillräckligt stor lucka'],
      en:['Switch on the wipers (V)','Check both side streets','Choose a gap long enough to cross'],
    }[language]
    if (!(await cue()).includes(wipe)) throw Error('Missing wiper prompt: '+await cue())
    await page.keyboard.press('v')
    await frames(2)
    if (await status() !== labels[0] || await page.locator('#wiper-state').getAttribute('lang')!==language) throw Error('Wrong junction wiper state or language')
    if (!(await cue()).includes(scan)) throw Error('Missing scan prompt: '+await cue())
    await page.keyboard.down('ArrowLeft')
    await frames(3)
    await page.keyboard.up('ArrowLeft')
    if (!(await cue()).includes('(→)') || (await cue()).includes('←')) throw Error('Expected only the unchecked direction: '+await cue())
    await page.keyboard.down('ArrowRight')
    await frames(3)
    await page.keyboard.up('ArrowRight')
    if (!(await cue()).includes(watch)) throw Error('Missing moving traffic prompt: '+await cue())
    await page.reload()
    await pick.selectOption('course-braking-wet')
    let baseline, swept
    for (const active of [false,true]) {
      await start()
      if (active) await page.keyboard.press('v')
      await frames(32)
      if (active) await page.keyboard.press('v')
      await frames(1)
      if (await status() !== labels[1]) throw Error('Switch-off was lost')
      if (active) swept = await scene()
      else baseline = await scene()
      await page.keyboard.down('ArrowDown')
      await frames(160)
      await page.keyboard.up('ArrowDown')
      await page.locator('#review').waitFor()
    }
    if (swept.equals(baseline)) throw Error('Wipers did not change the windshield at the same tick')
    await click('review')
    const verify = async () => {
      const log = page.getByLabel({fi:'Katsehavainnot ja pyyhkimet',sv:'Observationer och vindrutetorkare',en:'Observations and wipers'}[language])
      await log.waitFor()
      const off = log.locator('option').filter({hasText:labels[1]})
      if (await log.locator('option').filter({hasText:language==='fi'?'Pyyhkimet päälle':labels[0]}).count() !== 1) throw Error('Missing start: '+await page.locator('#observations').innerHTML()+'; screen: '+await page.locator('#stage').innerText())
      await log.selectOption(await off.getAttribute('value'))
      await frames(1)
      if (await page.locator('#mirrors').isHidden()) await click('camera')
      await frames(1)
      if (await status() !== labels[1] || await page.locator('#wiper-state').getAttribute('lang')!==language) throw Error('Wrong replay wiper state or language')
      if (!(await scene()).equals(swept)) throw Error('Replay windshield differs from the original')
    }
    await verify()
    await page.reload()
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await verify()
    await page.reload()
    await pick.selectOption('course-braking-dry')
    await start()
    if (await page.locator('#wiper-state').isVisible()) throw Error('Wipers shown on a dry run')
    if (errors.length) throw Error(errors.join('\n'))
    return {junction:true,wetBraking:true,windshieldChanged:true,liveAndArchivedReplayMatched:true,dryControlsHidden:true}
  } finally { await ctx.close() }
}
