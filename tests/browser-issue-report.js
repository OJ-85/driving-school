async root => {
  const context = await root.context().browser().newContext({ viewport: { width: 390, height: 844 } })
  try {
    let drafts = 0
    await context.route('https://github.com/**', route => {
      drafts++
      return route.fulfill({ contentType: 'text/html', body: '<title>Issue draft</title>' })
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const button = name => page.getByRole('button', { name, exact: true })
    const dialog = page.getByRole('dialog', { name: 'Ilmoita virheestä' })
    const picker = dialog.getByLabel('Ajohetki tai arvioitava tapahtuma')
    const note = dialog.getByLabel('Mitä tapahtui ja mitä odotit?')
    const write = 'Näyttikö peli väärän palautteen? A & B + 1'
    async function download() {
      const file = page.waitForEvent('download')
      await dialog.getByRole('button', { name: 'Lataa raportti' }).click()
      const stream = await (await file).createReadStream()
      stream.setEncoding('utf8')
      let body = ''
      for await (const chunk of stream) body += chunk
      return JSON.parse(body)
    }
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-school-zone')
    await button('Aloita harjoitus').click()
    await page.keyboard.down('ArrowUp')
    await page.locator('#instructor-remark').filter({ hasText: 'Kevennä kaasua' }).waitFor()
    await button('Ilmoita virheestä').click()
    await page.keyboard.up('ArrowUp')
    await note.fill('   ')
    await button('Avaa luonnos GitHubissa').click()
    if (!await note.evaluate(input => !input.validity.valid) || drafts) throw new Error('Empty report submitted')
    await page.keyboard.press('Escape')
    await page.getByRole('heading', { name: 'Tauko', exact: true }).waitFor()
    await button('Jatka ajoa').click()
    await page.keyboard.down('ArrowUp')
    await button('Katso uusinta').waitFor()
    await page.keyboard.up('ArrowUp')
    await button('Ilmoita palautteen virheestä').click()
    const children = picker.locator('option').filter({ hasText: 'Vauhti lasten lähellä' })
    await picker.selectOption(await children.getAttribute('value'))
    await note.fill(write)
    const report = await download()
    if (drafts || report.description !== write || report.replay.scenarioId !== 'koivula-school-zone' ||
      report.event.title !== 'Vauhti lasten lähellä' || report.tick !== report.event.tick ||
      !report.replay.runs.some(run => run.input.gas) ||
      report.replay.runs.reduce((ticks, run) => ticks + run.ticks, 0) < report.tick) throw new Error('Incorrect diagnostic export')
    const newTab = context.waitForEvent('page')
    await button('Avaa luonnos GitHubissa').click()
    const draft = await newTab
    await draft.waitForURL('https://github.com/OJ-85/driving-school/issues/new?**')
    const query = await draft.evaluate(() => Object.fromEntries(new URL(location.href).searchParams))
    const body = query.body
    if (drafts !== 1 || !query.title.includes(report.event.title) ||
      ![write, report.event.section, report.event.tip, '(askel ' + report.tick + ')', report.build].every(value => body.includes(value)) ||
      Object.keys(query).sort().join() !== 'body,title') throw new Error('Incorrect GitHub draft')
    await draft.close()
    await dialog.getByRole('button', { name: 'Sulje' }).click()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-pedestrian')
    await button('Edistyminen').click()
    await button('Katso tallennettu uusinta').click()
    await button('Näytä virhehetki').click()
    const tick = Number(await page.locator('#timeline').inputValue())
    await button('Ilmoita palautteen virheestä').click()
    await note.fill('Tallennetun ajon tarkistus')
    const archived = await download()
    if (archived.view !== 'Tallennettu uusinta' || archived.replay.scenarioId !== report.replay.scenarioId ||
      archived.tick !== tick || JSON.stringify(report.replay) !== JSON.stringify(archived.replay)) throw new Error('Archived replay reported a different drive')
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
        return type === 'webgl2' ? null : get.call(this, type, ...rest)
      }
    })
    await page.reload()
    await page.locator('#scene-error').waitFor()
    await button('Ilmoita virheestä').click()
    await note.fill('3D-näkymä ei avautunut')
    const startup = await download()
    if (!startup.view.includes('3D-näkymän avaaminen epäonnistui') || startup.tick !== 0 ||
      startup.replay.runs.length) throw new Error('Startup issue unavailable')
    return { selectedRule: report.event.title, replayTick: tick, draftVerified: true, downloadVerified: true, archivedReplayVerified: true, startupError: true }
  } finally { await context.close() }
}
