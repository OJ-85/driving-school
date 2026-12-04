async root => {
  const ctx = await root.context().browser().newContext()
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 100
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceManual = (ticks = 1) => {
        time += ticks * (1000 / 60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(root.url())
    await page.getByLabel('Valitse harjoitus').selectOption('course-manual-launch')
    await page.waitForFunction(() => !document.getElementById('primary').disabled, null, { polling: 25 })
    const result = await page.evaluate(() => {
      const el = id => document.getElementById(id)
      const frame = window.advanceManual
      const check = (v, msg) => { if (!v) throw Error(msg) }
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
      const tap = code => { key(code,true); key(code,false); frame() }
      const click = id => { el(id).click(); frame() }
      const pedal = value => { el('clutch-pedal').value = value; el('clutch-pedal').dispatchEvent(new Event('input')); frame() }
      const status = () => el('manual-status').textContent
      click('primary'); frame()
      check(!el('manual-controls').hidden && el('gear').textContent === 'N','Missing manual controls')
      tap('KeyC'); tap('Digit8')
      check(el('gear').textContent === '1','First gear')
      pedal(0)
      check(status().includes('sammunut'),'Uncontrolled release should stall')
      tap('KeyC'); click('manual-neutral'); click('manual-restart')
      check(status().includes('käy'),'Neutral restart')
      click('manual-first'); key('ArrowUp',true); pedal(45)
      for (let i=0; i<15; i++) frame(8)
      key('KeyL',true)
      for (let i=0; i<7; i++) frame(8)
      key('KeyL',false)
      check(el('clutch-pedal').value === '0','Keyboard clutch lift')
      for (let i=0; i<150; i++) {
        const match = /Ruudun keskelle (\d+) m/.exec(el('description').textContent)
        if (match && Number(match[1]) <= 2) break
        frame(4)
      }
      key('ArrowUp',false); key('ArrowDown',true); tap('KeyC')
      for (let i=0; i<13; i++) frame(8)
      click('manual-neutral'); key('ArrowDown',false)
      check(el('feedback-body').textContent.includes('sammumisia ajon aikana: 1'), 'Recovered finish: '+el('feedback-body').textContent)
      click('review')
      const mark = [...el('observations').options].find(o => o.textContent.includes('Moottori sammui'))
      check(mark, 'Stall missing from replay')
      el('timeline').value = mark.value
      el('timeline').dispatchEvent(new Event('input')); frame()
      check(el('manual-controls').disabled && status().includes('sammunut'), 'Replay did not restore stalled engine')
      return { recovery: true, reachedBay: true, replayStallTick: Number(mark.value) }
    })
    if (errors.length) throw Error(errors.join(', '))
    return result
  } finally { await ctx.close() }
}
