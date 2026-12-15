// Compare the four playable surfaces, inspect reference distances, and seek brake application in replay.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1100,height:720}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks * 1000 / 60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const runs = []
    const entries = [['dry','kuiva',30],['wet','märkä',30],['snow','luminen',30],['ice','jäinen',30],
      ['ice','jäinen',20],['ice','jäinen',50]]
    for (const [surface,condition,entryKmh] of entries) {
      if (surface === 'ice' && entryKmh === 30) {
        await page.locator('#exercise-pack').selectOption('finland')
        const sizes = await page.locator('#exercise optgroup').evaluateAll(groups => groups.map(g => g.children.length))
        if (sizes.join(',') !== '7,7,6') throw Error('Incomplete Finland scenario pack')
        await page.locator('#exercise-filters summary').evaluate(b => b.click())
        await page.locator('#exercise-topic').selectOption('Kaarreharjoitus')
        if (await page.locator('#exercise').inputValue() !== 'course-corner-ruts') throw Error('Filter escaped the pack')
        await page.locator('#clear-filters').evaluate(b => b.click())
      }
      // From the preceding report change just the road, keeping the same speed.
      if (surface === 'wet' || surface === 'snow') {
        await page.locator('#exercise-condition').selectOption('course-braking-' + surface)
        if (await page.locator('#entry-speed').inputValue() !== String(entryKmh)) throw Error('Surface change lost speed')
      } else await page.getByLabel('Valitse harjoitus').selectOption('course-braking-' + surface)
      if (surface === 'ice' && !((await page.locator('#pack-source').getAttribute('href')) ?? '').endsWith('#sec_5'))
        throw Error('Missing ice braking law reference')
      const entry = page.getByLabel('Lähtönopeus', {exact:true})
      await entry.selectOption(String(entryKmh))
      if (!(await page.locator('#description').innerText()).includes(entryKmh + ' km/h')) throw Error('Wrong entry speed in briefing')
      const conditions = await page.locator('#conditions').innerText()
      if (!conditions.includes(condition)) throw Error(conditions)
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await page.evaluate(() => {document.getElementById('primary').click(); window.advanceFrame()})
      await page.getByRole('group',{name:'Ohjaamon peilit'}).waitFor()
      await page.evaluate(() => {
        for (let i=0; i<18; i++) window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown',bubbles:true}))
        for (let i=0; i<700 && document.getElementById('review').hidden; i+=8) window.advanceFrame(8)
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
      await page.locator('#camera').evaluate(b => b.click())
      await page.locator('#timeline').evaluate(slider => {
        slider.value = slider.max
        slider.dispatchEvent(new Event('input'))
        window.advanceFrame()
      })
      const before = report.match(/Ennen jarrua ([\d,]+ m)/)
      if (!before || !await page.locator('#brake-distances').isVisible() ||
        await page.locator('#before-brake').innerText() !== 'Ennen jarrua ' + before[1] ||
        await page.locator('#after-brake').innerText() !== 'Jarrun alusta ' + match[2] + ' m' ||
        await page.locator('#speed').innerText() !== '0') throw Error('Stopped cockpit differs from the measured report')
      runs.push({surface, entryKmh, speed:match[1], distance:Number(match[2].replace(',','.')), tick})
      await page.locator('#primary').evaluate(b => b.click())
    }
    if (runs.slice(0,4).some((run,i) => run.speed !== runs[0].speed || (i && run.distance <= runs[i-1].distance))) throw Error(JSON.stringify(runs))
    if (runs[4].distance >= runs[3].distance || runs[5].distance <= runs[3].distance) throw Error('Starting speed did not change ice braking distance')
    await page.locator('#primary').evaluate(b => {b.click(); window.advanceFrame()})
    if (await page.locator('#speed').innerText() !== '50') throw Error('Retry lost the selected speed')
    await page.reload()
    await page.getByRole('button',{name:'Edistyminen',exact:true}).evaluate(b => b.click())
    await page.locator('#history-replay').waitFor()
    if (!(await page.locator('#finland-progress-title').innerText()).includes('1/20'))
      throw Error('Repeated ice drives should count once after reload')
    await page.locator('#finland-progress-title').evaluate(b => b.click())
    await page.locator('#continue-finland').evaluate(b => b.click())
    if (await page.locator('#exercise-pack').inputValue() !== 'finland' || await page.locator('#exercise').inputValue() !== 'koivula-tram-crossing')
      throw Error('History did not resume the Finland pack')
    await page.locator('#guided-mode').evaluate(b => b.click())
    if (!(await page.locator('#title').innerText()).includes('Ajoasento') || !(await page.locator('#exercise-picker').isHidden()))
      throw Error('Pack interfered with the first guided lesson')
    await page.locator('#solo-mode').evaluate(b => b.click())
    if (await page.locator('#exercise').inputValue() !== 'koivula-tram-crossing')
      throw Error('Leaving the guided lesson lost the selected pack exercise')
    await page.locator('#open-history').evaluate(b => b.click())
    await page.locator('#history-replay').evaluate(b => b.click())
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    if (!(await page.locator('#title').innerText()).includes('50 km/h') ||
      !(await page.locator('#description').innerText()).includes('50 km/h')) throw Error('Archive lost entry speed')
    if (!(await page.locator('#feedback-body').innerText()).includes(runs[5].speed + ' km/h')) throw Error('Archive lost brake-onset speed')
    return runs
  } finally {await context.close()}
}
