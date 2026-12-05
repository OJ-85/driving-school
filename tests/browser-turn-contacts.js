// Run the production simulator at one fixed step per frame using its normal controls.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = callback => pending.push(callback)
      window.advanceTurnFrame = () => {
        time += 1000 / 60 + 0.000001
        const work = pending
        pending = []
        work.forEach(callback => callback(time))
      }
    })
    const page = await context.newPage()
    let downloads = 0
    page.on('response', r => { if (/\/assets\/rapier-[^/]+\.js$/.test(r.url()) && r.ok()) downloads++ })
    await page.goto(root.url())
    if (downloads) throw new Error('Physics loaded before a turning exercise was selected')
    const results = []
    for (const [scenario, delay, tick, title, steerAt] of [
      ['koivula-cycle-turn', 26, 255, 'Pyöräilijän sivuutus läheltä'],
      ['koivula-cycle-turn', 9, 221, 'Osuma pyöräilijään'],
      ['koivula-scooter-turn', 0, 161, 'Sähköpotkulautailija joutui jarruttamaan'],
      ['koivula-scooter-turn', 15, 215, 'Osuma sähköpotkulautailijaan'],
      ['koivula-roundabout', 24, 309, 'Kiertotilassa ajavan auton sivuutus läheltä'],
      ['koivula-left-turn', 22, 250, 'Vastaantulevan auton sivuutus läheltä · 1. auto'],
      ['koivula-left-turn', 234, 559, 'Vastaantulevan auton sivuutus läheltä · 2. auto'],
      ['koivula-left-turn', 0, 198, 'Osuma vastaantulevaan autoon · 1. auto'],
      ['koivula-left-turn', 240, 560, 'Osuma vastaantulevaan autoon · 2. auto'],
      ['koivula-cycle-turn', 330, 573, 'Käännös poistui ajoreitiltä', 544],
      ['koivula-scooter-turn', 9, 222, 'Sähköpotkulautailijan sivuutus läheltä'],
    ]) {
      await page.getByLabel('Valitse harjoitus').selectOption(scenario)
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, { polling: 25 })
      await page.evaluate(({delay, steerAt}) => {
        const get = id => document.getElementById(id)
        const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
        get('primary').click()
        window.advanceTurnFrame()
        for (let i = 0; i < 1000 && get('review').hidden; i++) {
          const cue = get('description').textContent
          if (i === 0 || i === delay) {
            key('ArrowDown', i < delay)
            key('ArrowUp', i >= delay)
          }
          key('KeyA', cue.startsWith('Ohjaa vasemmalle'))
          key('KeyD', steerAt === undefined ? cue.startsWith('Ohjaa oikealle') : i >= steerAt)
          window.advanceTurnFrame()
        }
        if (get('review').hidden) throw new Error('Drive did not reach feedback')
        get('review').click()
      }, {delay, steerAt})
      const event = page.locator('#rule-events').getByRole('button', { name: new RegExp(title) })
      await event.evaluate(button => button.click())
      const timeline = page.locator('#timeline')
      const end = Number(await timeline.getAttribute('max'))
      const closePass=title.includes('sivuutus läheltä')
      if (closePass) {
        const detail=await event.locator('..').locator('p').innerText()
        if (!/Väli oli .* cm ja ajonopeus .* km\/h/.test(detail)) throw Error('Missing clearance: '+detail)
      }
      const forcedBraking = scenario === 'koivula-scooter-turn' && delay === 0
      if (Number(await timeline.inputValue()) !== tick || (forcedBraking || closePass ? end <= tick : end !== tick)) {
        throw new Error('Replay tick mismatch for ' + title)
      }
      results.push({ title, tick })
      await page.getByRole('button', { name: 'Palaa palautteeseen' }).evaluate(button => button.click())
    }
    if (downloads !== 1) throw new Error('Expected one shared physics download, got ' + downloads)
    await page.locator('#open-settings').evaluate(button=>button.click())
    await page.locator('#settings-language').selectOption('sv')
    await page.locator('#settings form[method="dialog"] button').evaluate(button=>button.click())
    await page.locator('#rule-events').filter({hasText:'Nära kollision med en elsparkcyklist'}).waitFor()
    await page.reload()
    await page.locator('#startup').waitFor({state:'hidden'})
    await page.locator('#open-settings').evaluate(button=>button.click())
    await page.locator('#settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(button=>button.click())
    await page.locator('#open-history').evaluate(button=>button.click())
    await page.locator('#history-replay').evaluate(button=>button.click())
    const saved=page.locator('#rule-events').getByRole('button',{name:/Near miss with the e-scooter rider/})
    await saved.evaluate(button=>button.click())
    const detail=await saved.locator('..').locator('p').innerText()
    if(Number(await page.locator('#timeline').inputValue())!==222 || !detail.includes('Clearance was 29 cm at 32 km/h')) throw Error('Saved scooter pass changed: '+detail)
    return { contacts: results, saved:detail, downloads }
  } finally { await context.close() }
}
