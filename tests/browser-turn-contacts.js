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
      ['koivula-cycle-turn', 9, 221, 'Osuma pyöräilijään'],
      ['koivula-scooter-turn', 0, 161, 'Sähköpotkulautailija joutui jarruttamaan'],
      ['koivula-scooter-turn', 15, 215, 'Osuma sähköpotkulautailijaan'],
      ['koivula-left-turn', 0, 198, 'Osuma vastaantulevaan autoon · 1. auto'],
      ['koivula-left-turn', 240, 560, 'Osuma vastaantulevaan autoon · 2. auto'],
      ['koivula-cycle-turn', 330, 573, 'Käännös poistui ajoreitiltä', 544],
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
      const forcedBraking = scenario === 'koivula-scooter-turn' && delay === 0
      if (Number(await timeline.inputValue()) !== tick || (forcedBraking ? end <= tick : end !== tick)) {
        throw new Error('Replay tick mismatch for ' + title)
      }
      results.push({ title, tick })
      await page.getByRole('button', { name: 'Palaa palautteeseen' }).evaluate(button => button.click())
    }
    if (downloads !== 1) throw new Error('Expected one shared physics download, got ' + downloads)
    return { contacts: results, downloads }
  } finally { await context.close() }
}
