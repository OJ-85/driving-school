async root => {
  const context = await root.context().browser().newContext({acceptDownloads:true,viewport:{width:390,height:844}})
  try {
    const page = await context.newPage()
    const form = page.locator('#editor-form')
    const template = form.getByRole('combobox',{name:'Tilanne',exact:true})
    const speed = form.getByLabel('Kadun käyttäjän tavoitenopeus')
    const distance = form.getByLabel('Kadun käyttäjän lähtöpaikka')
    const button = name => page.getByRole('button',{name,exact:true})
    const completed = []
    for (const [street,kmh,metres] of [['home','4.5','14'],['walk','3.6','36'],['cycle','18','8']]) {
      await page.goto(root.url())
      await button('Skenaarioeditori').click()
      // Changing from a fast rider to a walking template must load pedestrian units and limits.
      await template.selectOption('shared-street-cycle')
      await speed.fill('24')
      await template.selectOption('shared-street-walk')
      if (Number(await speed.inputValue()) >= 8) throw Error('Walking template retained cyclist speed')
      await template.selectOption('shared-street-' + street)
      if (await form.getByLabel('Jalankulkijan etäisyys reunakivestä').isVisible()) throw Error('Unexpected crosswalk field')
      const title = 'Oma katu ' + street
      await form.getByLabel('Harjoituksen nimi').fill(title)
      await distance.fill('54')
      if (await form.evaluate(node => node.checkValidity())) throw Error('Placement beyond the usable street')
      await distance.fill(metres)
      await speed.fill(kmh)
      await form.getByLabel('Auton lähtönopeus').fill('24')
      const download = page.waitForEvent('download')
      await button('Tallenna JSON-tiedosto').click()
      const file = await download
      await page.reload()
      await button('Skenaarioeditori').click()
      await page.locator('#editor-upload').setInputFiles(await file.path())
      await page.locator('#editor-status').filter({hasText:'Avattu · ' + title}).waitFor()
      if (await template.inputValue() !== 'shared-street-' + street || await speed.inputValue() !== kmh || await distance.inputValue() !== metres)
        throw Error('Street settings changed during import')
      await button('Testaa ajoa').click()
      await page.locator('#title').filter({hasText:title}).waitFor()
      await button('Aloita harjoitus').click()
      await page.keyboard.down('ArrowUp')
      await button('Katso uusinta').waitFor()
      await page.keyboard.up('ArrowUp')
      await page.locator('#rule-events').filter({hasText:'Nopeusrajoitus ylittyi'}).waitFor()
      await button('Katso uusinta').click()
      const observations = page.locator('#observations')
      const movement = observations.locator('option').filter({hasText:street === 'cycle' ? 'Pyöräilijä lähtee' : 'Jalankulkija lähtee'})
      const tick = await movement.getAttribute('value')
      await observations.selectOption(tick)
      if (Number(tick) <= 0 || await page.locator('#timeline').inputValue() !== tick) throw Error('Cannot seek to movement')
      await button('Palaa palautteeseen').click()
      await button('Muokkaa skenaariota').click()
      if (await speed.inputValue() !== kmh || await distance.inputValue() !== metres) throw Error('Preview lost settings')
      completed.push({street,kmh,metres,tick})
    }
    return completed
  } finally { await context.close() }
}
