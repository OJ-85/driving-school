// Use both approaches from the cockpit. Seek the line touch and the prohibited exit from the results.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1100,height:720}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60+0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const runs = []
    const page = await context.newPage()
    await page.goto(root.url().split('?')[0])
    for (const [id,steer,title,tick] of [
      ['koivula-left-turn',true,'Ajoit sulkuviivan päälle',25],
      ['koivula-cycle-turn',false,'Poistumissuunta poikkesi ajokaistanuolesta',199],
    ]) {
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(() => {document.getElementById('primary').click(); window.advanceFrame()})
      await page.getByRole('group',{name:'Ohjaamon peilit'}).waitFor()
      await page.evaluate(steer => {
        const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        key('ArrowUp',true); key('KeyA',steer)
        for(let i=0;i<240 && document.getElementById('review').hidden;i++) window.advanceFrame()
        key('ArrowUp',false); key('KeyA',false)
      },steer)
      await page.locator('#review').evaluate(b => b.click())
      const event=page.locator('#rule-events').getByRole('button',{name:new RegExp(title)})
      await event.evaluate(b => b.click())
      const source=event.locator('..').locator('p')
      const citation=steer?'liite 4.1, K3':'liite 4.3, M1'
      if(await source.locator('a').innerText()!=='Tieliikennelaki 729/2018, '+citation ||
        await source.locator('time').getAttribute('datetime')!=='2026-12-15') throw Error('Wrong source for '+title)
      if (Number(await page.locator('#timeline').inputValue()) !== tick) throw Error('Wrong replay moment for '+title)
      await page.getByRole('button',{name:'Vaihda ohjaamoon'}).evaluate(b => b.click())
      await page.evaluate(() => window.advanceFrame())
      await page.getByRole('group',{name:'Ohjaamon peilit'}).waitFor()
      runs.push({id,title,tick})
      await page.locator('#primary').evaluate(b => b.click())
    }
    return runs
  } finally {await context.close()}
}
