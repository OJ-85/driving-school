async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi:{names:['Hirvi','Peura','Poro'], dusk:'hämärä', pause:'Pidä tauko', space:'Välilyönti', success:'Turvallinen eläinkohtaaminen', collision:'Osuma eläimeen', spotted:' havaittu', brake:'Ensimmäinen jarrutus', moved:' lähti liikkeelle', cleared:' ohitti ajolinjan'},
    sv:{names:['Älgen','Hjorten','Renen'], dusk:'skymning', pause:'Pausa', space:'Mellanslag', success:'Säkert möte med djuret', collision:'Kollision med djuret', spotted:' upptäcktes', brake:'Första inbromsningen', moved:' började röra sig', cleared:' passerade körlinjen'},
    en:{names:['Moose','Deer','Reindeer'], dusk:'dusk', pause:'Pause', space:'Space', success:'Animal passed safely', collision:'Collision with the animal', spotted:' spotted', brake:'First braking input', moved:' started moving', cleared:' cleared the driving line'},
  }
  const copy = labels[language]
  const ctx = await root.context().browser().newContext({viewport:{width:390,height:700}})
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = ticks => {
        time += ticks*1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage(), results = []
    await page.goto(root.url())
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling:25})
    await page.locator('#settings-language').evaluate((select, lang) => { select.value = lang; select.dispatchEvent(new Event('change', {bubbles:true})) }, language)
    await page.locator('#binding-spotHazard').evaluate(select => { select.value = 'Space'; select.dispatchEvent(new Event('change',{bubbles:true})) })
    for (const [index,species] of ['moose','deer','reindeer'].entries()) {
      const name = copy.names[index]
      for (const safe of [true,false]) {
        if (results.length) await page.locator('#primary').evaluate(el=>el.click())
        await page.locator('#exercise').selectOption('metsatie-'+species)
        await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
        if (!(await page.locator('#conditions').textContent()).includes(copy.dusk)) throw Error('Expected dusk')
        await page.locator('#primary').evaluate(el=>el.click())
        await page.waitForFunction(pause=>document.getElementById('primary').textContent.includes(pause),copy.pause,{polling:25})
        if (!(await page.locator('#description').textContent()).includes('('+copy.space+')')) throw Error('Missing sighting key')
        const feedback = await page.evaluate(safe => {
          const key = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
          const get = id => document.getElementById(id)
          const gl=document.querySelector('canvas').getContext('webgl2')
          // Keep the first render and each control change at the original 60 Hz tick.
          for (let t=0,frame=0;t<2700 && get('review').hidden;frame++) {
            const wait = safe && t >= 150 && t < 900
            if (t===0 || t===150 || t===900) {
              key('ArrowDown', wait)
              key('ArrowUp', !wait)
            }
            if (t===145 || t===150) key('Space',t===145 && safe)
            const next=[5,145,150,900,2700].find(time=>time>t)
            const ticks=Math.min(8,next-t)
            window.advance(ticks)
            t+=ticks
            if(frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
          }
          key('ArrowDown',false)
          key('ArrowUp',false)
          if(gl.isContextLost()) throw Error('WebGL context lost in wildlife drive')
          if (get('review').hidden) throw Error('Drive failed to finish')
          const title = get('feedback-title').textContent
          get('review').click()
          return title
        },safe)
        if (feedback !== (safe ? copy.success : copy.collision)) throw Error(species+' '+feedback)
        const jump=async key=>{
          const button=page.locator('#junction-guide button[data-moment="'+key+'"]')
          await button.evaluate(node=>{node.click();window.advance(1)})
          if(await button.getAttribute('aria-current')!=='time') throw Error('Wrong marker '+key)
          return page.locator('#timeline').inputValue()
        }
        const path=id=>page.locator('#'+id).getAttribute('d')
        if (safe) {
          const seen=await jump('spotted')
          const brake=await page.locator('#junction-guide button[data-moment^="brake-"]').first().getAttribute('data-moment')
          const braking=await jump(brake)
          if(!await path('night-brake') || await path('night-oncoming')) throw Error('Missing brake or unexpected traffic')
          const moved=await jump('moved')
          if(!await path('trace-traffic-future') || await path('night-brake')==='') throw Error('Missing animal movement or braking')
          if(process.env.NIGHT_SCREENSHOTS && species==='moose') {
            await page.locator('#junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
            await page.screenshot({path:'output/night-'+species+'.png'})
          }
          const cleared=await jump('cleared')
          const ticks=[seen,braking,moved,cleared]
          const observations = page.locator('#observations')
          for (const label of [name+copy.spotted,copy.brake,name+copy.moved,name+copy.cleared]) {
            const tick = await observations.locator('option').filter({hasText:label}).getAttribute('value')
            await observations.selectOption(tick)
            if (await page.locator('#timeline').inputValue() !== tick || ticks.shift()!==tick) throw Error(label)
          }
        } else {
          await page.locator('#rule-events').getByRole('button',{name:copy.collision}).evaluate(el=>el.click())
          const timeline = page.locator('#timeline')
          const end=await timeline.getAttribute('max')
          if (await timeline.inputValue()!==end || await jump('animalContact')!==end || await jump('animalMissed')!==end ||
            await path('trace-player-future') || await path('trace-traffic-future')) throw Error('Collision frame')
        }
        await page.locator('#history-save-status').waitFor({state:'hidden'})
        results.push([species,feedback])
      }
    }
    const alternate = language === 'sv' ? 'en' : 'sv'
    await page.reload()
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'), null, {polling:25})
    await page.locator('#settings-language').evaluate((select, lang) => { select.value = lang; select.dispatchEvent(new Event('change', {bubbles:true})) }, alternate)
    await page.locator('#open-history').evaluate(el => el.click())
    const event = page.locator('#saved-events li').filter({hasText:labels[alternate].collision}).getByRole('button')
    await event.evaluate(el => el.click())
    const timeline = page.locator('#timeline')
    await timeline.waitFor()
    if (await timeline.inputValue() !== await timeline.getAttribute('max')) throw Error('Saved collision frame')
    if (await page.locator('#feedback-title').textContent() !== labels[alternate].collision) throw Error('Saved collision language')
    if(await page.locator('#junction-guide').getAttribute('lang')!==alternate ||
      !(await page.locator('#junction-guide [data-moment="animalContact"]').innerText()).includes(labels[alternate].collision))
      throw Error('Saved collision guide language')
    return results
  } finally { await ctx.close() }
}
