async page => {
  await page.reload()
  page.setDefaultTimeout(45000)
  const button = name => page.getByRole('button', { name, exact: true })
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.locator('#solo-mode').click()
  await page.getByLabel('Valitse harjoitus').selectOption('koivula-school-zone')
  await button('Aloita harjoitus').click()
  const limit = page.locator('#speed-limit')
  await limit.filter({ hasText: '40' }).waitFor()
  await page.keyboard.down('ArrowUp')
  await limit.filter({ hasText: '30' }).waitFor()
  await button('Katso uusinta').waitFor()
  await page.keyboard.up('ArrowUp')
  await button('Katso uusinta').click()
  await button('Vaihda ohjaamoon').click()
  let previousTick = 0
  for (const [label, expected] of [['ylittyi · 30', '30'], ['Vauhti lasten lähellä', '30'], ['ylittyi · 40', '40']]) {
    await page.getByRole('button', { name: new RegExp(label) }).last().click()
    await limit.filter({ hasText: expected }).waitFor()
    const tick = Number(await page.locator('#timeline').inputValue())
    if (tick <= previousTick) throw new Error('Replay failed to seek forward to ' + label)
    previousTick = tick
  }
  await button('Palaa palautteeseen').click()
  await button('Yritä uudelleen').click()
  await page.keyboard.down('ArrowDown')
  await page.waitForFunction(() => Number(document.querySelector('#speed').textContent) <= 17)
  await page.keyboard.up('ArrowDown')
  // Pulse the accelerator with the normal keyboard controls to pass at 15–19 km/h.
  const result = button('Katso uusinta')
  const deadline = Date.now() + 45000
  while (!(await result.isVisible()) && Date.now() < deadline) {
    const speed = Number(await page.locator('#speed').textContent())
    if (speed < 16) await page.keyboard.down('ArrowUp')
    if (speed >= 17) await page.keyboard.up('ArrowUp')
    await page.waitForTimeout(100)
  }
  await page.keyboard.up('ArrowUp')
  await page.getByRole('heading', { name: 'Turvallinen koulun ohitus' }).waitFor()
  return { lastEventTick: previousTick, clean: await page.locator('#feedback-body').innerText() }
}
