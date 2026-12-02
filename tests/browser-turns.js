// Playwright CLI. Complete both turns with the driving controls, then seek to each conflict.
async page => {
  await page.reload()
  page.setDefaultTimeout(20000)
  const button = name => page.getByRole('button', { name, exact: true })
  const review = button('Katso uusinta')
  await page.getByLabel('Valitse harjoitus').selectOption('koivula-cycle-turn')
  await button('Aloita harjoitus').click()
  await page.getByLabel('Nopeusrajoitus 30 km/h', {exact:true}).waitFor()
  await page.keyboard.down('ArrowDown')
  for (const [key,label] of [['3','Oikea sivupeili'],['e','Oikean olan yli']]) {
    await page.keyboard.down(key)
    await page.locator('#gaze').filter({ hasText: label }).waitFor()
    await page.keyboard.up(key)
  }
  await page.keyboard.press('x')
  await page.locator('#indicator').filter({ hasText: 'Oikea' }).waitFor()
  await page.waitForTimeout(5400)
  await page.keyboard.up('ArrowDown')
  async function turn() {
    await page.keyboard.down('ArrowUp')
    let steering
    const deadline = Date.now() + 18000
    while (!(await review.isVisible()) && Date.now() < deadline) {
      const cue = await page.locator('#description').innerText()
      const key = cue.startsWith('Ohjaa oikealle') ? 'd' : cue.startsWith('Ohjaa vasemmalle') ? 'a' : undefined
      if (key !== steering) {
        if (steering) await page.keyboard.up(steering)
        if (key) await page.keyboard.down(key)
        steering = key
      }
      await page.waitForTimeout(12)
    }
    await page.keyboard.up('ArrowUp')
    if (steering) await page.keyboard.up(steering)
    await review.waitFor()
  }
  await turn()
  await page.getByRole('heading', { name: 'Turvallinen oikea käännös' }).waitFor()
  if (await page.locator('#place').innerText() !== 'Lehmustie' || await page.locator('#speed-limit').textContent() !== '40') throw Error('Wrong exit street or limit')
  await review.click()
  await page.getByLabel('Katsehavainnot').selectOption({ index: 2 })
  await page.locator('#gaze').filter({ hasText: 'Oikean olan yli' }).waitFor()
  await button('Palaa palautteeseen').click()
  await button('Yritä uudelleen').click()
  await turn()
  await review.click()
  const conflict = page.getByRole('button', { name: /Pyöräilijä joutui jarruttamaan|Osuma pyöräilijään/ }).first()
  await conflict.click()
  const tick = Number(await page.locator('#timeline').inputValue())
  if (tick <= 0) throw new Error('Cyclist conflict was not recorded')
  const cyclist = { conflict: await conflict.innerText(), tick }
  await button('Palaa palautteeseen').click()
  await page.getByLabel('Valitse harjoitus').selectOption('koivula-left-turn')
  await button('Aloita harjoitus').click()
  await page.keyboard.press('z')
  for (const [key,label] of [['1','Vasen sivupeili'],['q','Vasemman olan yli']]) {
    await page.keyboard.down(key)
    await page.locator('#gaze').filter({ hasText: label }).waitFor()
    await page.keyboard.up(key)
  }
  // Coast toward the junction while the first car passes, then use the gap ahead of the second.
  await page.waitForFunction(() => document.getElementById('description').textContent.endsWith('Käännökseen 3 m.'))
  await turn()
  await page.getByRole('heading', { name: 'Turvallinen vasen käännös' }).waitFor()
  await review.click()
  await page.getByLabel('Katsehavainnot').selectOption({ index: 2 })
  await page.locator('#gaze').filter({ hasText: 'Vasemman olan yli' }).waitFor()
  await button('Palaa palautteeseen').click()
  await button('Yritä uudelleen').click()
  await turn()
  await review.click()
  const oncoming = page.getByRole('button', { name: /(?:Vastaantuleva auto joutui jarruttamaan|Osuma vastaantulevaan autoon).*1\. auto/ }).first()
  await oncoming.click()
  const oncomingTick = Number(await page.locator('#timeline').inputValue())
  if (oncomingTick <= 0) throw new Error('Missing oncoming-car event')
  await button('Vaihda ohjaamoon').click()
  await page.getByRole('group', {name:'Ohjaamon peilit'}).waitFor()
  return { cyclist, oncoming: {conflict: await oncoming.innerText(), tick: oncomingTick}, cleanTurns: 2 }
}
