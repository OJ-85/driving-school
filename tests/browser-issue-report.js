async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('language') || 'fi')
  const labels = {
    fi: {guided:'Opetuspolku', resumeDrive:'Jatka ajoa', paused:'Tauko', startDrive:'Aloita harjoitus', choose:'Valitse harjoitus', open:'Ilmoita virheestä', feedback:'Ilmoita palautteen virheestä', close:'Sulje', select:'Ajohetki tai arvioitava tapahtuma', note:'Mitä tapahtui ja mitä odotit?', download:'Lataa raportti', draft:'Avaa luonnos GitHubissa', required:'Kuvaile havaitsemasi ongelma.', tick:'askel', saved:'Tallennettu uusinta', startup:'3D-näkymän avaaminen epäonnistui', start:'Aloita tehtävä', finish:'Päätä tarkastus', inspection:'Lähtötarkastus jäi kesken'},
    sv: {guided:'Lektionsplan', resumeDrive:'Fortsätt köra', paused:'Paus', startDrive:'Starta övningen', choose:'Välj övning', open:'Rapportera ett fel', feedback:'Rapportera ett fel i responsen', close:'Stäng', select:'Tidpunkt eller händelse', note:'Vad hände och vad förväntade du dig?', download:'Ladda ner rapporten', draft:'Öppna utkast i GitHub', required:'Beskriv problemet du upptäckte.', tick:'steg', saved:'Sparad repris', startup:'3D-vyn kunde inte öppnas', start:'Starta uppgiften', finish:'Avsluta kontrollen', inspection:'Kontrollen före start blev ofullständig'},
    en: {guided:'Learning path', resumeDrive:'Resume driving', paused:'Paused', startDrive:'Start exercise', choose:'Choose an exercise', open:'Report an issue', feedback:'Report a feedback issue', close:'Close', select:'Driving moment or assessed event', note:'What happened and what did you expect?', download:'Download report', draft:'Open draft on GitHub', required:'Describe the problem you noticed.', tick:'tick', saved:'Saved replay', startup:'3D view failed to open', start:'Start task', finish:'Finish inspection', inspection:'Pre-drive inspection incomplete'},
  }
  const copy = labels[language]
  const citation = {
    fi: {act:'Tieliikennelaki 729/2018, 5 ja 29 § sekä harjoituksen tilannenopeustavoite', date:'Lakiviite tarkistettu ', goal:'Harjoitusradan tavoite', locale:'fi-FI'},
    sv: {act:'Vägtrafiklag 729/2018, 5 och 29 § samt övningens hastighetsmål', date:'Laghänvisningen kontrollerad ', goal:'Mål på övningsbanan', locale:'sv-FI'},
    en: {act:'Road Traffic Act 729/2018 (in Finnish), sections 5 and 29 and the speed target for this exercise', date:'Legal reference checked ', goal:'Practice course objective', locale:'en-GB'},
  }[language]
  const url = language === 'sv' ? 'https://www.finlex.fi/sv/lagstiftning/2018/729' : 'https://www.finlex.fi/fi/lainsaadanto/2018/729'
  const school = {
    fi: {limit:'Kevennä kaasua',children:'Vauhti lasten lähellä',advice:'Hidasta jo ennen'},
    sv: {limit:'Släpp gasen',children:'För hög fart nära barnen',advice:'Sänk farten innan'},
    en: {limit:'Ease off the accelerator',children:'Too fast near the children',advice:'Slow down before'},
  }[language]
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
    await button('Asetukset').click()
    await page.locator('#settings-language').selectOption(language)
    await button(copy.close).click()
    const dialog = page.getByRole('dialog', { name: copy.open })
    const picker = dialog.getByLabel(copy.select)
    const note = dialog.getByLabel(copy.note)
    const write = 'Näyttikö peli väärän palautteen? A & B + 1'
    async function download() {
      const file = page.waitForEvent('download')
      await dialog.getByRole('button', { name: copy.download }).click()
      const stream = await (await file).createReadStream()
      stream.setEncoding('utf8')
      let body = ''
      for await (const chunk of stream) body += chunk
      return JSON.parse(body)
    }
    await page.getByLabel(copy.choose).selectOption('koivula-school-zone')
    await button(copy.startDrive).click()
    await page.keyboard.down('ArrowUp')
    await page.locator('#instructor-remark').filter({ hasText: school.limit }).waitFor()
    await button(copy.open).click()
    await page.keyboard.up('ArrowUp')
    await note.fill('   ')
    await button(copy.draft).click()
    if (await note.evaluate(input => input.validationMessage) !== copy.required || drafts) throw new Error('Empty report submitted')
    await page.keyboard.press('Escape')
    await page.getByRole('heading', { name: copy.paused, exact: true }).waitFor()
    await button(copy.resumeDrive).click()
    await page.keyboard.down('ArrowUp')
    await page.locator('#review').waitFor()
    await page.keyboard.up('ArrowUp')
    await button(copy.feedback).click()
    const children = picker.locator('option').filter({ hasText: school.children })
    await picker.selectOption(await children.getAttribute('value'))
    await note.fill(write)
    const report = await download()
    const checked = citation.date + new Date(report.event.lawCheckedOn + 'T00:00:00Z').toLocaleDateString(citation.locale, {timeZone:'UTC'})
    if (!report.event.lawCheckedOn || !report.context.some(line => line.endsWith(citation.act)) ||
      !report.context.includes(checked) || !report.context.includes(url) ||
      await dialog.locator('#issue-context').textContent() !== report.context.join('\n')) throw Error('Missing localised source in issue preview or download')
    if (drafts || report.language !== language || report.description !== write || report.replay.scenarioId !== 'koivula-school-zone' ||
      report.event.title !== 'Vauhti lasten lähellä' || report.tick !== report.event.tick ||
      !report.replay.runs.some(run => run.input.gas) ||
      report.replay.runs.reduce((ticks, run) => ticks + run.ticks, 0) < report.tick) throw new Error('Incorrect diagnostic export')
    const newTab = context.waitForEvent('page')
    await button(copy.draft).click()
    const draft = await newTab
    await draft.waitForURL('https://github.com/OJ-85/driving-school/issues/new?**')
    const query = await draft.evaluate(() => Object.fromEntries(new URL(location.href).searchParams))
    const body = query.body.replace(/\r\n/g, '\n')
    if (drafts !== 1 || !query.title.includes(school.children) ||
      ![write, school.children, school.advice, '(' + copy.tick + ' ' + report.tick + ')', report.build].every(value => body.includes(value)) ||
      body !== write + '\n\n' + report.context.join('\n') || Object.keys(query).sort().join() !== 'body,title') throw new Error('Incorrect GitHub draft')
    await draft.close()
    await dialog.getByRole('button', { name: copy.close }).click()
    await page.getByLabel(copy.choose).selectOption('koivula-pedestrian')
    await page.locator('#open-history').click()
    await page.locator('#history-replay').click()
    await page.locator('#jump').click()
    const tick = Number(await page.locator('#timeline').inputValue())
    await button(copy.feedback).click()
    await note.fill('Tallennetun ajon tarkistus')
    const archived = await download()
    if (archived.view !== 'Tallennettu uusinta' || !archived.context[0].includes(copy.saved) || archived.replay.scenarioId !== report.replay.scenarioId ||
      archived.tick !== tick || JSON.stringify(report.replay) !== JSON.stringify(archived.replay)) throw new Error('Archived replay reported a different drive')
    await picker.selectOption(await picker.locator('option').filter({ hasText: school.children }).getAttribute('value'))
    const saved = await download()
    if (saved.tick !== report.tick || !saved.context.some(line => line.endsWith(citation.act)) ||
      !saved.context.includes(checked) || !saved.context.includes(url)) throw Error('Archived replay lost its reviewed source')
    await page.reload()
    await button(copy.guided).click()
    await button(copy.start).click()
    await button(copy.finish).click()
    await button(copy.feedback).click()
    const inspection = picker.locator('option').filter({hasText:copy.inspection})
    await picker.selectOption(await inspection.getAttribute('value'))
    await note.fill('Test & ÅÄÖ')
    const guided = await download()
    if (!guided.context.some(line => line.endsWith(citation.goal)) || guided.context.some(line => line.includes('finlex.fi') || line.includes(citation.date)))
      throw Error('Course objective mislabelled as a reviewed law')
    if (guided.event.title !== 'Lähtötarkastus jäi kesken' || !guided.context.some(line => line.includes(copy.inspection)) ||
      guided.replay.scenarioId !== 'course-inspection' || guided.event.tick !== guided.tick) throw Error('Translated event lost its recorded evidence')
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
        return type === 'webgl2' ? null : get.call(this, type, ...rest)
      }
    })
    await page.reload()
    await page.locator('#scene-error').waitFor()
    if (await page.locator('#scene-error').getAttribute('lang') !== language) throw Error('Wrong startup error language')
    await page.locator('#scene-error summary').click()
    const reason = await page.locator('#scene-error-detail').innerText()
    if (!/WebGL/i.test(reason)) throw Error('Missing WebGL diagnostic')
    await button(copy.open).click()
    await note.fill('3D-näkymä ei avautunut')
    const startup = await download()
    if (!startup.context[0].includes(copy.startup) || !startup.context[0].includes(reason) || !startup.view.includes('3D-näkymän avaaminen epäonnistui') || startup.tick !== 0 ||
      startup.replay.runs.length) throw new Error('Startup issue unavailable')
    return { selectedRule: report.event.title, replayTick: tick, draftVerified: true, downloadVerified: true, archivedReplayVerified: true, startupError: true }
  } finally { await context.close() }
}
