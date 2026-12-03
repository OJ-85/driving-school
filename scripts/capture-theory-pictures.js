// Run with playwright-cli run-code against the simulator. Write source PNGs to test-results/.
async root => {
  const shots = [
    ['koivula-stop',121], ['koivula-yield',115], ['koivula-snowbank-yield',92],
    ['koivula-left-turn',65], ['koivula-roundabout',105], ['koivula-cycle-turn',83],
    ['koivula-narrow-priority',70], ['koivula-narrow-yield',50],
    ['koivula-stopped-at-crossing',185], ['koivula-pedestrian-dusk',185],
    ['koivula-pedestrian-night',204], ['koivula-priority-road',12],
  ]
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:840},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceCapture = ticks => {
        for (let i=0; i<ticks; i++) {
          time += 1000/60+0.000001
          const callbacks = pending
          pending = []
          callbacks.forEach(fn => fn(time))
        }
      }
    })
    const page = await ctx.newPage()
    for (const [id,ticks] of shots) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      await page.addStyleTag({content:'.viewport{width:800px;height:600px;min-height:0;position:relative}'})
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.locator('#primary').evaluate(node => node.click())
      await page.waitForFunction(() => document.getElementById('stage').textContent === 'Harjoitus käynnissä',null,{polling:25})
      await page.evaluate(() => window.advanceCapture(1))
      await page.keyboard.down('ArrowUp')
      await page.evaluate(ticks => window.advanceCapture(ticks),ticks)
      await page.keyboard.up('ArrowUp')
      if (await page.locator('#stage').textContent() !== 'Harjoitus käynnissä') throw Error('Drive ended before capture: '+id)
      const clip = await page.locator('.viewport').boundingBox()
      await page.screenshot({path:'test-results/kuva-'+id+'.png',clip})
    }
    // Preserve the original three published stills at their authored replay positions.
    await page.goto(root.url())
    await page.addStyleTag({content:'body.clips-open .viewport{width:800px;height:600px;min-height:0}'})
    await page.locator('#open-clips').evaluate(node => node.click())
    const originals = [
      ['kuva-koulu','koulukatu-1',220], ['kuva-risteys','koivukatu-1',128],
      ['kuva-piennar','metsatie-1',735-420],
    ]
    for (const [id,clipId,frame] of originals) {
      await page.locator('#clip-select').selectOption(clipId)
      await page.waitForFunction(() => !document.getElementById('clip-start').disabled,null,{polling:25})
      await page.locator('#clip-start').evaluate(node => node.click())
      await page.evaluate(() => window.advanceCapture(450))
      await page.locator('#clip-seek').evaluate((node,frame) => {
        node.value = String(frame)
        node.dispatchEvent(new Event('input'))
        window.advanceCapture(1)
      },frame)
      const clip = await page.locator('.viewport').boundingBox()
      await page.screenshot({path:'test-results/'+id+'.png',clip})
    }
    return shots.length+originals.length
  } finally { await ctx.close() }
}
