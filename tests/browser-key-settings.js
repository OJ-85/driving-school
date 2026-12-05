async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {pauseDrive:'Pidä tauko', resumeDrive:'Jatka ajoa', startDrive:'Aloita harjoitus', settings:'Asetukset', close:'Sulje', keys:'Näppäimet', gas:'Kaasu', brake:'Jarru', drive:'Ajovaihde D / ykkönen', mirror:'Oikea sivupeili', steer:'Ohjaus vasemmalle', left:'Vasen vilkku', right:'Oikea vilkku', pause:'Tauko', reset:'Palauta oletusnäppäimet', restored:'Oletusnäppäimet palautettu.', space:'Välilyönti'},
    sv: {pauseDrive:'Pausa', resumeDrive:'Fortsätt köra', startDrive:'Starta övningen', settings:'Inställningar', close:'Stäng', keys:'Tangenter', gas:'Gas', brake:'Broms', drive:'Körläge D / ettans växel', mirror:'Höger sidospegel', steer:'Styr åt vänster', left:'Vänster blinkers', right:'Höger blinkers', pause:'Paus', reset:'Återställ standardtangenter', restored:'Standardtangenterna har återställts.', space:'Mellanslag'},
    en: {pauseDrive:'Pause', resumeDrive:'Resume driving', startDrive:'Start exercise', settings:'Settings', close:'Close', keys:'Keyboard', gas:'Accelerator', brake:'Brake', drive:'Drive D / first gear', mirror:'Right side mirror', steer:'Steer left', left:'Left indicator', right:'Right indicator', pause:'Pause', reset:'Restore default keys', restored:'Default keys restored.', space:'Space'},
  }
  const copy = labels[language]
  const context = await root.context().browser().newContext()
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    const dialog = page.getByRole('dialog', { name: copy.settings, exact: true })
    const openKeys = async (initial = false) => {
      await button(initial ? 'Asetukset' : copy.settings).click()
      if (initial) await page.locator('#settings-language').selectOption(language)
      if (!await dialog.getByLabel(copy.gas, { exact: true }).isVisible()) await dialog.getByText(copy.keys, { exact: true }).click()
    }
    const binding = name => dialog.getByLabel(name, { exact: true })
    const cue = page.locator('#description')
    const key = page.keyboard
    const check = (condition, message) => { if (!condition) throw new Error(message) }

    await openKeys(true)
    await page.evaluate(() => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function(key, value) {
        if (key === 'ajovuoro.key-bindings') {
          Storage.prototype.setItem = save
          throw new DOMException('Simulated storage error', 'SecurityError')
        }
        return save.call(this, key, value)
      }
    })
    await binding(copy.gas).selectOption({label:copy.space})
    const temporary = {fi:'tämän sivun sulkemiseen asti', sv:'tills du stänger sidan', en:'until you close this page'}
    await page.locator('#key-status').filter({hasText:temporary[language]}).waitFor()
    for (const [label, code] of [
      [copy.gas,'KeyW'], [copy.brake,'KeyS'], [copy.drive,'KeyR'], [copy.mirror,'KeyG'],
      [copy.steer,'KeyJ'], [copy.pause,'KeyP'],
    ]) await binding(label).selectOption(code)
    await binding(copy.left).selectOption('KeyX')
    const alternate = language === 'en' ? 'sv' : 'en'
    await page.locator('#settings-language').selectOption(alternate)
    await page.locator('#key-status').filter({hasText:labels[alternate].right}).waitFor()
    await page.locator('#settings-language').selectOption(language)
    await page.locator('#key-status').filter({hasText:copy.right}).waitFor()
    check(await binding(copy.right).inputValue() === 'KeyZ', 'Occupied keys did not swap')
    await button(copy.close).click()
    await page.reload()
    await openKeys()
    check(await binding(copy.gas).inputValue() === 'KeyW' && await binding(copy.pause).inputValue() === 'KeyP', 'Reload lost choices')
    await key.press('Escape')
    await dialog.waitFor({state:'hidden'})

    await page.locator('#exercise').selectOption('course-inspection')
    await button(copy.startDrive).click()
    await page.locator('#cabin-mirrors').filter({ hasText: {fi:'oikea (G)',sv:'höger (G)',en:'right (G)'}[language] }).waitFor()
    await key.down('g')
    await page.locator('#gaze').filter({hasText:copy.mirror}).waitFor()
    await key.up('g')
    await page.locator('[data-cabin="finish"]').click()
    await button('Katso uusinta').click()
    await page.locator('#observations').selectOption({index:1})
    await page.locator('#gaze').filter({hasText:copy.mirror}).waitFor()
    await button('Palaa palautteeseen').click()

    await page.locator('#exercise').selectOption('course-start-stop')
    await button(copy.startDrive).click()
    await cue.filter({ hasText:'(S) ja valitse D (R)' }).waitFor()
    await key.down('s'); await key.press('r')
    await page.locator('#gear').filter({hasText:'D'}).waitFor()
    await key.up('s')
    await key.press('x')
    await page.locator('#indicator').filter({hasText:{fi:'Vasen',sv:'Vänster',en:'Left'}[language]}).waitFor()
    await key.press('p')
    await button(copy.resumeDrive).waitFor()
    await key.press('p')
    await button(copy.pauseDrive).waitFor()

    await openKeys()
    await key.press('p')
    await binding(copy.gas).selectOption('KeyI')
    await button(copy.close).click()
    await button(copy.resumeDrive).click()
    await key.down('w')
    await page.waitForTimeout(300)
    await key.up('w')
    check(await page.locator('#speed').textContent() === '0', 'Old throttle key still active')
    await key.down('i')
    await page.waitForFunction(() => /keskelle [56] m\./.test(document.getElementById('description').textContent))
    await key.up('i'); await key.down('s')
    await button('Katso uusinta').waitFor()
    await key.up('s')
    check(await page.locator('#feedback-title').textContent() === 'Tavoite saavutettu', 'Remapped drive failed')
    await openKeys()
    await button(copy.reset).click()
    await page.locator('#key-status').filter({hasText:copy.restored}).waitFor()
    await button(copy.close).click()
    await page.reload()
    await openKeys()
    check(await binding(copy.gas).inputValue() === 'ArrowUp' && await binding(copy.pause).inputValue() === 'Escape', 'Default reset was not saved')
    return { reassigned: true, conflictSwap: true, saved: true, completedDrive: true, mirrorReplay: true, restored: true }
  } finally { await context.close() }
}
