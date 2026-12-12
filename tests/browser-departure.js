// Playwright CLI. Steer using the same coaching text displayed to the learner.
async page => {
  page.setDefaultTimeout(15000)
  await page.reload()
  await page.locator('#startup').waitFor({state:'hidden'})
  await page.locator('#solo-mode').click()
  await page.getByLabel('Valitse harjoitus').selectOption({ label: 'Liikkeellelähtö tien reunasta' })
  await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
  await page.getByRole('button', { name: 'Pidä tauko', exact: true }).waitFor()
  await page.getByLabel('Nopeusrajoitus 30 km/h', { exact:true }).waitFor()
  for (const [key, name] of [['1','Vasen sivupeili'], ['q','Vasemman olan yli']]) {
    await page.keyboard.down(key)
    await page.locator('#gaze').filter({ hasText: name }).waitFor()
    await page.keyboard.up(key)
  }
  await page.keyboard.press('z')
  await page.locator('#indicator').filter({ hasText: 'Vasen' }).waitFor()
  await page.waitForTimeout(5000)
  await page.keyboard.down('ArrowUp')
  let steering
  const end = page.getByRole('button', { name: 'Katso uusinta' })
  const deadline = Date.now() + 20000
  while (!(await end.isVisible()) && Date.now() < deadline) {
    const cue = await page.locator('#description').innerText()
    const next = cue.startsWith('Ohjaa vasemmalle') ? 'a' : cue.startsWith('Ohjaa oikealle') ? 'd' : undefined
    if (steering !== next) {
      if (steering) await page.keyboard.up(steering)
      if (next) await page.keyboard.down(next)
      steering = next
    }
    await page.waitForTimeout(25)
  }
  await page.keyboard.up('ArrowUp')
  if (steering) await page.keyboard.up(steering)
  await page.getByRole('heading', { name: 'Turvallinen liikkeellelähtö' }).waitFor()
  await end.click()
  await page.getByLabel('Katsehavainnot').selectOption({ index: 2 })
  await page.locator('#gaze').filter({ hasText: 'Vasemman olan yli' }).waitFor()
  await page.getByRole('button', { name: 'Palaa palautteeseen' }).click()
  await page.getByRole('button', { name: 'Yritä uudelleen' }).click()
  await page.keyboard.down('ArrowUp')
  await end.waitFor()
  await page.keyboard.up('ArrowUp')
  await end.click()
  const event = page.getByRole('button', { name: /Vasen suuntamerkki puuttui/ })
  await event.click()
  const tick = Number(await page.locator('#timeline').inputValue())
  if (tick <= 0) throw new Error('Missing departure event timestamp')
  return { clean: true, mistakes: await page.locator('#rule-events li').count(), eventTick: tick }
}
