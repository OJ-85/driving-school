async root => {
  const context = await root.context().browser().newContext()
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    const dialog = page.getByRole('dialog', { name: 'Asetukset', exact: true })
    const openKeys = async () => {
      await button('Asetukset').click()
      if (!await dialog.getByLabel('Kaasu', { exact: true }).isVisible()) await dialog.getByText('Näppäimet', { exact: true }).click()
    }
    const binding = name => dialog.getByLabel(name, { exact: true })
    const cue = page.locator('#description')
    const key = page.keyboard
    const check = (condition, message) => { if (!condition) throw new Error(message) }

    await openKeys()
    for (const [label, code] of [
      ['Kaasu','KeyW'], ['Jarru','KeyS'], ['Ajovaihde D','KeyR'], ['Oikea sivupeili','KeyG'],
      ['Ohjaus vasemmalle','KeyJ'], ['Vasen vilkku','KeyX'], ['Tauko','KeyP'],
    ]) await binding(label).selectOption(code)
    check(await binding('Oikea vilkku').inputValue() === 'KeyZ', 'Occupied keys did not swap')
    await button('Sulje').click()
    await page.reload()
    await openKeys()
    check(await binding('Kaasu').inputValue() === 'KeyW' && await binding('Tauko').inputValue() === 'KeyP', 'Reload lost choices')
    await key.press('Escape')
    await dialog.waitFor({state:'hidden'})

    await page.getByLabel('Valitse harjoitus').selectOption('course-inspection')
    await button('Aloita harjoitus').click()
    await page.locator('#cabin-mirrors').filter({ hasText: 'oikea (G)' }).waitFor()
    await key.down('g')
    await page.locator('#gaze').filter({hasText:'Oikea sivupeili'}).waitFor()
    await key.up('g')
    await button('Päätä tarkastus').click()
    await button('Katso uusinta').click()
    await page.getByLabel('Katsehavainnot').selectOption({index:1})
    await page.locator('#gaze').filter({hasText:'Oikea sivupeili'}).waitFor()
    await button('Palaa palautteeseen').click()

    await page.getByLabel('Valitse harjoitus').selectOption('course-start-stop')
    await button('Aloita harjoitus').click()
    await cue.filter({ hasText:'(S) ja valitse D (R)' }).waitFor()
    await key.down('s'); await key.press('r')
    await page.locator('#gear').filter({hasText:'D'}).waitFor()
    await key.up('s')
    await key.press('x')
    await page.locator('#indicator').filter({hasText:'Vasen'}).waitFor()
    await key.press('p')
    await button('Jatka ajoa').waitFor()
    await key.press('p')
    await button('Pidä tauko').waitFor()

    await openKeys()
    await key.press('p')
    await binding('Kaasu').selectOption('KeyI')
    await button('Sulje').click()
    await button('Jatka ajoa').click()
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
    await button('Palauta oletusnäppäimet').click()
    await button('Sulje').click()
    await page.reload()
    await openKeys()
    check(await binding('Kaasu').inputValue() === 'ArrowUp' && await binding('Tauko').inputValue() === 'Escape', 'Default reset was not saved')
    return { reassigned: true, conflictSwap: true, saved: true, completedDrive: true, mirrorReplay: true, restored: true }
  } finally { await context.close() }
}
