async root => {
  const context = await root.context().browser().newContext()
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
      await title('Koeajo hylätty')
    } finally { await page.keyboard.up('ArrowUp') }
    for (const stage of ['Lähtötarkastus', 'Koivulan koereitti']) {
      await button('Katso uusinta · ' + stage).click()
      await title(stage)
      await button('Palaa koeajon palautteeseen').click()
      await title('Koeajo hylätty')
    }
    if ((await page.evaluate(() => window.examRemarks)).length) throw new Error('Practice instructor appeared during exam or replay')
    await button('Uusi koeajo').click()
    await title('Lyhyt koeajo')
    await button('Aloita koeajo').click()
    await page.keyboard.press('Escape')
    await button('Palaa harjoitusvalintaan').click()
    await page.locator('#exercise').waitFor()
    await button('Edistyminen').click()
    await page.locator('#history-status').filter({ hasText: 'Ajohistoria on tyhjä' }).waitFor()
    return 'Exam interruption, both replays, retry and exit verified'
  } finally { await context.close() }
}
