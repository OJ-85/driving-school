// Compare the drawn live and replay layers at the same simulation tick.
async root => {
  const context = await root.context().browser().newContext({ viewport: { width:1280, height:800 } })
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.debugFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    let downloads = 0
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => { if (/developer-view-[^/]+\.js$/.test(r.url()) && r.ok()) downloads++ })
    await page.goto(root.url())
    await page.locator('#startup').waitFor({state:'hidden'})
    if (downloads || await page.locator('#developer-toggle').isVisible()) throw Error('Developer view loaded on ordinary entry')
    await page.goto(root.url().split('?')[0] + '?debug=1')
    await page.locator('#developer-view').waitFor()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-left-turn')
    await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
    const result = await page.evaluate(() => {
      const byId = id => document.getElementById(id)
      const frame = () => window.debugFrame()
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles:true}))
      const picture = () => byId('developer-map').toDataURL()
      const expect = (ok, message) => { if (!ok) throw Error(message) }
      byId('primary').click(); frame()
      for (let i=0; i<800 && byId('review').hidden; i++) {
        const cue = byId('description').textContent
        if (!i) key('ArrowUp',true)
        key('KeyA',cue.startsWith('Ohjaa vasemmalle'))
        key('KeyD',cue.startsWith('Ohjaa oikealle'))
        frame()
      }
      const liveEvents = byId('developer-events').textContent
      expect(liveEvents.includes('198 · Osuma vastaantulevaan autoon'), 'Missing live contact at tick 198')
      expect(byId('developer-traffic').textContent.includes('Vastaantuleva'), 'Missing actor intention')
      const hasMarker = () => {
        const canvas = byId('developer-map')
        const {data} = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
        for (let i=0; i<data.length; i+=4) if (data[i] === 255 && data[i+1] === 141 && data[i+2] === 171) return true
        return false
      }
      expect(hasMarker(), 'Missing drawn event marker')
      const live = picture()
      byId('review').click()
      const slider = byId('timeline')
      const seek = tick => { slider.value=String(tick); slider.dispatchEvent(new Event('input')); frame() }
      seek(198)
      expect(liveEvents === byId('developer-events').textContent && picture() === live, 'Replay map differs from live tick')
      seek(0)
      expect(!byId('developer-events').textContent.includes('Osuma') && picture() !== live && !hasMarker(), 'Future event on rewound map')
      const local = picture()
      const zoom = byId('developer-extent')
      zoom.value = 'network'; zoom.dispatchEvent(new Event('change')); frame()
      expect(picture() !== local, 'Network extent did not change')
      byId('developer-toggle').click(); expect(byId('developer-view').hidden,'Map still open')
      byId('developer-toggle').click(); frame(); expect(!byId('developer-view').hidden,'Map did not reopen')
      return {contact:198, matchingPixels:true, rewind:true, extent:true}
    })
    if (downloads !== 1 || errors.length) throw Error('Developer downloads ' + downloads + ' · ' + errors.join(', '))
    return result
  } finally {await context.close()}
}
