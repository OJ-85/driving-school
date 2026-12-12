async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {roll:'vierii alamäkeen', stalled:'Moottori sammunut', running:'Moottori käy', restart:'Moottori sammui. Pysäytä auto', flatCount:'sammumisia ajon aikana: 1', hillCount:'Moottorin sammumisia 1', rolled:'Auto vieri alamäkeen', stall:'Moottori sammui', distance:'Ruudun keskelle (\\d+) m'},
    sv: {roll:'rullar bakåt', stalled:'Motorstopp', running:'Motorn är i gång', restart:'Du fick motorstopp. Stanna bilen', flatCount:'Antal motorstopp under körningen: 1', hillCount:'Antal motorstopp: 1', rolled:'Bilen rullade bakåt i backen', stall:'Motorn stannade', distance:'(\\d+) m till rutans mitt'},
    en: {roll:'rolling backwards', stalled:'Engine stalled', running:'Engine running', restart:'The engine stalled. Stop the car', flatCount:'Engine stalls during the drive: 1', hillCount:'Engine stalls: 1', rolled:'The car rolled backwards on the hill', stall:'The engine stalled', distance:'(\\d+) m to the centre of the bay'},
  }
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
      await page.locator('#exercise option[value="course-manual-launch"]').waitFor({state:'attached'})
      await page.locator('#settings-language').evaluate((select, lang) => { select.value = lang; select.dispatchEvent(new Event('change', {bubbles:true})) }, language)
      await page.locator('#exercise').selectOption(hill ? 'course-manual-hill-start' : 'course-manual-launch')
      await page.waitForFunction(() => { window.advanceManual(); return !document.getElementById('primary').disabled }, null, { polling: 25 })
      const result = await page.evaluate(({hill, copy, language}) => {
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
          check(el('description').textContent.includes(copy.roll),'No rollback guidance')
          click('parking-brake-switch')
          for (let i=0; i<8; i++) frame(8)
        }
        tap('KeyC'); tap('Digit8')
        check(el('gear').textContent === '1','First gear')
        pedal(0)
        const cockpitReadout = el('manual-instruments')
        check(status().includes(copy.stalled) && !cockpitReadout.hidden && cockpitReadout.textContent.includes(copy.stalled),'Uncontrolled release should show the stall: '+status()+' / '+cockpitReadout.textContent)
        check(el('description').matches(':lang('+language+')') && el('description').textContent.includes(copy.restart), 'Missing localized stall recovery')
        const bounds = cockpitReadout.getBoundingClientRect()
        check(bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth,'Mobile cockpit readout is clipped')
        tap('KeyC'); click('manual-neutral'); click('manual-restart')
        check(status().includes(copy.running),'Neutral restart')
        click('manual-first'); key('ArrowUp',true); pedal(hill ? 25 : 45)
        if (hill) click('parking-brake-switch')
        for (let i=0; i<15; i++) frame(8)
        for (let i=0; i<16 && el('clutch-pedal').value !== '0'; i++) {
          key('KeyL',true); frame(8); key('KeyL',false); frame(8)
        }
        check(el('clutch-pedal').value === '0','Keyboard clutch lift')
        for (let i=0; i<150; i++) {
          const match = new RegExp(copy.distance).exec(el('description').textContent)
          if (match && Number(match[1]) <= 2) break
          frame(4)
        }
        key('ArrowUp',false); key('ArrowDown',true); tap('KeyC')
        for (let i=0; i<13; i++) frame(8)
        if (hill) click('parking-brake-switch')
        click('manual-neutral'); key('ArrowDown',false)
        check(hill ? el('feedback-tip').textContent.includes(copy.hillCount) : el('feedback-body').textContent.includes(copy.flatCount), 'Recovered finish: '+el('feedback-body').textContent)
        check(el('rule-events').textContent.includes(copy.stall), 'Missing stall in assessment')
        check(!el('history-save-status').hidden, 'Drive history must indicate the pending save')
        click('review')
        if (hill) check([...el('observations').options].some(o => o.textContent.includes(copy.rolled)), 'Rollback missing from replay')
        const mark = [...el('observations').options].find(o => o.textContent.includes(copy.stall))
        check(mark, 'Stall missing from replay')
        el('timeline').value = mark.value
        el('timeline').dispatchEvent(new Event('input')); frame()
        check(el('manual-controls').disabled && status().includes(copy.stalled) && cockpitReadout.textContent.includes(copy.stalled), 'Replay did not restore stalled engine')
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
          check(el('history-save-status').lang === locale, 'Pending save message did not follow the language')
        }
        return { recovery: true, reachedBay: true, replayStallTick: Number(mark.value), controlLanguages:3 }
      }, {hill, copy:labels[language], language})
      await page.waitForFunction(() => document.getElementById('history-save-status').hidden, null, {polling:25})
      return result
    }
    const result = { flat:await run(false), hill:await run(true) }
    await page.goto(root.url())
    const archivedLanguage = language === 'en' ? 'sv' : 'en'
    await page.locator('#exercise option[value="course-manual-launch"]').waitFor({state:'attached'})
    await page.locator('#settings-language').evaluate((select, lang) => { select.value = lang; select.dispatchEvent(new Event('change', {bubbles:true})) }, archivedLanguage)
    await page.locator('#open-history').evaluate(button => button.click())
    await page.waitForFunction(text => (window.advanceManual(), document.getElementById('saved-events')).textContent.includes(text), labels[archivedLanguage].rolled, {polling:25})
    await page.locator('#history-replay').evaluate(button => button.click())
    await page.waitForFunction(({lang, stall}) => {
      window.advanceManual()
      const tools = document.getElementById('replay-tools')
      return !tools.hidden && tools.lang === lang && document.getElementById('observations').textContent.includes(stall)
    }, {lang:archivedLanguage, stall:labels[archivedLanguage].stall}, {polling:25})
    await page.goto(root.url())
    await page.locator('#exercise').selectOption('course-start-stop')
    await page.waitForFunction(()=>{ window.advanceManual(); return !document.getElementById('primary').disabled },null,{polling:25})
    await page.evaluate(()=>{ document.getElementById('primary').click(); window.advanceManual(); window.advanceManual() })
    if (!await page.locator('#manual-instruments').isHidden()) throw Error('Manual readout on an automatic drive')
    if (errors.length) throw Error(errors.join(', '))
    return {...result, archivedLanguage}
  } finally { await ctx.close() }
}
