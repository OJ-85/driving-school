// Follow the learner-visible cues and complete the closed-course lessons in order.
async page => {
  const context = await page.context().browser().newContext()
  const learner = await context.newPage()
  learner.setDefaultTimeout(20000)
  try {
    await learner.goto(page.url())
    const button = name => learner.getByRole('button', { name, exact: true })
    const cue = learner.locator('#description')
    const gear = learner.locator('#gear')
    const keyboard = learner.keyboard
    const start = () => button('Aloita tehtävä').click()
    const next = async n => {
      await learner.getByRole('heading', { name: 'Tunti ' + (n - 1) + ' suoritettu' }).waitFor()
      await button('Siirry tunnille ' + n).click()
    }
    const selectGear = async (key, value) => {
      await keyboard.down('ArrowDown')
      await keyboard.press(key)
      await gear.filter({ hasText: value }).waitFor()
      await keyboard.up('ArrowDown')
    }
    const look = async (key, label) => {
      await keyboard.down(key)
      await learner.locator('#gaze').filter({ hasText: label }).waitFor()
      await keyboard.up(key)
    }
    await button('Opetuspolku').click()
    await start()
    await button('Päätä tarkastus').click()
    await learner.locator('#feedback-body').filter({ hasText: 'ovi, istuin, turvavyö, peilit' }).waitFor()
    await button('Yritä uudelleen').click()
    await button('Sulje ovi').click()
    await button('Korkea').click()
    await button('Kiinnitä vyö').click()
    await look('1', 'Vasen sivupeili')
    await look('2', 'Taustapeili')
    await look('3', 'Oikea sivupeili')
    await button('Päätä tarkastus').click()
    await button('Katso uusinta').click()
    await learner.getByLabel('Katsehavainnot').selectOption({ index: 1 })
    await learner.getByRole('button', { name: 'Korkea', pressed: true }).waitFor()
    await button('Palaa palautteeseen').click()
    await next(2)
    await start()
    await selectGear('8', 'D')
    await keyboard.down('ArrowUp')
    await learner.waitForFunction(() => /keskelle [56] m\./.test(document.getElementById('description').textContent))
    await keyboard.up('ArrowUp')
    await keyboard.down('ArrowDown')
    await next(3)
    await keyboard.up('ArrowDown')
    await start()
    await selectGear('8', 'D')
    const held = new Set()
    const hold = async (key, on) => {
      if (on && !held.has(key)) { await keyboard.down(key); held.add(key) }
      if (!on && held.has(key)) { await keyboard.up(key); held.delete(key) }
    }
    const limit = Date.now() + 40000
    while (!(await button('Katso uusinta').isVisible()) && Date.now() < limit) {
      const guide = await cue.innerText()
      const speed = Number(await learner.locator('#speed').innerText())
      const brake = /keskelle [01] m\./.test(guide)
      await hold('a', guide.includes('(A)'))
      await hold('d', guide.includes('(D)'))
      await hold('ArrowUp', !brake && speed < 10)
      await hold('ArrowDown', brake)
      await learner.waitForTimeout(45)
    }
    for (const key of held) await keyboard.up(key)
    await next(4)
    await start()
    await look('2', 'Taustapeili')
    await look('e', 'Oikean olan yli')
    await selectGear('6', 'R')
    await keyboard.down('ArrowUp')
    await cue.filter({ hasText: 'siniseen ruutuun ja valitse' }).waitFor()
    await keyboard.up('ArrowUp')
    await keyboard.down('ArrowDown')
    await learner.waitForFunction(() => document.getElementById('speed').textContent === '0')
    await learner.waitForTimeout(150)
    await keyboard.press('5')
    await keyboard.up('ArrowDown')
    await next(5)
    await learner.reload()
    await button('Opetuspolku').click()
    if (await learner.getByLabel('Valitse oppitunti').inputValue() !== '5') throw new Error('Resume did not reach lesson 5')
    return { completed: [1, 2, 3, 4], resumedLesson: 5, inspectionReplay: true }
  } catch (error) {
    throw new Error(String(error) + '\n' + await learner.locator('aside').innerText())
  } finally { await context.close() }
}
