// Complete a mobile sign round, repeat a missed sign, then check saved results and catalog focus.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:390,height:844},hasTouch:true})
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror',e => errors.push(e.message))
    await page.goto(root.url())
    const button = name => page.getByRole('button',{name,exact:true})
    const signIds = new Map()
    const open = async () => {
      await button('Liikennemerkit').click()
      await selectGroup('H',47)
    }
    const selectGroup = async (group,count) => {
      await page.getByLabel('Merkkiryhmä').selectOption(group)
      const entries = await page.locator('#sign-library li').evaluateAll(rows =>
        rows.map(row=>[row.querySelector('img').src,row.querySelector('span').textContent]))
      signIds.clear()
      for (const [src,id] of entries) signIds.set(src,id)
      if (signIds.size!==count) throw Error('Incomplete sign group '+group)
    }
    const start = () => button('Harjoittele merkkejä').click()
    const submit = button('Tarkista vastaus')
    const picture = page.locator('#sign-picture img')
    async function answer(correct,annex="liite 3.8, H") {
      const description = await picture.getAttribute('alt')
      const id = signIds.get(await picture.evaluate(img=>img.src))
      const expected = await page.locator('#sign-answers input').evaluateAll((inputs,id) =>
        inputs.find(input=>input.value===id)?.labels[0].textContent,id)
      if (!id || !expected) throw Error('No matching answer for plate '+id)
      const choices = page.getByRole('radio')
      if (await choices.count() !== 4 || !(await submit.isDisabled())) throw Error('Answer already submitted or missing choices')
      if (correct) await page.getByRole('radio',{name:expected,exact:true}).check()
      else {
        const wrong = await page.locator('#sign-answers label').allTextContents()
        await page.getByRole('radio',{name:wrong.find(text => text !== expected),exact:true}).check()
      }
      await submit.click()
      if (!(await page.locator('#sign-verdict').innerText()).includes(expected)) throw Error('Feedback has wrong meaning')
      if (!(await page.locator('#sign-source').innerText()).includes(annex) ||
          !(await page.locator('#sign-source').getAttribute('href')).includes('finlex.fi')) throw Error('Missing source')
      if (!await choices.first().isDisabled() || !(await page.locator('#sign-explanation').innerText())) throw Error('Mutable or incomplete feedback')
      return description
    }
    await open()
    await start()
    const missed = await answer(false)
    for (let i=1;i<8;i++) {
      await button('Seuraava merkki').click()
      await answer(true)
    }
    await button('Näytä kierroksen tulos').click()
    await page.getByRole('heading',{name:'7/8 oikein'}).waitFor()
    await button('Kertaa väärin vastatut').click()
    if (await picture.getAttribute('alt') !== missed) throw Error('Wrong retry question')
    await answer(true)
    await button('Näytä kierroksen tulos').click()
    await page.getByRole('heading',{name:'1/1 oikein'}).waitFor()
    if (!await button('Kertaa väärin vastatut').isHidden()) throw Error('Unnecessary retry')
    await button('Palaa merkkiluetteloon').click()
    await page.locator('#sign-mastery').filter({hasText:'8/47'}).waitFor()
    if (await page.getByRole('listitem').filter({hasText:'H23.'}).count() !== 2) throw Error('Category lost')
    await page.keyboard.press('Escape')
    if (!await button('Liikennemerkit').evaluate(el => el === document.activeElement)) throw Error('Lost launch focus')
    await page.reload()
    await open()
    await page.locator('#sign-mastery').filter({hasText:'8/47'}).waitFor()
    await selectGroup('F',84)
    await start()
    await page.getByRole('heading',{name:'Mitä tämä opastusmerkki kertoo?'}).waitFor()
    await answer(true,'liite 3.6, F')
    await button('Palaa merkkiluetteloon').click()
    await page.locator('#sign-mastery').filter({hasText:'1/84'}).waitFor()
    await selectGroup('I',26)
    await start()
    await answer(true,'liite 3.9, I')
    await button('Palaa merkkiluetteloon').click()
    await page.locator('#sign-mastery').filter({hasText:'1/26'}).waitFor()
    await page.getByLabel('Merkkiryhmä').selectOption('')
    await start()
    if (await page.locator('#sign-counter').innerText() !== 'Merkki 1/8') throw Error('Full round length')
    const overflow = await page.locator('#sign-library').evaluate(el => el.scrollWidth-el.clientWidth)
    if (overflow > 1 || errors.length) throw Error('Mobile layout or page error: '+[overflow,...errors])
    return { mastered:'8/47',round:8,missedRetry:true,persisted:true }
  } finally { await context.close() }
}
