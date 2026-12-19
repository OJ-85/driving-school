async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {resumeDrive:'Jatka ajoa', startDrive:'Aloita harjoitus', settings:'Asetukset', close:'Sulje', wheel:'Ratti ja polkimet', start:'Tallenna keskiasento ja aloita', capture:'Tallenna asento', use:'Ota kalibrointi käyttöön', cancel:'Peru kalibrointi', forget:'Poista kalibrointi', movement:'Riittävää liikettä ei havaittu', opposite:'Käännä keskikohdan toiselle puolelle', distinct:'Kaasu ja jarru tarvitsevat eri', readings:'Ohjaus 50 % · Kaasu 50 % · Jarru 50 %'},
    sv: {resumeDrive:'Fortsätt köra', startDrive:'Starta övningen', settings:'Inställningar', close:'Stäng', wheel:'Ratt och pedaler', start:'Spara mittläget och börja', capture:'Spara läget', use:'Använd kalibreringen', cancel:'Avbryt kalibreringen', forget:'Ta bort kalibreringen', movement:'För liten rörelse', opposite:'Vrid förbi mittläget', distinct:'Gas och broms behöver', readings:'Styrning 50 % · Gas 50 % · Broms 50 %'},
    en: {resumeDrive:'Resume driving', startDrive:'Start exercise', settings:'Settings', close:'Close', wheel:'Wheel and pedals', start:'Capture centre and start', capture:'Capture position', use:'Use calibration', cancel:'Cancel calibration', forget:'Remove calibration', movement:'Too little movement', opposite:'Turn past the centre', distinct:'accelerator and brake need', readings:'Steering 50% · Accelerator 50% · Brake 50%'},
  }
  const copy = labels[language]
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      const index = sessionStorage.getItem('reindexed') ? 3 : 0
      window.wheel = {index, id: 'USB-ratti-'+'1234567890'.repeat(5), connected: true, mapping: '', axes: [0, 0.1], buttons: []}
      window.pedals = {index: 4, id: 'USB-polkimet', connected: true, mapping: '', axes: [1], buttons: [{value: 0}]}
      Object.defineProperty(navigator, 'getGamepads', {value: () => Array.from({length: 5}, (_, i) =>
        [window.wheel, window.pedals].find(p => p.index === i && p.connected) ?? null)})
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', {name, exact: true})
    const wheel = (turn, gas = 1, brake = 0) => page.evaluate(async ([t,g,b]) => {
      window.wheel.axes[1] = t
      window.pedals.axes[0] = g
      window.pedals.buttons[0].value = b
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }, [turn, gas, brake])
    const panel = async (initial = false) => {
      await button(initial ? 'Asetukset' : copy.settings).click()
      if (initial) await page.locator('#settings-language').selectOption(language)
      if (!await page.locator('#wheel-panel').evaluate(el => el.open)) await page.getByText(copy.wheel, {exact: true}).click()
    }
    const message = text => page.locator('#wheel-message').filter({hasText: text}).waitFor()
    const capture = () => button(copy.capture).click()
    async function dismissCalibration(name) {
      await button(name).focus()
      await page.keyboard.press('Enter')
      if(!await button(copy.start).evaluate(el=>document.activeElement===el && el.matches(':focus-visible')))
        throw Error('Wheel calibration lost keyboard focus after '+name)
    }
    await panel(true)
    await button(copy.start).click()
    await capture()
    await message(copy.movement)
    const alternate = language === 'en' ? 'sv' : 'en'
    await page.locator('#settings-language').selectOption(alternate)
    await message(labels[alternate].movement)
    await button(labels[alternate].capture).waitFor()
    await page.locator('#settings-language').selectOption(language)
    await wheel(0.8); await capture()
    await capture(); await message(copy.opposite)
    await wheel(-0.9); await capture()
    await wheel(0.1, -1); await capture()
    await capture(); await message(copy.distinct)
    await wheel(0.1, 1, 1); await capture()
    // No clutch pedal on this set: capture with the pedals released to skip the step.
    await wheel(0.1, 1, 0); await capture()
    await wheel(-0.41, -0.02, 0.51)
    const preview = page.locator('#wheel-live').filter({hasText: copy.readings})
    await preview.waitFor()
    await button(copy.use).click()
    await page.evaluate(() => sessionStorage.setItem('reindexed', '1'))
    await page.reload()
    await page.setViewportSize({width:320,height:680})
    await panel()
    await message('USB-ratti')
    if(await page.locator('#settings').evaluate(el=>el.scrollWidth>el.clientWidth+1))
      throw Error('Device name overflows settings')
    await button(copy.start).click()
    await dismissCalibration(copy.cancel)
    await wheel(-0.41, -0.02, 0.51)
    await preview.waitFor()
    await button(copy.close).click()
    await page.setViewportSize({width:1280,height:900})
    await page.locator('#exercise').selectOption('course-start-stop')
    await button(copy.startDrive).click()
    await wheel(0.1, 1, 0.51)
    await page.keyboard.press('8')
    await page.locator('#gear').filter({hasText: 'D'}).waitFor()
    await wheel(-0.41, -0.02, 0)
    await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) >= 1)
    await page.evaluate(() => { window.pedals.connected = false })
    await button(copy.resumeDrive).waitFor()
    await page.locator('#open-issue').click()
    await page.locator('#issue-description').fill('Ratin ja polkimien koeajo')
    const file = page.waitForEvent('download')
    await page.locator('#download-issue').click()
    const stream = await (await file).createReadStream()
    let content = ''
    stream.setEncoding('utf8')
    for await (const chunk of stream) content += chunk
    const inputs = JSON.parse(content).replay.runs.map(run => run.input)
    const half = n => Math.abs(n - 0.5) < 1e-8
    if (!inputs.some(i => i.selectGear === 'D' && half(i.brake)) || !inputs.some(i => half(i.gas) && half(i.steer))) {
      throw Error('Calibrated pedal and steering inputs missing from the replay')
    }
    await button(copy.close).click()
    await panel()
    await dismissCalibration(copy.forget)
    if (await page.evaluate(() => localStorage.getItem('ajovuoro.wheel-calibration')) !== null) throw Error('Calibration was retained')
    return {separatePedals: true, reconnectedAfterReload: true, halfTravelRecorded: true, disconnectPaused: true}
  } finally { await context.close() }
}
