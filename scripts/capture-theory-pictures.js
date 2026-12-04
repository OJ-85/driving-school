// Run with playwright-cli run-code against the simulator. Write source PNGs to test-results/.
async root => {
  const shots = [
    ['koivula-stop',121], ['koivula-yield',115], ['koivula-snowbank-yield',92],
    ['koivula-left-turn',65], ['koivula-roundabout',105], ['koivula-cycle-turn',83],
    ['koivula-narrow-priority',70], ['koivula-narrow-yield',50],
    ['koivula-stopped-at-crossing',185], ['koivula-pedestrian-dusk',185],
    ['koivula-pedestrian-night',204], ['koivula-priority-road',12],
  ]
  const examShots = [
    ['koivula-signals-red',120], ['koivula-signals-amber',110], ['koivula-protected-left',110],
    ['koivula-rain-yield',125], ['koivula-snowbank-yield',145], ['koivula-empty',120],
    ['koivula-stop',155], ['koivula-priority-road',100], ['koivula-pedestrian',150],
    ['koivula-pedestrian-fog',90], ['koivula-pedestrian-low-sun',120], ['koivula-pedestrian-snowfall',125],
    ['koivula-pedestrian-cold-start',6], ['koivula-stopped-at-crossing',130], ['koivula-pedestrian-night',150],
    ['koivula-departure',50], ['koivula-lane-change-left',70], ['koivula-lane-change-right',110],
    ['koivula-bus-arrival',95], ['koivula-bus-departure',150], ['koivula-rural-right',75],
    ['koivula-rural-left',80], ['koivula-overtaking-meet',100], ['koivula-overtaking-pass',140],
    ['koivula-roundabout-first',82], ['koivula-roundabout-third',135], ['koivula-cycle-turn',117],
    ['koivula-left-turn',96], ['koivula-parking-square',65], ['koivula-parking-parallel',89],
    ['koivula-narrow-priority',115], ['koivula-narrow-yield',100], ['koivula-school-zone',145],
    ['koivula-pedestrian-dusk',92], ['koivula-right',90],
  ]
  const examBatch = await root.evaluate(() => new URL(location.href).searchParams.get('pictureBatch'))
  const railwayBatch = examBatch === 'railway'
  const selected = railwayBatch ? [['koivula-railway-clear',55],['koivula-railway-clear',642,524]]
    : examBatch === null ? shots : examShots.slice(Number(examBatch)*10,Number(examBatch)*10+10)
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
    for (const [id,ticks,brakeFrom] of selected) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      await page.addStyleTag({content:'.viewport{width:800px;height:600px;min-height:0;position:relative}'})
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.locator('#primary').evaluate(node => node.click())
      await page.waitForFunction(() => document.getElementById('stage').textContent === 'Harjoitus käynnissä',null,{polling:25})
      await page.evaluate(() => window.advanceCapture(1))
      await page.keyboard.down('ArrowUp')
      await page.evaluate(ticks => window.advanceCapture(ticks),brakeFrom ?? ticks)
      await page.keyboard.up('ArrowUp')
      if (brakeFrom !== undefined) {
        await page.keyboard.down('ArrowDown')
        await page.evaluate(ticks => window.advanceCapture(ticks),ticks-brakeFrom)
        await page.keyboard.up('ArrowDown')
      }
      if (await page.locator('#stage').textContent() !== 'Harjoitus käynnissä') throw Error('Drive ended before capture: '+id)
      const clip = await page.locator('.viewport').boundingBox()
      await page.screenshot({path:'test-results/kuva-'+id+(examBatch === null ? '' : '-'+ticks)+'.png',clip})
    }
    if (examBatch !== null && !railwayBatch) return selected.length
    // Preserve the original three published stills at their authored replay positions.
    await page.goto(root.url())
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    await page.addStyleTag({content:'body.clips-open .viewport{width:800px;height:600px;min-height:0}'})
    await page.locator('#open-clips').evaluate(node => node.click())
    const originals = railwayBatch ? [['kuva-ratatie-vaunut','ratatie-vaunut',670-515]] : [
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
    return selected.length+originals.length
  } finally { await ctx.close() }
}
