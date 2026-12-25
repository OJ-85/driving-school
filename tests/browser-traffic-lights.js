async root => {
  const context = await root.context().browser().newContext({viewport:{width:1280,height:800}})
  // The drives run in real time: low graphics keeps the software renderer from slowing the simulation.
  await context.addInitScript(() => {
    if (!localStorage.getItem('ajovuoro.media')) localStorage.setItem('ajovuoro.media', JSON.stringify({version:1,graphics:'low'}))
  })
  try {
    const results = []
    for (const drive of ['red','amber','wait','speed']) {
      const page = await context.newPage()
      page.setDefaultTimeout(25000)
      await page.goto(root.url())
      const button = name => page.getByRole('button',{name,exact:true})
      const id = drive === 'amber' ? 'koivula-signals-amber' : 'koivula-signals-red'
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      await button('Aloita harjoitus').click()
      const cue = page.locator('#description')
      const wait = drive === 'wait' || drive === 'speed'
      if (wait) {
        await page.keyboard.down('ArrowDown')
        await cue.filter({hasText:'Punainen ja keltainen'}).waitFor()
        await cue.filter({hasText:'Vihreä'}).waitFor()
        await page.keyboard.up('ArrowDown')
      } else if (drive === 'amber') {
        await cue.filter({hasText:'Keltainen'}).waitFor()
      } else {
        await cue.filter({hasText:'Punainen'}).waitFor()
      }
      await page.keyboard.down('ArrowUp')
      if (drive === 'wait') {
        await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>=25)
        await page.keyboard.up('ArrowUp')
      }
      await button('Katso uusinta').waitFor()
      if (drive !== 'wait') await page.keyboard.up('ArrowUp')
      if (wait) {
        const clean = (await page.locator('#feedback-body').innerText()).includes('Noudatit oman ajosuuntasi liikennevaloa')
        if (clean !== (drive === 'wait')) throw Error('Unexpected outcome on green: '+await page.locator('#rule-events').innerText())
        await button('Katso uusinta').click()
        const moment = key => page.locator('#junction-guide [data-moment="'+key+'"]')
        await moment('signal-start').filter({hasText:'Liikkeellelähtö · Vihreä'}).click()
        await page.locator('#shared-reading').filter({hasText:'Paikallaan'}).waitFor()
        await moment('line-crossing').filter({hasText:'Vihreä'}).click()
        if (await moment('speed').count() !== Number(drive === 'speed')) throw Error('Wrong speeding marker on green')
      } else {
        const signal = drive === 'red' ? 1 : 3
        const citation = page.getByRole('link',{name:'Tieliikennelaki 729/2018, 74 § ja liite 2, kohta '+signal,exact:true})
        await citation.waitFor()
        const datedRule = citation.locator('..').locator('time[datetime="2026-12-04"]')
        await datedRule.waitFor()
        await button('Katso uusinta').click()
        await datedRule.waitFor()
        const text = drive === 'red' ? 'Pysäytysviiva ylittyi punaisella' : 'Pysäytysviiva ylittyi keltaisella'
        await page.getByRole('button',{name:new RegExp(text)}).click()
        await page.locator('#timestamp').filter({hasText:drive === 'red' ? 'Oma opastin · Punainen' : 'Oma opastin · Keltainen'}).waitFor()
        await button('Vaihda ohjaamoon').click()
      }
      results.push(drive)
      await page.close()
    }
    return results
  } finally { await context.close() }
}
