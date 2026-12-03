// Complete a mobile sign round, repeat a missed sign, then check saved results and catalog focus.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:390,height:844},hasTouch:true})
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror',e => errors.push(e.message))
    await page.goto(root.url())
    const button = name => page.getByRole('button',{name,exact:true})
    const open = async () => {
      await button('Liikennemerkit').click()
      await page.getByLabel('Merkkiryhmä').selectOption('H')
    }
    const start = () => button('Harjoittele merkkejä').click()
    const submit = button('Tarkista vastaus')
    const picture = page.locator('#sign-picture img')
    async function answer(correct) {
      const description = await picture.getAttribute('alt')
      const expected = description.includes('pysäköintikiekon') ? 'Pysäköintiajan alkamisen osoittamisvelvollisuus' :
        description.includes('polkupyörää') ? 'Risteävä pyörätie on kaksisuuntainen' : 'Tämä pyörätie on kaksisuuntainen'
      const choices = page.getByRole('radio')
      if (await choices.count() !== 4 || !(await submit.isDisabled())) throw Error('Answer already submitted or missing choices')
      if (correct) await page.getByRole('radio',{name:expected,exact:true}).check()
      else {
        const wrong = await page.locator('#sign-answers label').allTextContents()
        await page.getByRole('radio',{name:wrong.find(text => text !== expected),exact:true}).check()
      }
      await submit.click()
      if (!(await page.locator('#sign-verdict').innerText()).includes(expected)) throw Error('Feedback has wrong meaning')
      if (!(await page.locator('#sign-source').innerText()).includes('liite 3.8, H') ||
          !(await page.locator('#sign-source').getAttribute('href')).includes('finlex.fi')) throw Error('Missing source')
      if (!await choices.first().isDisabled() || !(await page.locator('#sign-explanation').innerText())) throw Error('Mutable or incomplete feedback')
      return description
    }
    await open()
    await start()
    const missed = await answer(false)
    await button('Seuraava merkki').click()
    await answer(true)
    await button('Seuraava merkki').click()
    await answer(true)
    await button('Näytä kierroksen tulos').click()
    await page.getByRole('heading',{name:'2/3 oikein'}).waitFor()
    await button('Kertaa väärin vastatut').click()
    if (await picture.getAttribute('alt') !== missed) throw Error('Wrong retry question')
    await answer(true)
    await button('Näytä kierroksen tulos').click()
    await page.getByRole('heading',{name:'1/1 oikein'}).waitFor()
    if (!await button('Kertaa väärin vastatut').isHidden()) throw Error('Unnecessary retry')
    await button('Palaa merkkiluetteloon').click()
    await page.locator('#sign-mastery').filter({hasText:'3/3'}).waitFor()
    if (await page.getByRole('listitem').filter({hasText:'H23.'}).count() !== 2) throw Error('Category lost')
    await page.keyboard.press('Escape')
    if (!await button('Liikennemerkit').evaluate(el => el === document.activeElement)) throw Error('Lost launch focus')
    await page.reload()
    await open()
    await page.locator('#sign-mastery').filter({hasText:'3/3'}).waitFor()
    await page.getByLabel('Merkkiryhmä').selectOption('')
    await start()
    if (await page.locator('#sign-counter').innerText() !== 'Merkki 1/8') throw Error('Full round length')
    const overflow = await page.locator('#sign-library').evaluate(el => el.scrollWidth-el.clientWidth)
    if (overflow > 1 || errors.length) throw Error('Mobile layout or page error: '+[overflow,...errors])
    return { mastered:'3/3',round:8,missedRetry:true,persisted:true }
  } finally { await context.close() }
}
