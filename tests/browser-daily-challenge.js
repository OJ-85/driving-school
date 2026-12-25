// Drive across Finnish midnight with a browser set to another time zone.
async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {attempts:'Yrityksiä', done:'Haaste suoritettu.', incomplete:'Tavoite vielä saavuttamatta.', daily:'Päivän haaste', first:'Ensimmäinen puhdas harjoitus', earned:'Ansaittu',
      replay:'Tallennettu uusinta', braking:'Jarrutusmatka nopeudesta',
      tram:'Raitiovaunu vasemmalta', lesson:'Tunti 1 · Ajoasento', clear:'Tyhjennä suodattimet', ice:'Jarrutusmatka jäällä', confirmed:'Tiedossa'},
    sv: {attempts:'Antal försök', done:'Utmaningen är klar.', incomplete:'Målet är ännu inte nått.', daily:'Dagens utmaning', first:'Första felfria körningen', earned:'Uppnått',
      replay:'Sparad repris', braking:'Bromssträckan från',
      tram:'Spårvagn från vänster', lesson:'Lektion 1 · Körställning', clear:'Rensa filtren', ice:'Bromssträcka på is', confirmed:'Bekräftat'},
    en: {attempts:'Attempts', done:'Challenge completed.', incomplete:'Goal still to reach.', daily:'Daily challenge', first:'First clean drive', earned:'Earned',
      replay:'Saved replay', braking:'Braking from',
      tram:'Tram approaching from the left', lesson:'Lesson 1 · Driving position', clear:'Clear filters', ice:'Braking distance on ice', confirmed:'Confirmed'},
  }[language]
  const date = day => new Date(Date.UTC(2026,11,day)).toLocaleDateString(language,{timeZone:'UTC'})
  const context = await root.context().browser().newContext({timezoneId:'America/Chicago'})
  try {
    await context.addInitScript(() => {
      const RealDate = Date
      window.testNow = RealDate.parse('2026-12-03T22:00:00Z')
      window.Date = class extends RealDate {
        constructor(...args) { super(...(args.length ? args : [window.testNow])) }
        static now() { return window.testNow }
      }
      // Software WebGL queues every rendered frame. Drain it now and then so the
      // accelerated clock never leaves a whole drive of GPU work in front of a reload.
      const contexts = [], getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const context = getContext.apply(this, args)
        if (context && /^webgl/.test(args[0]) && !contexts.includes(context)) contexts.push(context)
        return context
      }
      let rendered = 0
      const drain = () => {
        if (++rendered % 25) return
        for (const gl of contexts) if (!gl.isContextLost()) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      }
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrames = count => {
        for (let i=0; i<count; i++) {
          time += 1000 / 60 + 0.000001
          const callbacks = pending
          pending = []
          callbacks.forEach(fn => fn(time))
          drain()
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
    // Hundreds of fast-forwarded frames per drive: low graphics keeps the software renderer inside the time limit.
    await click('open-settings')
    await page.locator('#graphics-quality').selectOption('low')
    await page.locator('#settings form[method="dialog"] button').evaluate(node => node.click())
    await page.waitForFunction(() => !document.getElementById('guided-mode').disabled, null, {polling:25})
    await click('guided-mode')
    await page.locator('#lesson-language').selectOption(language)
    await click('solo-mode')
    await click('open-history')
    await page.locator('#finland-progress-title').waitFor()
    await click('achievement-summary')
    await page.locator('#achievement-list').filter({hasText:labels.lesson}).waitFor()
    await click('finland-progress-title')
    await page.locator('#continue-finland').filter({hasText:labels.tram}).evaluate(node => node.click())
    await page.locator('#title').filter({hasText:labels.tram}).waitFor()
    const exercise = page.locator('#exercise')
    if (await exercise.locator('option').count() !== 20 || await exercise.inputValue() !== 'koivula-tram-crossing') throw Error('Wrong resumed pack')
    await page.locator('#exercise-filters summary').evaluate(node => node.click())
    await page.locator('#exercise-topic').selectOption('Jarrutusharjoitus')
    if (await exercise.locator('option').count() !== 1 || await exercise.inputValue() !== 'course-braking-ice' ||
      await page.locator('#clear-filters').textContent() !== labels.clear) throw Error('Wrong filtered catalog')
    await click('clear-filters')
    await exercise.selectOption('course-braking-ice')
    await page.locator('#entry-speed').selectOption('50')
    await click('open-daily')
    await progress(labels.attempts+' 0')
    await page.locator('#title').filter({hasText:labels.ice}).waitFor()
    if (!(await page.locator('#daily-title').innerText()).includes(date(4))) throw Error('Wrong challenge date')
    if (!(await page.locator('#description').innerText()).includes('30 km/h')) throw Error('Solo speed leaked into challenge')
    await ready()
    await click('primary')
    await frames(500)
    await progress(labels.incomplete+' '+labels.attempts+' 1.')
    await page.locator('#rule-events button[aria-describedby^="rule-event-"]').first().evaluate(b => b.click())
    await click('primary')
    await brake()
    if (!(await page.locator('#daily-brief').isHidden())) throw Error('Mid-drive retry retained challenge credit')
    await click('open-daily')
    await progress(labels.incomplete+' '+labels.attempts+' 1.')
    await ready()
    await click('primary')
    await frames(18)
    await brake()
    await progress(labels.attempts+' 2.')
    if (!(await page.locator('#daily-progress').innerText()).includes(labels.done))
      throw Error(await page.locator('#feedback').innerText())
    await page.reload()
    await ready()
    await click('open-daily')
    await progress(labels.attempts+' 2.')
    if (!(await page.locator('#daily-progress').innerText()).includes(labels.done)) throw Error('Challenge not shown as done after reload')
    await ready()
    await click('primary')
    await frames(18)
    await page.keyboard.press('Escape')
    await page.evaluate(() => { window.testNow = Date.parse('2026-12-04T22:00:00Z') })
    await click('primary')
    await brake()
    await progress(labels.done+' '+labels.attempts+' 3.')
    await click('primary')
    await progress(labels.attempts+' 0.')
    if (!(await page.locator('#daily-title').innerText()).includes(date(5))) throw Error('New day was not offered')
    await click('leave')
    // Neither the device date nor today's Finnish challenge should determine the saved label.
    await page.evaluate(() => { window.testNow = Date.parse('2026-12-09T12:00:00Z') })
    await click('open-history')
    await page.locator('#history-outcome').filter({hasText:labels.daily+' '+date(4)}).waitFor()
    await click('achievement-summary')
    await page.locator('#achievement-list li').filter({hasText:labels.first}).filter({hasText:labels.earned+' · 1/1'}).waitFor()
    if (!(await page.locator('#finland-progress-title').innerText()).includes('1/20')) throw Error('Missing completed pack drive')
    await click('history-replay')
    await page.locator('#stage').filter({hasText:labels.replay}).waitFor()
    const stage = await page.locator('#stage').textContent()
    if (stage !== labels.replay+' · '+labels.daily+' '+date(4)) throw Error('Wrong challenge date on replay: '+stage)
    if (!(await page.locator('#title').textContent()).includes(labels.ice)) throw Error('Wrong exercise on replay')
    const feedback = await page.locator('#feedback-body').innerText()
    if (!feedback.includes(labels.braking)) throw Error('Wrong braking feedback on replay: '+feedback)
    await click('primary')
    await page.locator('#history-outcome').filter({hasText:labels.daily+' '+date(4)}).waitFor()
    await page.reload()
    await ready()
    await page.evaluate(() => { indexedDB.open = () => { throw Error('Test storage unavailable') } })
    await click('open-history')
    await page.locator('#achievement-summary').waitFor()
    await click('achievement-summary')
    await page.locator('#achievement-partial').waitFor()
    await page.locator('#achievement-list li').filter({hasText:labels.first}).filter({hasText:labels.confirmed+' · 0/1'}).waitFor()
    return {language,challengeAttempts:3, rewindCountedAsPractice:true, persisted:true, midnight:true, replay:true, partial:true, achievements:true, pack:true}
  } finally { await context.close() }
}
