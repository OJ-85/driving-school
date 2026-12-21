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
    const details = rows.locator('details')
    await details.evaluateAll(cards => cards.forEach(card => { card.open = true }))
    await page.waitForFunction(() => document.querySelectorAll('#sign-library details p').length === 381)
    const catalog = await details.evaluateAll(cards => cards.map(card => {
      const description = card.querySelector('p'), source = card.querySelector('a')
      return {id:card.querySelector('summary span').textContent, text:description.textContent, lang:description.lang,
        appearance:card.querySelector('.sign-description').textContent, source:source.textContent, edition:source.hreflang}
    }))
    for (const card of catalog) {
      const annex = '3.' + ('ABCDEFGHI'.indexOf(card.id[0]) + 1)
      assert(card.lang === language && card.text.trim(), 'Missing study text for ' + card.id)
      assert(card.appearance.trim() && card.appearance!==card.text, 'Missing visual description for ' + card.id)
      assert(card.source.includes(annex + ', ' + card.id) && card.edition === (language === 'sv' ? 'sv' : 'fi'), 'Wrong reference for ' + card.id)
    }
    async function studyCard(groupId, queryText, id, altText, advice) {
      await group.selectOption(groupId)
      await query.fill(queryText)
      assert(await rows.count() === 1, 'Expected one result for ' + queryText + ', got ' + await rows.count())
      await rows.locator('summary').click()
      const paragraph = rows.locator('p')
      await paragraph.waitFor()
      const explanation = await paragraph.innerText()
      const appearance = await rows.locator('.sign-description').textContent()
      assert(await paragraph.getAttribute('lang') === language && explanation.includes(advice), 'Wrong study text for ' + id)
      await button(copy.start).click()
      const picture = library.locator('#sign-picture img')
      assert(await picture.getAttribute('alt') === appearance, 'Practice and catalog descriptions differ for ' + id)
      assert((await picture.getAttribute('alt')).includes(altText) && await picture.getAttribute('lang') === language, 'Wrong picture description for ' + id)
      await library.locator('#sign-answers input[value="' + id + '"]').check()
      await button(copy.submit).click()
      await library.locator('#sign-explanation').filter({hasText:explanation}).waitFor()
      await button(copy.score).click()
      await button(copy.back).click()
      await status.filter({hasText:'1/1'}).waitFor()
    }
    await group.selectOption('A')
    assert(await rows.count() === 44, 'Missing warning signs')
    const stripes = {fi:'kaksi punaista vinoraitaa', sv:'två röda snedstreck', en:'two diagonal red stripes'}
    const middle = {fi:'keskimmäinen', sv:'mellersta', en:'middle'}
    await studyCard('A', 'A28.2', 'A28.2', stripes[language], middle[language])
    const slope = {fi:'laskevat oikealle', sv:'nedåt åt höger', en:'down to the right'}
    const passRight = {fi:'oikealta puolelta', sv:'på höger sida', en:'Pass to the right'}
    await studyCard('I', 'I3.1', 'I3.1', slope[language], passRight[language])
    const reflector = {fi:'pitkänomainen heijastin', sv:'avlång reflex', en:'rectangular reflector'}
    const oneWay = {fi:'Yksisuuntaisella', sv:'enkelriktad', en:'one-way'}
    await studyCard('I', 'I12.2', 'I12.2', reflector[language], oneWay[language])
    const saturday = {fi:'arkilauantaita', sv:'helgfria lördagar', en:'Saturdays other than public holidays'}
    await studyCard('H', 'H17.2', 'H17.2', '(8–13)', saturday[language])
    const holiday = {fi:'itsenäisyyspäivää', sv:'självständighetsdagen', en:'Independence Day'}
    await studyCard('H', 'H17.3', 'H17.3', '8–14', holiday[language])
    const passenger = {fi:'matala henkilöauto',sv:'låg svart personbil',en:'low black car'}
    const cars = {fi:'henkilöautoja',sv:'personbilar',en:'passenger cars'}
    await studyCard('H','h 12.1','H12.1',passenger[language],cars[language])
    const emissions = {fi:'alittaa', sv:'lägre än', en:'below that value'}
    await studyCard('H', 'H12.13', 'H12.13', 'CO₂ < xx', emissions[language])
    const radioFrequency = {fi:'98,1 MHz', sv:'98,1 MHz', en:'98.1 MHz'}
    await studyCard('G', 'G6', 'G6', 'Radio', radioFrequency[language])
    const hydrogen = {fi:'vedyn tankkauspaikasta', sv:'tanka vätgas', en:'hydrogen filling station'}
    await studyCard('G', 'G11.4', 'G11.4', 'H₂', hydrogen[language])
    const museumColumns = {fi:'neljä pylvästä', sv:'fyra pelare', en:'four columns'}
    const museum = {fi:'museoon', sv:'museum', en:'museum'}
    await studyCard('G', 'G23', 'G23', museumColumns[language], museum[language])
    const interchange = {fi:'liittymästä 83', sv:'avfart 83', en:'exit 83'}
    await studyCard('F', 'F1.3', 'F1.3', '1,5 km', interchange[language])
    const busSide = {fi:'sivulta', sv:'från sidan', en:'side view'}
    const byBus = {fi:'jatkaa linja-autolla', sv:'med buss', en:'by bus'}
    await studyCard('F', 'F18.2', 'F18.2', busSide[language], byBus[language])
    const nearerExit = {fi:'50 metrin päässä oikealla', sv:'50 meter åt höger', en:'50 metres to the right'}
    await studyCard('F', 'F57.2', 'F57.2', '150 m', nearerExit[language])
    const angled = {fi:'vinoon kallistettua', sv:'snedställda', en:'slanted'}
    const bay = {fi:'vinojen ruutujen', sv:'sneda parkeringsrutan', en:'angled bay'}
    await studyCard('E', 'E4.3', 'E4.3', angled[language], bay[language])
    const laneEnds = {fi:'kaistavaraus päättyy', sv:'upphör körfältet', en:'trams and taxis ends'}
    await studyCard('E', 'E12.2', 'E12.2', 'TAXI', laneEnds[language])
    const bicycles = {fi:'suuren polkupyörän', sv:'stor cykel', en:'large bicycle'}
    const bicycleStreetEnds = {fi:'erityissäännöt päättyvät', sv:'särskilda regler upphör', en:'bicycle street end'}
    await studyCard('E', 'E29', 'E29', bicycles[language], bicycleStreetEnds[language])
    const bikeLeft = {fi:'Polkupyörä on vasemmalla', sv:'En cykel syns till vänster', en:'A bicycle is on the left'}
    const cyclePathLeft = {fi:'pyöräilylle on varattu vasen', sv:'cykelbanan till vänster', en:'cycle path is on the left'}
    await studyCard('D', 'D7.1', 'D7.1', bikeLeft[language], cyclePathLeft[language])
    const minimum = {fi:'Aja vähintään 70 km/h', sv:'Kör minst 70 km/h', en:'Drive at least 70 km/h'}
    const end = {fi:'70 km/h:n vähimmäisnopeus päättyy', sv:'upphör minimihastigheten på 70 km/h', en:'minimum speed of 70 km/h ends'}
    await studyCard('D', 'D10 70', 'D10_3', '70', minimum[language])
    await studyCard('D', 'D11 70', 'D11_3', '70', end[language])
    const strokes = {fi:'kaksi valkoista pystyviivaa', sv:'två vita lodräta streck', en:'two vertical white strokes'}
    const even = {fi:'Parillisena päivänä', sv:'jämna datum', en:'even-numbered dates'}
    await studyCard('C', 'C44.2', 'C44.2', strokes[language], even[language])
    await studyCard('C', 'C32 30 km/h', 'C32_3', '30', '30 km/h')
    assert((await rows.first().innerText()).includes(copy.limit), 'Wrong speed variant')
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
    const wrong = library.locator('#sign-answers input:not([value="B6"])').first()
    const confused = await wrong.inputValue()
    const choice = await wrong.evaluate(input=>input.labels[0].textContent)
    await wrong.check()
    await button(copy.submit).click()
    await library.locator('#sign-explanation').filter({hasText:copy.advice}).waitFor()
    await library.locator('#sign-choice-title').filter({hasText:choice}).waitFor()
    assert((await library.locator('#sign-choice-source').innerText()).includes(', '+confused.split('_')[0]), 'Wrong comparison reference')
    assert(await library.locator('#sign-correct-picture img').getAttribute('src')===await library.locator('#sign-picture img').getAttribute('src'),'Wrong comparison picture')
    await button(copy.score).click()
    await button(copy.retry).click()
    assert(await library.locator('#sign-answers input[value="'+confused+'"]').count()===1,'Retry lost the mistaken choice')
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
    return {language, checkedExplanationsAndSources:catalog.length, filteredPractice:true, translatedChoices:true, savedMastery:true}
  } finally { await context.close() }
}
