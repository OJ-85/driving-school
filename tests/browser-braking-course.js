// Compare the four playable surfaces, inspect reference distances, and seek brake application in replay.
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
    for (const [surface,condition] of [['dry','kuiva'],['wet','märkä'],['snow','luminen'],['ice','jäinen']]) {
      await page.getByLabel('Valitse harjoitus').selectOption('course-braking-' + surface)
      const conditions = await page.locator('#conditions').innerText()
      if (!conditions.includes(condition)) throw Error(conditions)
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await page.evaluate(() => {document.getElementById('primary').click(); window.advanceFrame()})
      await page.getByRole('group',{name:'Ohjaamon peilit'}).waitFor()
      await page.evaluate(() => {
        for (let i=0; i<18; i++) window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown',bubbles:true}))
        for (let i=0; i<420 && document.getElementById('review').hidden; i++) window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown',bubbles:true}))
      })
      const report = await page.locator('#feedback-body').innerText()
      const match = report.match(/Jarrutusmatka nopeudesta ([\d,]+) km\/h oli ([\d,]+) m/)
      if (!match) throw Error(report)
      const speeds = page.getByLabel('Vertailunopeus')
      if (Math.abs(Number(await speeds.inputValue()) - Number(match[1].replace(',','.'))) > 0.051) throw Error('Wrong initial comparison speed')
      await speeds.selectOption('50')
      const distances = page.locator('#stopping-distances li')
      if (await distances.count() !== 4 || !(await distances.last().innerText()).includes('Jää · 78,2 m')) throw Error('Wrong comparison at 50 km/h')
      await page.locator('#review').evaluate(b => b.click())
      if ((await page.locator('#conditions').textContent()) !== conditions) throw Error('Replay lost surface')
      await page.getByRole('button',{name:'Näytä jarrutuksen alku'}).evaluate(b => b.click())
      const tick = Number(await page.locator('#timeline').inputValue())
      if (tick !== 19) throw Error('Wrong brake-onset replay tick: ' + tick)
      runs.push({surface, speed:match[1], distance:Number(match[2].replace(',','.')), tick})
      await page.locator('#primary').evaluate(b => b.click())
    }
    if (runs.some((run,i) => run.speed !== runs[0].speed || (i && run.distance <= runs[i-1].distance))) throw Error(JSON.stringify(runs))
    return runs
  } finally {await context.close()}
}
