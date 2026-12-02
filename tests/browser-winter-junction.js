// Look left from behind the bank, then compare otherwise identical drives with and without a second check.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000 / 60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-snowbank-yield')
    if (!(await page.locator('#conditions').innerText()).includes('luminen')) throw Error('Wrong conditions')
    const click = id => page.locator('#'+id).evaluate(button => button.click())
    async function drive(again) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      return page.evaluate(again => {
        const get = id => document.getElementById(id)
        const keys = new Set()
        function hold(code, down) {
          if (keys.has(code) === down) return
          if (down) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const cues = []
        for (let t = 0; t < 1300 && get('review').hidden; t++) {
          hold('ArrowLeft', t < 20 || again && t >= 540 && t < 560)
          hold('ArrowRight', t >= 500 && t < 520)
          hold('ArrowDown', t >= 350 && t < 840)
          hold('ArrowUp', t >= 840)
          window.advanceFrame()
          if (t === 19 || t === 539) cues.push(get('description').textContent)
        }
        for (const code of keys) hold(code,false)
        return cues
      },again)
    }
    const [blocked, clear] = await drive(true)
    if (!blocked.includes('peittää') || !clear.includes('näkee')) throw Error([blocked,clear].join(' / '))
    if (!(await page.locator('#feedback-body').innerText()).includes('lumivallin ohi')) throw Error('Clean junction feedback missing')
    await drive(false)
    await click('review')
    const seek = () => page.getByRole('button',{name:/Vasen sivukatu jäi lumivallin taakse/}).evaluate(button => button.click())
    await seek()
    const tick = await page.locator('#timeline').inputValue()
    if (tick !== '936') throw Error('Wrong missed-scan frame: '+tick)
    await click('primary')
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await page.reload()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    await seek()
    const savedTick = await page.locator('#timeline').inputValue()
    if (savedTick !== tick) throw Error('Saved winter replay changed: ' + savedTick)
    return {blocked,clear,tick}
  } finally {await context.close()}
}
