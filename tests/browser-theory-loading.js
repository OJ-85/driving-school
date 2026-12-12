// Delay the production entry chunk to exercise selection, cancellation and recovery.
async root => {
  const context = await root.context().browser().newContext({serviceWorkers:'block'})
  try {
    const page = await context.newPage()
    const errors = [], requests = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
      if (/\/assets\/theory-(practice|exam)-[^/]+\.js$/.test(request.url())) requests.push(request.url())
    })
    const button = id => page.locator('#' + id)
    let hold
    const held = new Promise(resolve => { hold = resolve })
    await page.route('**/assets/theory-practice-*.js', route => hold(route), {times:1})
    await page.goto(root.url())
    await button('open-settings').click()
    await button('settings-language').selectOption('sv')
    await page.locator('#data-panel summary').click()
    const downloading = page.waitForEvent('download')
    await button('export-data').click()
    const backup = await (await downloading).path()
    const restored = page.waitForEvent('domcontentloaded')
    await button('import-data-file').setInputFiles(backup)
    await restored
    await button('export-data').waitFor()
    await page.locator('#settings form[method="dialog"] button').click()
    await page.getByRole('button',{name:'Teoriövning',exact:true}).waitFor()
    await page.getByRole('button',{name:'Övningsprov i teori',exact:true}).waitFor()
    if (requests.length) throw Error('Changing language or restoring a backup without an exam downloaded theory')
    await button('open-theory').click()
    const route = await held
    await page.getByRole('dialog',{name:'Teoriövning'}).waitFor()
    await page.keyboard.press('Escape')
    await button('theory-loading').waitFor({state:'hidden'})
    if (!await button('open-theory').evaluate(node => node === document.activeElement)) throw Error('Cancel lost keyboard focus')
    await button('open-theory-exam').click()
    await page.getByRole('dialog',{name:'Övningsprov i teori'}).waitFor()
    await route.abort()
    await page.getByRole('button',{name:'Ladda om sidan'}).waitFor()
    await button('theory-loading-back').click()
    if (await button('theory-panel').isVisible() || await button('theory-exam-panel').isVisible()) throw Error('A cancelled panel opened')
    await button('open-theory-exam').click()
    let recover
    const retry = new Promise(resolve => { recover = resolve })
    await page.route('**/assets/theory-practice-*.js', route => recover(route), {times:1})
    await button('theory-loading-reload').click()
    await button('open-theory').click()
    const recovered = await retry
    await button('theory-loading-back').click()
    await button('open-theory-exam').click()
    await recovered.continue()
    await button('te-start').click()
    if (await button('theory-panel').isVisible()) throw Error('A late download opened the cancelled practice')
    await page.locator('#te-answers input').first().check()
    await page.reload()
    await page.getByRole('button',{name:'Fortsätt övningsprovet i teori',exact:true}).click()
    if (await page.locator('#te-answers input:checked').count() !== 1) throw Error('Reload lost the exam answer')
    if (errors.length) throw Error(errors.join('\n'))
    return {backupWithoutTheory:true, cancelled:true, recovered:true, resumed:true}
  } finally { await context.close() }
}
