async root => {
  const context = await root.context().browser().newContext({ viewport: { width: 390, height: 844 } })
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    await page.evaluate(() => {
      const panel = document.getElementById('instructor-remark')
      window.examRemarks = []
      new MutationObserver(() => { if (panel.textContent) window.examRemarks.push(panel.textContent) })
        .observe(panel, { childList: true })
    })
    const title = text => page.getByRole('heading', { name: text, exact: true }).waitFor()
    await button('Opetuspolku').click()
    await button('Koeajo').click()
    await title('Lyhyt koeajo')
    await button('Aloita koeajo').click()
    await button('Päätä tarkastus').click()
    await title('Koivulan koereitti')
    await button('Aloita osuus').click()
    await page.keyboard.press('Escape')
    await title('Tauko')
    await button('Jatka ajoa').click()
    await page.keyboard.down('ArrowUp')
    try {
      await title('Arvioi oma ajosi')
    } finally { await page.keyboard.up('ArrowUp') }
    const form = page.getByRole('form', { name: 'Arvioi oma ajosi' })
    const reveal = button('Näytä koeajon tulos')
    const report = page.getByRole('table', { name: 'Osa-alueiden arviot' })
    const ratings = ['5','unsure','2','4']
    const areas = ['Ajoneuvon käsittely', 'Muiden huomioiminen', 'Liikennetilanteiden ennakointi ja hallinta', 'Oman toiminnan hallinta']
    await form.getByLabel(areas[0], { exact: true }).selectOption(ratings[0])
    await reveal.click()
    if (!await form.isVisible() || await report.isVisible() || await button('Uusi koeajo').isVisible()) throw new Error('Incomplete reflection revealed the result')
    await button('Asetukset').click()
    await button('Sulje').click()
    if (await form.getByLabel(areas[0], { exact: true }).inputValue() !== '5') throw new Error('Settings discarded partial reflection')
    for (let i = 1; i < areas.length; i++) await form.getByLabel(areas[i], { exact: true }).selectOption(ratings[i])
    await reveal.click()
    await title('Koeajo hylätty')
    if (!await report.evaluate(el => el.getBoundingClientRect().right <= document.documentElement.clientWidth)) throw new Error('Comparison extends past the mobile viewport')
    const ownGrades = () => report.locator('tbody tr td:first-of-type').allTextContents()
    const expected = '5,En osaa arvioida,2,4'
    if ((await ownGrades()).join() !== expected) throw new Error('Report omitted learner ratings')
    for (const stage of ['Lähtötarkastus', 'Koivulan koereitti']) {
      await button('Katso uusinta · ' + stage).click()
      await title(stage)
      await button('Palaa koeajon palautteeseen').click()
      await title('Koeajo hylätty')
      if ((await ownGrades()).join() !== expected) throw new Error('Replay lost the reflection')
    }
    if ((await page.evaluate(() => window.examRemarks)).length) throw new Error('Practice instructor appeared during exam or replay')
    await button('Uusi koeajo').click()
    await title('Lyhyt koeajo')
    await button('Aloita koeajo').click()
    await button('Päätä tarkastus').click()
    await button('Aloita osuus').click()
    await page.keyboard.down('ArrowUp')
    try { await title('Arvioi oma ajosi') } finally { await page.keyboard.up('ArrowUp') }
    for (const area of areas) {
      if (await form.getByLabel(area, { exact: true }).inputValue() !== '') throw new Error('New exam reused old choices')
      await form.getByLabel(area, { exact: true }).selectOption('5')
    }
    await reveal.click()
    await title('Koeajo hylätty')
    await button('Uusi koeajo').click()
    await button('Aloita koeajo').click()
    await page.keyboard.press('Escape')
    await button('Palaa harjoitusvalintaan').click()
    await page.locator('#exercise').waitFor()
    await button('Edistyminen').click()
    await page.locator('#history-status').filter({ hasText: 'Ajohistoria on tyhjä' }).waitFor()
    return 'Interrupted exam, required self-assessment, comparison, replays and fresh retry verified'
  } finally { await context.close() }
}
