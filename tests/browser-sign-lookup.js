async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi:{open:'Liikennemerkit', close:'Sulje', group:'Merkkiryhmä', search:'Hae tunnuksella tai nimellä', empty:'Haulla ei löytynyt merkkejä.', start:'Harjoittele merkkejä', stop:'Pakollinen pysäyttäminen', submit:'Tarkista vastaus', score:'Näytä kierroksen tulos', retry:'Kertaa väärin vastatut', back:'Palaa merkkiluetteloon', advice:'Pysähdy pysäytysviivalle', limit:'Nopeusrajoitus 30 km/h'},
    sv:{open:'Vägmärken', close:'Stäng', group:'Märkesgrupp', search:'Sök på kod eller namn', empty:'Inga märken matchar sökningen.', start:'Öva på märkena', stop:'Obligatoriskt att stanna', submit:'Kontrollera svaret', score:'Visa resultatet', retry:'Öva igen på missade märken', back:'Tillbaka till märkeslistan', advice:'Stanna vid stopplinjen', limit:'Hastighetsbegränsning 30 km/h'},
    en:{open:'Traffic signs', close:'Close', group:'Sign group', search:'Search by code or name', empty:'No matching signs.', start:'Practise these signs', stop:'Stop', submit:'Check answer', score:'Show round result', retry:'Retry missed signs', back:'Back to sign list', advice:'Stop at the stop line', limit:'Speed limit 30 km/h'},
  }
  const copy = labels[language]
  const context = await root.context().browser().newContext({viewport:{width:360,height:740}})
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button',{name,exact:true})
    const assert = (value,msg) => { if (!value) throw Error(msg) }
    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    await button(copy.close).click()
    await button(copy.open).click()
    const library = page.getByRole('dialog',{name:copy.open})
    const query = library.getByLabel(copy.search), group = library.getByLabel(copy.group)
    const rows = library.getByRole('listitem'), status = library.locator('#sign-mastery')
    assert(await rows.count() === 381, 'Library lost signs')
    await group.selectOption('C')
    await query.fill('C32 30 km/h')
    assert(await rows.count() === 1 && (await rows.first().innerText()).includes(copy.limit), 'Wrong speed variant')
    await query.fill('B6')
    await status.filter({hasText:copy.empty}).waitFor()
    assert(!await rows.count() && await button(copy.start).isDisabled(), 'Empty pool enabled practice')
    await group.selectOption('B')
    await query.fill('pakollinen pysäyttäminen')
    await rows.locator('summary').click()
    await rows.locator('p').filter({hasText:copy.advice}).waitFor()
    const source = rows.getByRole('link')
    assert((await source.innerText()).includes('3.2, B6') && await source.getAttribute('hreflang') === (language === 'sv' ? 'sv' : 'fi'), 'Wrong reference for selected sign')
    await button(copy.start).click()
    assert(await library.locator('#sign-picture img').getAttribute('lang') === language, 'Incorrect language for picture description')
    await library.getByRole('radio').first().waitFor()
    await library.locator('#sign-answers input:not([value="B6"])').first().check()
    await button(copy.submit).click()
    await library.locator('#sign-explanation').filter({hasText:copy.advice}).waitFor()
    await button(copy.score).click()
    await button(copy.retry).click()
    await library.getByRole('radio',{name:copy.stop,exact:true}).check()
    await button(copy.submit).click()
    await button(copy.score).click()
    await button(copy.back).click()
    await status.filter({hasText:'1/1'}).waitFor()
    assert(await query.inputValue() === 'pakollinen pysäyttäminen' && await rows.count() === 1, 'Returning from study lost search')
    assert(await library.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Mobile library overflows')
    await page.keyboard.press('Escape')
    assert(await button(copy.open).evaluate(el => el === document.activeElement), 'Lost keyboard focus')
    await page.reload()
    const alternate = language === 'en' ? 'sv' : 'en'
    await page.locator('#open-settings').click()
    await page.locator('#settings-language').selectOption(alternate)
    await button(labels[alternate].close).click()
    await button(labels[alternate].open).click()
    await page.getByLabel(labels[alternate].search).fill('b 6')
    await page.locator('#sign-mastery').filter({hasText:'1/1'}).waitFor()
    return {language, catalog:381, filteredPractice:true, translatedChoices:true, savedMastery:true}
  } finally { await context.close() }
}
