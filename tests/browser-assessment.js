async page => {
  await page.reload()
  page.setDefaultTimeout(25000)
  const button = name => page.getByRole('button', { name, exact: true })
  const grades = () => page.locator('#area-grades strong').allTextContents()
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  await button('Opetuspolku').click()
  await page.getByLabel('Valitse oppitunti').selectOption('1')
  await button('Aloita tehtävä').click()
  await button('Päätä tarkastus').click()
  await page.locator('#improvement').filter({ hasText: 'istuin' }).waitFor()
  check((await grades()).join(',') === '–,–,–,3/5', 'Incomplete inspection grades')
  // The lesson task is the same exercise, so no duplicate practice suggestion is shown.
  check(await button('Harjoittele · Ajoasento ja lähtötarkastus').count() === 0, 'Suggested the exercise just driven')
  await button('Skenaariot').click()
  await page.getByLabel('Valitse harjoitus').waitFor()

  await page.getByLabel('Valitse harjoitus').selectOption('koivula-right')
  await button('Aloita harjoitus').click()
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(4500)
  // Every junction grades the left-right scan, so look both ways while waiting.
  for (const side of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(side)
    await page.waitForTimeout(700)
    await page.keyboard.up(side)
  }
  await page.waitForTimeout(600)
  await page.keyboard.up('ArrowDown')
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>=25)
  await page.keyboard.up('ArrowUp')
  await button('Katso esimerkkivirhe').waitFor()
  const own = await grades()
  check(own.join(',') === '–,5/5,–,–', 'Clean crossing grades')
  check(await page.locator('#area-grades').getByText(/Vahvuus/).count() === 1, 'Missing strength')
  await button('Katso esimerkkivirhe').click()
  await page.locator('#assessment summary').click()
  // The sample driver looks both ways but pulls out in front of the other car.
  check((await grades()).join(',') === '3/5,1/5,–,–', 'Sample report did not switch: ' + (await grades()).join(','))
  await page.locator('#grade-criterion').filter({ hasText: 'vaaratilanne' }).waitFor()
  await page.getByRole('button', { name: /Törmäys risteyksessä/ }).click()
  const crash = Number(await page.locator('#timeline').inputValue())
  check(crash > 0 && crash === Number(await page.locator('#timeline').getAttribute('max')), 'Wrong collision replay frame')
  const collisionTime = (crash / 60).toLocaleString('fi', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' s'
  check((await page.locator('#feedback-body').innerText()).startsWith(collisionTime), 'Collision summary used another event time')
  await button('Palaa palautteeseen').click()
  check((await grades()).join(',') === own.join(','), 'Returning from sample changed learner grades')
  check(!(await page.locator('#grade-criterion').isVisible()), 'Sample risk leaked into learner report')
  return { inspection: 3, cleanCrossing: 5, sampleCollision: 1, replayTick: crash, recommendedPractice: null }
}
