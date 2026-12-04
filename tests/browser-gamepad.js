async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {panel:'Peliohjain', active:'Peliohjain käytössä: Testiohjain', close:'Sulje', steer:'Ohjaus ja polkimet'},
    sv: {panel:'Spelkontroll', active:'Spelkontroll används: Testiohjain', close:'Stäng', steer:'Styrning och pedaler'},
    en: {panel:'Gamepad', active:'Gamepad in use: Testiohjain', close:'Close', steer:'Steering and pedals'},
  }
  const copy = labels[language]
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      const pad = {index: 1, mapping: 'standard', id: 'Testiohjain', connected: true,
        axes: [0,0,0,0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))}
      Object.defineProperty(navigator, 'getGamepads', {value: () => [null, pad.connected ? pad : null]})
      window.testPad = pad
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', {name, exact: true})
    const press = (index, value) => page.evaluate(([n, v]) => {
      window.testPad.buttons[n] = {pressed: v >= 0.5, value: v}
    }, [index, value])
    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    await page.getByText(copy.panel, {exact: true}).click()
    await page.getByText(copy.steer, {exact:true}).waitFor()
    await page.locator('#gamepad-status').filter({hasText: copy.active}).waitFor()
    await button(copy.close).click()
    await page.locator('#exercise').selectOption('course-start-stop')
    await button('Aloita harjoitus').click()
    await press(6, 0.4)
    await press(0, 1)
    await page.locator('#gear').filter({hasText: 'D'}).waitFor()
    await press(0, 0)
    await press(6, 0)
    await page.evaluate(() => { window.testPad.axes[0] = 0.56 })
    await press(7, 0.65)
    await press(4, 1)
    await page.locator('#indicator').filter({hasText: 'Vasen'}).waitFor()
    await press(14, 1)
    await page.locator('#gaze').filter({hasText: 'Vasen sivupeili'}).waitFor()
    await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) >= 1)
    await press(9, 1)
    await button('Jatka ajoa').waitFor()
    await press(9, 0)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await press(9, 1)
    await button('Pidä tauko').waitFor()
    await page.evaluate(() => { window.testPad.connected = false })
    await button('Jatka ajoa').waitFor()
    await button('Ilmoita virheestä').click()
    await page.getByLabel('Mitä tapahtui ja mitä odotit?').fill('Peliohjaimen koeajo')
    const file = page.waitForEvent('download')
    await button('Lataa raportti').click()
    const stream = await (await file).createReadStream()
    let content = ''
    stream.setEncoding('utf8')
    for await (const chunk of stream) content += chunk
    const {runs} = JSON.parse(content).replay
    const inputs = runs.map(run => run.input)
    if (!inputs.some(i => i.selectGear === 'D' && i.brake === 0.4) ||
        !inputs.some(i => i.gas === 0.65 && Math.abs(i.steer - 0.5) < 1e-8 && i.check === 'mirror-left') ||
        inputs.filter(i => i.signal === 'left').length !== 1) throw Error('Gamepad inputs missing from replay')
    return {gear: 'D', partialGas: 0.65, partialBrake: 0.4, steering: 0.5, disconnectPaused: true}
  } finally { await context.close() }
}
