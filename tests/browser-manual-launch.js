async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:390,height:844}})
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
    async function run(hill) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption(hill ? 'course-manual-hill-start' : 'course-manual-launch')
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, { polling: 25 })
      return page.evaluate(hill => {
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
        if (hill) {
          check(el('parking-brake-switch').getAttribute('aria-pressed') === 'true','Hill start was not secured')
          click('parking-brake-switch')
          for (let i=0; i<20; i++) frame(8)
          check(el('description').textContent.includes('vierii alamäkeen'),'No rollback guidance')
          click('parking-brake-switch')
          for (let i=0; i<8; i++) frame(8)
        }
        tap('KeyC'); tap('Digit8')
        check(el('gear').textContent === '1','First gear')
        pedal(0)
        const cockpitReadout = el('manual-instruments')
        check(status().includes('sammunut') && !cockpitReadout.hidden && cockpitReadout.textContent.includes('Moottori sammunut'),'Uncontrolled release should show the stall')
        const bounds = cockpitReadout.getBoundingClientRect()
        check(bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth,'Mobile cockpit readout is clipped')
        tap('KeyC'); click('manual-neutral'); click('manual-restart')
        check(status().includes('käy'),'Neutral restart')
        click('manual-first'); key('ArrowUp',true); pedal(hill ? 25 : 45)
        if (hill) click('parking-brake-switch')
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
        if (hill) click('parking-brake-switch')
        click('manual-neutral'); key('ArrowDown',false)
        check(hill ? el('feedback-tip').textContent.includes('Moottorin sammumisia 1') : el('feedback-body').textContent.includes('sammumisia ajon aikana: 1'), 'Recovered finish: '+el('feedback-body').textContent)
        click('review')
        if (hill) check([...el('observations').options].some(o => o.textContent.includes('Auto vieri alamäkeen')), 'Rollback missing from replay')
        const mark = [...el('observations').options].find(o => o.textContent.includes('Moottori sammui'))
        check(mark, 'Stall missing from replay')
        el('timeline').value = mark.value
        el('timeline').dispatchEvent(new Event('input')); frame()
        check(el('manual-controls').disabled && status().includes('sammunut') && cockpitReadout.textContent.includes('Moottori sammunut'), 'Replay did not restore stalled engine')
        const option = el('settings-language')
        for (const [locale,stalled,first,restart] of [
          ['sv','Motorstopp','Ettan','Starta motorn'],
          ['en','Engine stalled','First gear','Start engine'],
          ['fi','Moottori sammunut','Ykkönen','Käynnistä moottori'],
        ]) {
          option.value = locale
          option.dispatchEvent(new Event('change',{bubbles:true}))
          frame()
          check(el('manual-controls').lang === locale && status().includes(stalled), 'Wrong replay engine status: '+locale)
          check(el('manual-first').textContent === first && el('manual-restart').textContent === restart, 'Wrong manual buttons: '+locale)
          check(cockpitReadout.textContent.includes(stalled) && el('manual-controls').disabled, 'Stall lost on language change')
        }
        return { recovery: true, reachedBay: true, replayStallTick: Number(mark.value), controlLanguages:3 }
      }, hill)
    }
    const result = { flat:await run(false), hill:await run(true) }
    await page.goto(root.url())
    await page.getByLabel('Valitse harjoitus').selectOption('course-start-stop')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await page.evaluate(()=>{ document.getElementById('primary').click(); window.advanceManual(); window.advanceManual() })
    if (!await page.locator('#manual-instruments').isHidden()) throw Error('Manual readout on an automatic drive')
    if (errors.length) throw Error(errors.join(', '))
    return result
  } finally { await ctx.close() }
}
