async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi:{slow:'Hidasta ennen pienemmän vaihteen valintaa', rejected:'Paina kytkin pohjaan', up:'valitse kakkonen (Välilyönti)', down:'Hidasta noin', distance:'Ruudun keskelle [0-6] m', success:'Tavoite saavutettu', engaged:'kytketty ajossa'},
    sv:{slow:'Sänk farten innan du växlar ned', rejected:'Trampa ned kopplingen helt', up:'lägg i tvåan (Mellanslag)', down:'Sänk farten till cirka', distance:'\\b[0-6] m till rutans mitt', success:'Målet uppnått', engaged:'kopplades in under körning'},
    en:{slow:'Slow down before selecting a lower gear', rejected:'Press the clutch fully down', up:'select second gear (Space)', down:'Slow to about', distance:'\\b[0-6] m to the centre of the bay', success:'Objective achieved', engaged:'engaged while moving'},
  }
  const ctx = await root.context().browser().newContext()
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 100
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceShift = (ticks=1) => {
        time += ticks * (1000/60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(root.url())
    await page.locator('#exercise option[value="course-manual-gear-changes"]').waitFor({state:'attached'})
    await page.locator('#settings-language').evaluate((select, lang) => { select.value = lang; select.dispatchEvent(new Event('change', {bubbles:true})) }, language)
    await page.locator('#binding-second').evaluate(select => { select.value = 'Space'; select.dispatchEvent(new Event('change', {bubbles:true})) })
    await page.locator('#exercise').selectOption('course-manual-gear-changes')
    await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
    const result = await page.evaluate(copy => {
      const byId = id => document.getElementById(id)
      const frame = window.advanceShift
      const check = (v, msg) => { if (!v) throw Error(msg) }
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      const tap = code => { key(code,true); key(code,false); frame() }
      const click = id => { byId(id).click(); frame() }
      const pedal = n => { byId('clutch-pedal').value = n; byId('clutch-pedal').dispatchEvent(new Event('input')); frame() }
      const until = pred => {
        for (let i=0; i<600 && !pred(); i++) frame(4)
        check(pred(), byId('description').textContent+' '+byId('manual-status').textContent)
      }
      const speed = () => Number(byId('speed').textContent)
      click('primary'); frame()
      tap('Space')
      check(byId('description').textContent.includes(copy.rejected), 'Rejected shift cue: '+byId('description').textContent)
      tap('KeyC'); tap('Digit8'); key('ArrowUp',true); pedal(40)
      until(() => speed() >= 4); pedal(0)
      until(() => byId('description').textContent.includes(copy.up))
      until(() => speed() >= 15); tap('KeyC'); tap('Space'); pedal(0)
      check(byId('gear').textContent === '2', 'Second via keyboard')
      until(() => speed() >= 24); tap('KeyC'); click('manual-third'); pedal(0)
      check(byId('gear').textContent === '3', 'Third via dashboard')
      tap('KeyC'); tap('Digit8')
      check(byId('description').textContent.includes(copy.slow) && byId('gear').textContent === '3', 'Unsafe downshift was not explained')
      pedal(0)
      until(() => byId('description').textContent.includes(copy.down))
      key('ArrowUp',false); key('ArrowDown',true)
      until(() => speed() <= 18); key('ArrowDown',false)
      tap('KeyC'); click('manual-second'); pedal(0)
      check(byId('manual-status').textContent.includes('4/4'), 'Downshift incomplete')
      key('ArrowUp',true)
      until(() => new RegExp(copy.distance).test(byId('description').textContent))
      key('ArrowUp',false); key('ArrowDown',true); tap('KeyC')
      for (let i=0;i<20;i++) frame(8)
      click('manual-neutral'); key('ArrowDown',false)
      check(byId('feedback-title').textContent === copy.success, 'Finish')
      click('review')
      const engagements = [...byId('observations').options].filter(o => o.textContent.includes(copy.engaged))
      check(engagements.length === 4, 'Missing engagement events')
      byId('timeline').value = engagements[2].value
      byId('timeline').dispatchEvent(new Event('input')); frame()
      const rpm = byId('manual-status').textContent.match(/\d+ (?:r\/min|rpm)/)?.[0]
      check(byId('gear').textContent === '3' && rpm && byId('manual-instruments').textContent.includes(rpm), 'Third gear replay')
      return { engaged:engagements.length, replayGear:byId('gear').textContent }
    }, labels[language])
    if (errors.length) throw Error(errors.join(', '))
    return result
  } finally { await ctx.close() }
}
