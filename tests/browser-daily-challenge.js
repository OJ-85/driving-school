// Drive across Finnish midnight with a browser set to another time zone.
async root => {
  const context = await root.context().browser().newContext({timezoneId:'America/Chicago'})
  try {
    await context.addInitScript(() => {
      const RealDate = Date
      window.testNow = RealDate.parse('2026-12-03T22:00:00Z')
      window.Date = class extends RealDate {
        constructor(...args) { super(...(args.length ? args : [window.testNow])) }
        static now() { return window.testNow }
      }
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrames = count => {
        for (let i=0; i<count; i++) {
          time += 1000 / 60 + 0.000001
          const callbacks = pending
          pending = []
          callbacks.forEach(fn => fn(time))
        }
      }
    })
    const page = await context.newPage()
    const click = id => page.locator('#' + id).evaluate(b => b.click())
    const frames = count => page.evaluate(n => window.advanceFrames(n), count)
    const ready = () => page.waitForFunction(() => !document.documentElement.dataset.startup &&
      !document.getElementById('primary').disabled, null, {polling:25})
    const progress = text => page.locator('#daily-progress').filter({hasText:text}).waitFor()
    const brake = async () => {
      await page.keyboard.down('ArrowDown')
      await frames(700)
      await page.keyboard.up('ArrowDown')
      await page.locator('#review').waitFor()
    }

    await page.goto(root.url())
    await ready()
    await page.locator('#exercise').selectOption('course-braking-ice')
    await page.locator('#entry-speed').selectOption('50')
    await click('open-daily')
    await progress('Yrityksiä 0')
    if (!(await page.locator('#daily-title').innerText()).includes('4.12.2026')) throw Error('Wrong challenge date')
    if (!(await page.locator('#description').innerText()).includes('30 km/h')) throw Error('Solo speed leaked into challenge')
    await ready()
    await click('primary')
    await frames(500)
    await progress('Tavoite vielä saavuttamatta. Yrityksiä 1.')
    await page.locator('#rule-events button[aria-describedby^="rule-event-"]').first().evaluate(b => b.click())
    await click('primary')
    await brake()
    if (!(await page.locator('#daily-brief').isHidden())) throw Error('Mid-drive retry retained challenge credit')
    await click('open-daily')
    await progress('Tavoite vielä saavuttamatta. Yrityksiä 1.')
    await ready()
    await click('primary')
    await frames(18)
    await brake()
    await progress('Yrityksiä 2.')
    if (!(await page.locator('#daily-progress').innerText()).includes('Haaste suoritettu.'))
      throw Error(await page.locator('#feedback').innerText())
    await page.reload()
    await ready()
    await click('open-daily')
    await progress('Haaste suoritettu. Yrityksiä 2.')
    await ready()
    await click('primary')
    await frames(18)
    await page.keyboard.press('Escape')
    await page.evaluate(() => { window.testNow = Date.parse('2026-12-04T22:00:00Z') })
    await click('primary')
    await brake()
    await progress('Haaste suoritettu. Yrityksiä 3.')
    await click('primary')
    await progress('Yrityksiä 0.')
    if (!(await page.locator('#daily-title').innerText()).includes('5.12.2026')) throw Error('New day was not offered')
    await click('leave')
    await click('open-history')
    await page.locator('#history-outcome').filter({hasText:'Päivän haaste 4.12.2026'}).waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    if (!(await page.locator('#feedback-body').innerText()).includes('Jarrutusmatka')) throw Error('Daily replay did not restore the drive')
    return {challengeAttempts:3, rewindCountedAsPractice:true, persisted:true, midnight:true, replay:true}
  } finally { await context.close() }
}
