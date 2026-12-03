async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      const index = sessionStorage.getItem('reindexed') ? 3 : 0
      window.wheel = {index, id: 'USB-ratti', connected: true, mapping: '', axes: [0, 0.1], buttons: []}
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
    const panel = async () => {
      await button('Asetukset').click()
      if (!await page.locator('#wheel-panel').evaluate(el => el.open)) await page.getByText('Ratti ja polkimet', {exact: true}).click()
    }
    const message = text => page.locator('#wheel-message').filter({hasText: text}).waitFor()
    const capture = () => button('Tallenna asento').click()
    await panel()
    await button('Tallenna keskiasento ja aloita').click()
    await capture()
    await message('Riittävää liikettä ei havaittu')
    await wheel(0.8); await capture()
    await capture(); await message('Käännä keskikohdan toiselle puolelle')
    await wheel(-0.9); await capture()
    await wheel(0.1, -1); await capture()
    await capture(); await message('Kaasu ja jarru tarvitsevat eri')
    await wheel(0.1, 1, 1); await capture()
    await wheel(-0.41, -0.02, 0.51)
    const preview = page.locator('#wheel-live').filter({hasText: 'Ohjaus 50 % · Kaasu 50 % · Jarru 50 %'})
    await preview.waitFor()
    await button('Ota kalibrointi käyttöön').click()
    await page.evaluate(() => sessionStorage.setItem('reindexed', '1'))
    await page.reload()
    await panel()
    await message('USB-ratti')
    await button('Tallenna keskiasento ja aloita').click()
    await button('Peru kalibrointi').click()
    await wheel(-0.41, -0.02, 0.51)
    await preview.waitFor()
    await button('Sulje').click()
    await page.getByLabel('Valitse harjoitus').selectOption('course-start-stop')
    await button('Aloita harjoitus').click()
    await wheel(0.1, 1, 0.51)
    await page.keyboard.press('8')
    await page.locator('#gear').filter({hasText: 'D'}).waitFor()
    await wheel(-0.41, -0.02, 0)
    await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) >= 1)
    await page.evaluate(() => { window.pedals.connected = false })
    await button('Jatka ajoa').waitFor()
    await button('Ilmoita virheestä').click()
    await page.getByLabel('Mitä tapahtui ja mitä odotit?').fill('Ratin ja polkimien koeajo')
    const file = page.waitForEvent('download')
    await button('Lataa raportti').click()
    const stream = await (await file).createReadStream()
    let content = ''
    stream.setEncoding('utf8')
    for await (const chunk of stream) content += chunk
    const inputs = JSON.parse(content).replay.runs.map(run => run.input)
    const half = n => Math.abs(n - 0.5) < 1e-8
    if (!inputs.some(i => i.selectGear === 'D' && half(i.brake)) || !inputs.some(i => half(i.gas) && half(i.steer))) {
      throw Error('Calibrated pedal and steering inputs missing from the replay')
    }
    await button('Sulje').click()
    await panel()
    await button('Poista kalibrointi').click()
    if (await page.evaluate(() => localStorage.getItem('ajovuoro.wheel-calibration')) !== null) throw Error('Calibration was retained')
    return {separatePedals: true, reconnectedAfterReload: true, halfTravelRecorded: true, disconnectPaused: true}
  } finally { await context.close() }
}
