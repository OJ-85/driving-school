async root => {
  const ctx = await root.context().browser().newContext()
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = () => {
        time += 5*1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage(), results = []
    for (const [species,name] of [['moose','Hirvi'],['deer','Peura'],['reindeer','Poro']]) {
      for (const safe of [true,false]) {
        await page.goto(root.url())
        await page.getByLabel('Valitse harjoitus').selectOption('metsatie-'+species)
        await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
        if (!(await page.locator('#conditions').textContent()).includes('hämärä')) throw Error('Expected dusk')
        await page.locator('#primary').evaluate(el=>el.click())
        await page.waitForFunction(()=>document.getElementById('primary').textContent.includes('tauko'),null,{polling:25})
        const feedback = await page.evaluate(safe => {
          const key = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
          const get = id => document.getElementById(id)
          for (let t=0;t<2700 && get('review').hidden;t+=5) {
            const wait = safe && t >= 150 && t < 900
            if (t===0 || t===150 || t===900) {
              key('ArrowDown', wait)
              key('ArrowUp', !wait)
            }
            if (t===145 || t===150) key('KeyF',t===145 && safe)
            window.advance()
          }
          key('ArrowDown',false)
          key('ArrowUp',false)
          if (get('review').hidden) throw Error('Drive failed to finish')
          const title = get('feedback-title').textContent
          get('review').click()
          return title
        },safe)
        if (feedback !== (safe ? 'Turvallinen eläinkohtaaminen' : 'Osuma eläimeen')) throw Error(species+' '+feedback)
        if (safe) {
          const observations = page.locator('#observations')
          for (const label of [name+' havaittu','Ensimmäinen jarrutus',name+' lähti liikkeelle',name+' ohitti ajolinjan']) {
            const tick = await observations.locator('option').filter({hasText:label}).getAttribute('value')
            await observations.selectOption(tick)
            if (await page.locator('#timeline').inputValue() !== tick) throw Error(label)
          }
        } else {
          await page.locator('#rule-events').getByRole('button',{name:/Osuma eläimeen/}).evaluate(el=>el.click())
          const timeline = page.locator('#timeline')
          if (await timeline.inputValue() !== await timeline.getAttribute('max')) throw Error('Collision frame')
        }
        results.push([species,feedback])
      }
    }
    return results
  } finally { await ctx.close() }
}
