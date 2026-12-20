async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    const result = []
    for (const drive of ['safe','braking','contact']) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-tram-crossing')
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(drive => {
        const get = id => document.getElementById(id)
        const key = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        get('primary').click()
        window.advanceFrame()
        for (let t=0;t<1400 && get('review').hidden;t++) {
          const wait = drive === 'safe' && t < 600
          key('ArrowLeft',t<8)
          key('ArrowRight',t>=8 && t<16)
          key('ArrowDown', wait)
          key('ArrowUp', !wait && (drive!=='safe' || Number(get('speed').textContent)<28) && (drive !== 'contact' || t < 100 || t > 280))
          window.advanceFrame()
        }
        key('ArrowUp',false)
        key('ArrowDown',false)
        if (get('review').hidden) throw Error('Drive did not reach feedback')
        if ((drive === 'safe') !== (get('feedback-title').textContent === 'Risteyksen ylitys onnistui')) throw Error(get('feedback-title').textContent)
        get('review').click()
      },drive)
      if (drive === 'safe') {
        const select = page.locator('#observations')
        const clear = Number(await select.locator('option').filter({hasText:'Raitiovaunun perä ohitti ajolinjan'}).getAttribute('value'))
        const stop = Number(await select.locator('option').filter({hasText:'Raitiovaunu pysähtyi pysäkille'}).getAttribute('value'))
        await select.selectOption(String(stop))
        if (clear <= 0 || clear >= stop || await page.locator('#timeline').inputValue() !== String(stop)) throw Error('Incorrect tram stop marker')
        result.push({clear,stop})
      } else {
        const label = drive === 'contact' ? 'Osuma raitiovaunuun' : 'Raitiovaunu joutui jarruttamaan'
        await page.locator('#rule-events').getByRole('button',{name:new RegExp(label)}).evaluate(button => button.click())
        const timeline = page.locator('#timeline'), tick = Number(await timeline.inputValue())
        if (!tick || (drive === 'contact') !== (tick === Number(await timeline.getAttribute('max')))) throw Error('Incorrect '+label+' frame')
        await page.evaluate(()=>window.advanceFrame())
        const key=drive==='contact'?'impact':'forced-brake'
        if(await page.locator('#junction-guide [data-moment="'+key+'"]').getAttribute('aria-current')!=='time' ||
          !(await page.locator('#junction-phase').textContent()).includes(label) ||
          await page.locator('#priority-vehicle-body').getAttribute('stroke')!=='#ff755a') throw Error('Wrong tram intervention')
        if(drive==='contact' && !(await page.locator('#shared-reading').textContent()).includes('0 cm')) throw Error('Non-zero impact gap')
        result.push({label,tick})
      }
    }
    return result
  } finally { await context.close() }
}
