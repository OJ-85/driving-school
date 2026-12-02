// Playwright CLI, against the same local build as browser-flow.js.
async page => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.reload()
  await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
  await page.getByRole('button', { name: 'Pidä tauko', exact: true }).waitFor()
  await page.keyboard.down('ArrowDown')
  const mirrors = page.getByRole('group', { name: 'Ohjaamon peilit' })
  await mirrors.waitFor()
  for (const [key, name] of [['1','Vasen sivupeili'], ['2','Taustapeili'], ['3','Oikea sivupeili'],
    ['q','Vasemman olan yli'], ['e','Oikean olan yli']]) {
    await page.keyboard.down(key)
    await page.locator('#gaze').filter({ hasText: name }).waitFor()
    if (key === 'e' || key === 'q') await mirrors.waitFor({ state: 'hidden' })
    else await mirrors.locator('.selected').getByText(name).waitFor()
    await page.keyboard.up(key)
    await page.locator('#gaze').waitFor({ state: 'hidden' })
  }
  await page.keyboard.press('Escape')
  await page.keyboard.up('ArrowDown')
  await page.getByLabel('Peilien tarkkuus ja päivitys').selectOption('low')
  await page.getByRole('button', { name: 'Jatka ajoa' }).click()
  await page.keyboard.down('ArrowUp')
  await page.getByRole('button', { name: 'Katso uusinta' }).waitFor({ timeout: 45000 })
  await page.keyboard.up('ArrowUp')
  await page.getByRole('button', { name: 'Katso uusinta' }).click()
  const observations = page.getByLabel('Katsehavainnot')
  const options = await observations.locator('option').allTextContents()
  if (options.length !== 6) throw new Error('Unexpected observation list: ' + options)
  await observations.selectOption({ index: 3 })
  await page.locator('#mirror-right.selected').waitFor()
  await observations.selectOption({ index: 5 })
  await page.locator('#gaze').filter({ hasText: 'Oikean olan yli' }).waitFor()
  await mirrors.waitFor({ state: 'hidden' })
  return options
}
