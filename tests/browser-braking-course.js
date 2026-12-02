// Compare identical brake timing on both surfaces and seek pedal application in each replay.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1100,height:720}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000 / 60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const runs = []
    for (const surface of ['dry','wet']) {
      await page.getByLabel('Valitse harjoitus').selectOption('course-braking-' + surface)
      const conditions = await page.locator('#conditions').innerText()
      if (!conditions.includes(surface === 'wet' ? 'märkä' : 'kuiva')) throw Error(conditions)
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await page.evaluate(() => {document.getElementById('primary').click(); window.advanceFrame()})
      await page.getByRole('group',{name:'Ohjaamon peilit'}).waitFor()
      await page.evaluate(() => {
        for (let i=0; i<18; i++) window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown',bubbles:true}))
        for (let i=0; i<180 && document.getElementById('review').hidden; i++) window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown',bubbles:true}))
      })
      const report = await page.locator('#feedback-body').innerText()
      const match = report.match(/Jarrutusmatka nopeudesta ([\d,]+) km\/h oli ([\d,]+) m/)
      if (!match) throw Error(report)
      await page.locator('#review').evaluate(b => b.click())
      await page.getByRole('button',{name:'Näytä jarrutuksen alku'}).evaluate(b => b.click())
      const tick = Number(await page.locator('#timeline').inputValue())
      if (tick !== 19) throw Error('Wrong brake-onset replay tick: ' + tick)
      runs.push({surface, speed:match[1], distance:Number(match[2].replace(',','.')), tick})
      await page.locator('#primary').evaluate(b => b.click())
    }
    if (runs[0].speed !== runs[1].speed || runs[1].distance <= runs[0].distance) throw Error(JSON.stringify(runs))
    return runs
  } finally {await context.close()}
}
