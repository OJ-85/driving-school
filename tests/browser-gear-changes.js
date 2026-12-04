async root => {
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
    await page.getByLabel('Valitse harjoitus').selectOption('course-manual-gear-changes')
    await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
    const result = await page.evaluate(() => {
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
      tap('Digit9')
      check(byId('description').textContent.includes('Paina kytkin pohjaan'), 'Rejected shift cue')
      tap('KeyC'); tap('Digit8'); key('ArrowUp',true); pedal(40)
      until(() => speed() >= 4); pedal(0)
      until(() => speed() >= 15); tap('KeyC'); tap('Digit9'); pedal(0)
      check(byId('gear').textContent === '2', 'Second via keyboard')
      until(() => speed() >= 24); tap('KeyC'); click('manual-third'); pedal(0)
      check(byId('gear').textContent === '3', 'Third via dashboard')
      until(() => byId('description').textContent.includes('Hidasta noin'))
      key('ArrowUp',false); key('ArrowDown',true)
      until(() => speed() <= 18); key('ArrowDown',false)
      tap('KeyC'); click('manual-second'); pedal(0)
      check(byId('manual-status').textContent.includes('4/4'), 'Downshift incomplete')
      key('ArrowUp',true)
      until(() => /Ruudun keskelle [0-6] m/.test(byId('description').textContent))
      key('ArrowUp',false); key('ArrowDown',true); tap('KeyC')
      for (let i=0;i<20;i++) frame(8)
      click('manual-neutral'); key('ArrowDown',false)
      check(byId('feedback-title').textContent === 'Tavoite saavutettu', 'Finish')
      click('review')
      const engagements = [...byId('observations').options].filter(o => o.textContent.includes('kytketty ajossa'))
      check(engagements.length === 4, 'Missing engagement events')
      byId('timeline').value = engagements[2].value
      byId('timeline').dispatchEvent(new Event('input')); frame()
      const rpm = byId('manual-status').textContent.match(/\d+ r\/min/)?.[0]
      check(byId('gear').textContent === '3' && rpm && byId('manual-instruments').textContent.includes(rpm), 'Third gear replay')
      return { engaged:engagements.length, replayGear:byId('gear').textContent }
    })
    if (errors.length) throw Error(errors.join(', '))
    return result
  } finally { await ctx.close() }
}
