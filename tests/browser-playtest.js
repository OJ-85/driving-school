// Rehearse the facilitator's fixed-seed setup from a new learner profile.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => Object.defineProperty(navigator,'webdriver',{get:() => false}))
    const page = await context.newPage()
    const button = name => page.getByRole('button',{name,exact:true})
    const url = new URL(root.url())
    url.searchParams.set('seed','fixed')
    await page.goto(url.href)
    await button('Aloita tehtävä').waitFor()
    await button('Skenaariot').click()
    await page.getByLabel('Valitse harjoitus').selectOption({label:'Tasa-arvoinen risteys'})
    await button('Aloita harjoitus').click()
    // Let the car from the right pass, but omit the side-street checks.
    await page.keyboard.down('ArrowDown')
    await page.waitForTimeout(6000)
    await page.keyboard.up('ArrowDown')
    await page.keyboard.down('ArrowUp')
    await button('Katso uusinta').waitFor({timeout:45000})
    await page.keyboard.up('ArrowUp')
    const ownEvents = page.locator('#rule-events')
    await page.getByRole('heading',{name:'Tilaa oikealta tulevalle'}).waitFor()
    await ownEvents.getByText(/Sivukatujen tarkistus jäi kesken/).waitFor()
    const original = await ownEvents.innerText()
    await button('Katso esimerkkivirhe').click()
    await page.getByRole('heading',{name:'Esimerkkiajo'}).waitFor()
    await button('Näytä virhehetki').click()
    const tick = Number(await page.locator('#timeline').inputValue())
    if (tick !== 217) throw Error('Expected the example car to force the other car to brake at tick 217, got '+tick)
    await button('Palaa palautteeseen').click()
    if (await ownEvents.innerText() !== original) throw Error('The example replaced the learner’s assessment')
    await button('Edistyminen').click()
    await page.locator('#saved-events').filter({hasText:'Sivukatujen tarkistus jäi kesken'}).waitFor()
    if (await page.locator('#history-drive option').count() !== 1) throw Error('The example was counted as a learner attempt')
    return {firstLesson:true, exampleYieldTick:tick, learnerAttempts:1}
  } finally { await context.close() }
}
