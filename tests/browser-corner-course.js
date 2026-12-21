// Brake before the icy bend, then repeat the same course with a faster approach and compare replay events.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:800,height:620}})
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
    await page.getByLabel('Valitse harjoitus').selectOption('course-corner-ice')
    const click = id => page.locator('#'+id).evaluate(button => button.click())
    async function drive(slow) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await page.evaluate(slow => {
        const keys = new Set()
        function hold(code, down) {
          if (keys.has(code) === down) return
          if (down) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code,bubbles:true}))
        }
        document.getElementById('primary').click()
        window.advanceFrame()
        const from=slow ? 326 : 238, until=slow ? 630 : 431
        for (let t = 0; t < 950 && document.getElementById('review').hidden;) {
          hold('ArrowDown', slow && t < 120)
          hold('ArrowUp', (!slow || t >= 120) && t%30 < 5)
          hold('KeyD', t >= from && t < until)
          const ticks=Math.min(5-t%5,[from,until,950].find(n=>n>t)-t)
          window.advanceFrame(ticks)
          t+=ticks
        }
        for (const code of keys) hold(code,false)
      },slow)
    }
    await drive(true)
    if (!(await page.locator('#feedback-body').innerText()).includes('ylitit maaliviivan')) throw Error('Missing clean corner finish')
    const entrySpeed = await page.locator('#feedback-tip').innerText()
    await click('review')
    await click('jump')
    const entryTick = Number(await page.locator('#timeline').inputValue())
    if (entryTick !== 338 || !(await page.locator('#jump').innerText()).includes('kaarteen alku')) throw Error('Wrong entry frame')
    await click('primary')
    await drive(false)
    await click('review')
    await page.locator('#rule-events').getByRole('button',{name:/Kosketus kaarteen ulkoreunaan/}).evaluate(button => button.click())
    const errorTick = Number(await page.locator('#timeline').inputValue())
    if (errorTick !== 295) throw Error('Wrong outside-edge frame: ' + errorTick)
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('course-corner-ruts')
    if (!(await page.locator('#conditions').innerText()).includes('polanneurat')) throw Error('Ruts missing from briefing')
    await drive(true)
    if (!(await page.locator('#feedback-body').innerText()).includes('polanneurien kaarteen')) throw Error('Rutted bend unfinished')
    await click('review')
    await click('rut-change')
    const rutTick = Number(await page.locator('#timeline').inputValue())
    if (rutTick !== 451 || !(await page.locator('#timestamp').innerText()).includes('3/4')) throw Error('Wrong rut contact frame')
    await click('primary')
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await page.reload()
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    await click('rut-change')
    if (Number(await page.locator('#timeline').inputValue()) !== rutTick) throw Error('Archived rut frame changed')
    return {entrySpeed,entryTick,errorTick,rutTick}
  } finally {await context.close()}
}
