async page => {
  const button = name => page.getByRole('button', { name, exact: true })
  const title = text => page.getByRole('heading', { name: text, exact: true }).waitFor()
  await button('Opetuspolku').click()
  await button('Koeajo').click()
  await title('Koeajon alkuosuus')
  await button('Aloita koeajo').click()
  await button('Päätä tarkastus').click()
  await title('Koivukadun suojatie')
  await button('Aloita osuus').click()
  await page.keyboard.press('Escape')
  await title('Tauko')
  await button('Jatka ajoa').click()
  await page.keyboard.down('ArrowUp')
  try {
    await title('Alkuosuus hylätty')
  } finally { await page.keyboard.up('ArrowUp') }
  for (const stage of ['Lähtötarkastus', 'Koivukadun suojatie']) {
    await button('Katso uusinta · ' + stage).click()
    await title(stage)
    await button('Palaa koeajon palautteeseen').click()
    await title('Alkuosuus hylätty')
  }
  await button('Uusi koeajo').click()
  await title('Koeajon alkuosuus')
  await button('Aloita koeajo').click()
  await page.keyboard.press('Escape')
  await button('Palaa harjoitusvalintaan').click()
  await page.locator('#exercise').waitFor()
  await button('Edistyminen').click()
  await page.locator('#history-status').filter({ hasText: 'Ajohistoria on tyhjä' }).waitFor()
  return 'Exam interruption, both replays, retry and exit verified'
}
