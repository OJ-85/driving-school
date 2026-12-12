// Follow a timed attempt with the keyboard, including leaving and resuming it in another language.
async root => {
  const ctx = await root.context().browser().newContext({serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), field = id => page.locator('#' + id)
    const assert = (ok, message) => { if (!ok) throw Error(message) }
    const saved = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('ajovuoro.theory-exam.v1')))
    const openTools = async () => {
      await field('solo-mode').click()
      if (!await field('tools-menu').evaluate(menu => menu.open)) await field('tools-summary').click()
    }
    await page.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'))
    await page.goto(root.url())
    await field('guided-mode').click()
    await field('lesson-language').selectOption('en')
    await openTools()
    await field('open-theory-exam').click()
    await field('te-start').click()
    await field('te-answers').getByRole('radio').first().check()
    await field('te-next').click()
    const before = await saved()
    await page.clock.setFixedTime(new Date(before.deadline - 300000))
    const extend = field('te-extend')
    await extend.waitFor()
    assert(await extend.innerText() === 'Add 5 minutes', 'Missing English extension')
    await extend.focus()
    await page.keyboard.press('Enter')
    const after = await saved()
    assert(after.deadline === before.deadline + 300000, 'Keyboard extension did not add five minutes')
    assert(after.index === before.index && JSON.stringify(after.items) === JSON.stringify(before.items), 'Extension changed the attempt')
    assert(await field('te-title').evaluate(title => title === document.activeElement), 'Extension lost keyboard focus')
    await page.clock.setFixedTime(new Date(after.deadline - 60000))
    await extend.waitFor()
    await field('te-leave').click()
    await field('guided-mode').click()
    await field('lesson-language').selectOption('sv')
    await openTools()
    await field('open-theory-exam').click()
    assert(await extend.innerText() === 'Lägg till 5 minuter', 'Resumed warning uses the previous language')
    await field('te-finish').click()
    await field('te-submit').click()
    await field('te-result').waitFor()
    assert(await extend.isHidden(), 'Submitted test still offers extra time')
    await field('te-again').click()
    const fresh = await saved()
    await page.clock.setFixedTime(new Date(fresh.deadline - 60000))
    await extend.waitFor()
    // Advance the clock and activate the warning in the same event, before the next timer tick.
    await page.evaluate(deadline => {
      Date.now = () => deadline
      document.getElementById('te-extend').click()
    }, fresh.deadline)
    await field('te-result').waitFor({timeout:3000})
    assert((await saved()).ended === 'expired' && (await saved()).deadline === fresh.deadline, 'An expired test was extended')
    return {keyboardExtension:true, resumedWarning:'sv', submitted:true, expired:true}
  } finally { await ctx.close() }
}
