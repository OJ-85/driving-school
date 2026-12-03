async root => {
  const ctx = await root.context().browser().newContext()
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
      window.sirenEvents = []
      for (const method of ['start','stop']) {
        const original = OscillatorNode.prototype[method]
        OscillatorNode.prototype[method] = function(...args) {
          if (this.type === 'triangle') window.sirenEvents.push(method)
          return original.apply(this,args)
        }
      }
    })
    const page = await ctx.newPage(), results = []
    for (const drive of ['safe','braking','contact']) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-emergency-crossing')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      if (drive === 'contact') {
        await page.getByRole('button',{name:'Asetukset',exact:true}).evaluate(el=>el.click())
        if (!await page.locator('#sound-driving').isVisible()) await page.locator('#settings').getByText('Ääni',{exact:true}).evaluate(el=>el.click())
        await page.locator('#sound-driving').evaluate(el=>{ if (el.checked) el.click() })
        await page.getByRole('button',{name:'Sulje',exact:true}).evaluate(el=>el.click())
      }
      await page.locator('#primary').focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(()=>document.getElementById('primary').textContent.includes('tauko'),null,{polling:25})
      await page.evaluate(drive => {
        const get = id => document.getElementById(id)
        const key = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        let warning = false
        for (let t=0;t<1400 && get('review').hidden;t++) {
          const wait = drive === 'safe' && t < 320
          key('ArrowDown', wait)
          key('ArrowUp', !wait && (drive !== 'contact' || t < 95 || t > 280))
          window.advance()
          warning ||= get('description').textContent.includes('Hälytysääni ja sinivalot')
        }
        key('ArrowDown',false)
        key('ArrowUp',false)
        if (!warning || get('review').hidden) throw Error('Missing emergency warning or feedback')
        if ((drive === 'safe') !== (get('feedback-title').textContent === 'Risteyksen ylitys onnistui')) throw Error(get('feedback-title').textContent)
        if (window.sirenEvents.join() !== (drive === 'contact' ? '' : 'start,stop')) throw Error('Live siren: '+window.sirenEvents)
        get('review').click()
      },drive)
      if (drive === 'safe') {
        const select = page.locator('#observations')
        const clear = await select.locator('option').filter({hasText:'Ambulanssi ohitti ajolinjan'}).getAttribute('value')
        await select.selectOption(clear)
        if (await page.locator('#timeline').inputValue() !== clear) throw Error('Wrong clearance frame')
        const play = page.getByRole('button',{name:'Toista',exact:true})
        await play.evaluate(el=>el.click())
        await page.evaluate(()=>window.advance())
        await page.getByRole('button',{name:'Pysäytä',exact:true}).evaluate(el=>el.click())
        if (await page.evaluate(()=>window.sirenEvents.join()) !== 'start,stop,start,stop') throw Error('Replay siren did not follow playback')
        results.push({drive,clear})
      } else {
        const label = drive === 'contact' ? 'Osuma ambulanssiin' : 'Ambulanssi joutui jarruttamaan'
        await page.locator('#rule-events').getByRole('button',{name:new RegExp(label)}).evaluate(el=>el.click())
        const timeline = page.locator('#timeline'), tick = Number(await timeline.inputValue())
        if (!tick || (drive === 'contact') !== (tick === Number(await timeline.getAttribute('max')))) throw Error('Incorrect '+label+' frame')
        results.push({drive,tick})
      }
    }
    return results
  } finally { await ctx.close() }
}
