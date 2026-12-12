// Use isolated tabs and retain an old draft in a tab navigated away from the game.
async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => { window.BroadcastChannel = undefined })
    const page = await context.newPage(), peer = await context.newPage(), away = await context.newPage()
    const base = await root.evaluate(() => new URL('.',location.href).href)
    const key = 'ajovuoro.theory-exam.v1'
    const ready = p => p.locator('#startup').waitFor({state:'hidden'})
    const click = (p,id) => p.locator('#'+id).click()
    async function enterExam(p) {
      await click(p,'solo-mode')
      if (!await p.locator('#tools-menu').evaluate(menu => menu.open)) await click(p,'tools-summary')
      await click(p,'open-theory-exam')
    }
    await page.goto(base)
    await ready(page)
    await enterExam(page)
    await click(page,'te-start')
    await page.locator('#te-answers input').first().check()
    await click(page,'te-leave')
    const before = await page.evaluate(key => sessionStorage.getItem(key),key)
    if (!before || JSON.parse(before).items[0].answer === undefined) throw Error('Missing saved exam answer')
    for (const tab of [peer,away]) {
      await tab.goto(base+'ajovuoro.svg')
      await tab.evaluate(([key,raw]) => {
        sessionStorage.setItem(key,raw)
        sessionStorage.setItem('another-app.draft','keep')
      },[key,before])
    }
    await peer.goto(base)
    await ready(peer)
    await click(page,'open-settings')
    await page.locator('#settings-language').selectOption(language)
    await page.locator('#data-panel summary').click()
    // Both open tabs must report failure independently when removal of their own draft fails.
    for (const tab of [page,peer]) {
      await tab.evaluate(key => {
        const remove = Storage.prototype.removeItem
        Storage.prototype.removeItem = function(name) {
          if (this === sessionStorage && name === key) throw new DOMException('Denied', 'SecurityError')
          return remove.call(this,name)
        }
      },key)
    }
    const refreshed = peer.waitForEvent('domcontentloaded')
    page.once('dialog',dialog => dialog.accept())
    await click(page,'erase-data')
    await refreshed
    const partial = {fi:'Teoriakokeen vastausten poistoa ei voitu vahvistaa',sv:'Det gick inte att bekräfta att teoriprovsvaren',en:'Some tabs may still contain theory exam answers'}
    await page.locator('#data-status').filter({hasText:partial[language]}).waitFor()
    await peer.locator('#data-status').filter({hasText:partial.fi}).waitFor()
    await away.goto(base)
    await ready(away)
    await enterExam(away)
    await away.locator('#te-start').waitFor()
    for (const tab of [page,peer,away]) {
      if (await tab.evaluate(key => sessionStorage.getItem(key),key) !== null) throw Error('Old exam survived reload')
    }
    if (await away.evaluate(() => sessionStorage.getItem('another-app.draft')) !== 'keep') throw Error('Other app data lost')

    // Exams taken after erasure are resumable. A failed reset marker must be reported even
    // if this page deleted its own exam successfully.
    await click(away,'te-start')
    await away.locator('#te-answers input').nth(1).check()
    const selected = await away.locator('#te-answers input:checked').inputValue()
    await away.reload()
    await ready(away)
    await enterExam(away)
    if (await away.locator('#te-answers input:checked').inputValue() !== selected) throw Error('New exam did not resume')
    await away.goto(base+'ajovuoro.svg')

    await page.locator('#settings-language').selectOption(language)
    await page.evaluate(() => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function(name,value) {
        if (this === localStorage && name === 'ajovuoro.data-reset') throw new DOMException('Denied','SecurityError')
        return write.call(this,name,value)
      }
    })
    page.once('dialog',dialog => dialog.accept())
    const reload = page.waitForEvent('domcontentloaded')
    await click(page,'erase-data')
    await reload
    await page.locator('#data-status').filter({hasText:partial[language]}).waitFor()
    await page.locator('#settings-language').selectOption(language)
    await page.evaluate(key => {
      const remove = Storage.prototype.removeItem
      Storage.prototype.removeItem = function(name) {
        if (name === key || name === 'ajovuoro.briefing-language') throw new DOMException('Denied','SecurityError')
        return remove.call(this,name)
      }
    },key)
    await page.addInitScript(() => {
      const remove = Storage.prototype.removeItem
      Storage.prototype.removeItem = function(name) {
        if (name === 'ajovuoro.data-removal-notice') throw new DOMException('Denied','SecurityError')
        return remove.call(this,name)
      }
    })
    const both = {fi:'Asetusten ja teoriakokeen vastausten poisto jäi kesken',sv:'Vissa inställningar och teoriprovsvar',en:'Some settings and theory exam answers may remain'}
    page.once('dialog',dialog => dialog.accept())
    await click(page,'erase-data')
    await page.locator('#data-status').filter({hasText:both[language]}).waitFor()
    page.once('dialog',dialog => dialog.accept())
    await click(page,'erase-data')
    const erased = {fi:'tiedot poistettiin',sv:'uppgifter har raderats',en:'data was deleted'}
    await page.locator('#data-status').filter({hasText:erased[language]}).waitFor()
    await away.goto(base)
    await ready(away)
    await enterExam(away)
    await away.locator('#te-start').waitFor()
    // When the shared marker is unreadable, keep a fresh exam usable in memory.
    await away.goto(base+'ajovuoro.svg')
    await away.evaluate(([key,raw]) => sessionStorage.setItem(key,raw),[key,before])
    await away.addInitScript(() => {
      const read = Storage.prototype.getItem
      Storage.prototype.getItem = function(name) {
        if (name === 'ajovuoro.data-reset') throw new DOMException('Denied','SecurityError')
        return read.call(this,name)
      }
    })
    await away.goto(base)
    await ready(away)
    await enterExam(away)
    await click(away,'te-start')
    await away.locator('#te-answers input').first().check()
    await click(away,'te-finish')
    await click(away,'te-submit')
    await away.locator('#te-result').waitFor()
    return {language,peerResetWithoutBroadcast:true,legacyDraftRemoved:true,newDraftResumed:true,failedResetRetried:true,combinedFailureReported:true,memoryOnlyExam:true}
  } finally { await context.close() }
}
