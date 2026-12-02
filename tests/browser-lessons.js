// Run in a fresh browser context so the returning-learner check has a known starting point.
async page => {
  const context = await page.context().browser().newContext()
  const learner = await context.newPage()
  learner.setDefaultTimeout(30000)
  try {
    await learner.goto(page.url())
    const button = name => learner.getByRole('button', { name, exact: true })
    const heading = name => learner.getByRole('heading', { name, exact: true })
    const end = button('Katso uusinta')
    const finish = async () => {
      await learner.keyboard.down('ArrowUp')
      await end.waitFor()
      await learner.keyboard.up('ArrowUp')
    }
    await button('Opetuspolku').click()
    await learner.getByLabel('Valitse oppitunti').selectOption('5')
    await button('Aloita tehtävä').click()
    await finish()
    await heading('Tehtävä 1/2 · Harjoittele uudelleen').waitFor()
    if (await button('Seuraava tehtävä').isVisible()) throw new Error('Failed task advanced')
    await end.click()
    await button('Palaa palautteeseen').click()
    await heading('Tunnin tehtävät · 0/2 suoritettu').waitFor()

    await button('Yritä uudelleen').click()
    for (const [key, name] of [['ArrowLeft','Vasemmalle'], ['ArrowRight','Oikealle']]) {
      await learner.keyboard.down(key)
      await learner.locator('#gaze').filter({ hasText: name }).waitFor()
      await learner.keyboard.up(key)
    }
    await finish()
    await heading('Tunnin tehtävät · 1/2 suoritettu').waitFor()
    await button('Seuraava tehtävä').click()
    await heading('Tasa-arvoinen risteys').waitFor()
    await learner.reload()
    await button('Opetuspolku').click()
    await learner.getByLabel('Valitse oppitunti').selectOption('5')
    await heading('Tasa-arvoinen risteys').waitFor()
    await heading('Tunnin tehtävät · 1/2 suoritettu').waitFor()
    await button('Aloita tehtävä').click()
    await learner.keyboard.down('ArrowDown')
    await learner.waitForTimeout(6500)
    await learner.keyboard.up('ArrowDown')
    await finish()
    await heading('Tunti 5 suoritettu').waitFor()
    await button('Siirry tunnille 6').click()
    await heading('Jalankulkija lähestyy suojatietä').waitFor()
    await learner.getByLabel('Valitse oppitunti').selectOption('8')
    await heading('Yksikaistainen kiertoliittymä').waitFor()
    await learner.getByLabel('Valitse oppitunti').selectOption('5')
    await button('Kertaa tehtävä').waitFor()
    await button('Skenaariot').click()
    await button('Aloita harjoitus').waitFor()
    await heading('Tasa-arvoinen risteys').waitFor()
    return { retry: true, resumedAfterReload: true, completedLesson: 5, nextLesson: 6, restoredStandalone: true }
  } finally { await context.close() }
}
