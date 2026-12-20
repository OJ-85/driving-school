// Sample the driving cues every four ticks. Held keys have limited lock at speed,
// so release the accelerator at the indicated speed on each approach.
async root => {
  // Eleven drives share one physics download. Keep the software renderer caught up
  // with the four-tick clock before navigating away from the last drive.
  const context = await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = callback => pending.push(callback)
      window.advanceTurnFrame = (ticks=1) => {
        time += ticks * (1000 / 60 + 0.000001)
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
    for (const [scenario, delay, limit, tick, title, steerAt] of [
      // Reuse the recorded steering times while ignoring the instructor's warnings.
      ['koivula-cycle-turn', 12, 18, 246, 'Pyöräilijän sivuutus läheltä',188],
      ['koivula-cycle-turn', 0, 18, 235, 'Osuma pyöräilijään',172],
      ['koivula-scooter-turn', 0, 23, 183, 'Sähköpotkulautailija joutui jarruttamaan',120],
      ['koivula-scooter-turn', 0, 18, 236, 'Osuma sähköpotkulautailijaan',172],
      ['koivula-roundabout', 4, 20, 229, 'Kiertotilassa ajavan auton sivuutus läheltä'],
      ['koivula-left-turn', 0, 22, 234, 'Vastaantulevan auton sivuutus läheltä · 1. auto',188],
      ['koivula-left-turn', 256, 18, 592, 'Vastaantulevan auton sivuutus läheltä · 2. auto',544],
      ['koivula-left-turn', 0, 25, 223, 'Osuma vastaantulevaan autoon · 1. auto',172],
      ['koivula-left-turn', 188, 18, 548, 'Osuma vastaantulevaan autoon · 2. auto',476],
      ['koivula-cycle-turn', 8, 18, 255, 'Käännös poistui ajoreitiltä',184],
      ['koivula-scooter-turn', 8, 18, 247, 'Sähköpotkulautailijan sivuutus läheltä',184],
    ]) {
      await page.getByLabel('Valitse harjoitus').selectOption(scenario)
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, { polling: 25 })
      await page.evaluate(({delay, limit, steerAt, left}) => {
        const get = id => document.getElementById(id)
        const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
        get('primary').click()
        window.advanceTurnFrame()
        const gl = document.querySelector('canvas').getContext('webgl2')
        for (let i = 0; i < 1000 && get('review').hidden; i+=4) {
          const cue = get('description').textContent
          key('ArrowDown', i < delay)
          key('ArrowUp', i >= delay && Number(get('speed').textContent)<limit)
          key('KeyA', left ? i >= steerAt : cue.startsWith('Ohjaa vasemmalle'))
          key('KeyD', !left && steerAt !== undefined ? i >= steerAt : cue.startsWith('Ohjaa oikealle'))
          window.advanceTurnFrame(4)
        }
        if (get('review').hidden) throw new Error('Drive did not reach feedback')
        // Finish queued GPU work before starting the next drive or reloading.
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        if (gl.isContextLost()) throw Error('WebGL context lost during the turn')
        get('review').click()
      }, {delay, limit, steerAt, left:scenario==='koivula-left-turn'})
      const event = page.locator('#rule-events').getByRole('button', { name: new RegExp(title) })
      if(await event.count()!==1) throw Error(title+' missing from '+await page.locator('#rule-events').innerText())
      await event.evaluate(button => button.click())
      const timeline = page.locator('#timeline')
      const end = Number(await timeline.getAttribute('max'))
      const closePass=title.includes('sivuutus läheltä')
      const citation=event.locator('..').locator('p')
      if (closePass) {
        const detail=await citation.innerText()
        if (!/Väli oli .* cm ja ajonopeus .* km\/h/.test(detail)) throw Error('Missing clearance: '+detail)
        if (await citation.locator('time,a').count()) throw Error('Exercise clearance shown as law')
      } else {
        if (await citation.locator('time').getAttribute('datetime')!=='2026-12-15' ||
          await citation.locator('a').getAttribute('href')!=='https://www.finlex.fi/fi/lainsaadanto/2018/729')
          throw Error('Missing turn source for '+title)
        if (scenario==='koivula-scooter-turn' && !(await citation.locator('a').innerText()).includes('ja 52 §'))
          throw Error('Missing light electric vehicle reference')
      }
      const forcedBraking = title.includes('joutui jarruttamaan')
      if (Number(await timeline.inputValue()) !== tick || (forcedBraking || closePass ? end <= tick : end !== tick)) {
        throw new Error('Replay tick mismatch for ' + title+' at '+await timeline.inputValue()+' of '+end)
      }
      results.push({ title, tick })
      await page.getByRole('button', { name: 'Palaa palautteeseen' }).evaluate(button => button.click())
    }
    if (downloads !== 1) throw new Error('Expected one shared physics download, got ' + downloads)
    await page.locator('#open-settings').evaluate(button=>button.click())
    await page.locator('#settings-language').selectOption('sv')
    await page.locator('#settings form[method="dialog"] button').evaluate(button=>button.click())
    await page.locator('#rule-events').filter({hasText:'Nära kollision med en elsparkcyklist'}).waitFor()
    await page.locator('#history-save-status').waitFor({state:'hidden'})
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#startup').waitFor({state:'hidden'})
    await page.locator('#open-settings').evaluate(button=>button.click())
    await page.locator('#settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(button=>button.click())
    await page.locator('#open-history').evaluate(button=>button.click())
    await page.locator('#history-replay').waitFor()
    await page.locator('#history-replay').evaluate(button=>button.click())
    const saved=page.locator('#rule-events').getByRole('button',{name:/Near miss with the e-scooter rider/})
    await saved.evaluate(button=>button.click())
    const detail=await saved.locator('..').locator('p').innerText()
    if(Number(await page.locator('#timeline').inputValue())!==247 || !detail.includes('Clearance was 5 cm at 18 km/h')) throw Error('Saved scooter pass changed: '+detail)
    return { contacts: results, saved:detail, downloads }
  } finally { await context.close() }
}
