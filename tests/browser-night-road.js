// Drive the rural encounter with real keyboard actions and reopen the saved sighting.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    await page.getByLabel('Valitse harjoitus').selectOption('metsatie-night-meeting')
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    await click('primary')
    await page.keyboard.down('ArrowUp')
    const beams = await page.evaluate(() => {
      const beam = document.getElementById('beam')
      const canvas = document.querySelector('canvas')
      function sample() {
        const image = document.createElement('canvas')
        image.width = 120
        image.height = 80
        const ctx = image.getContext('2d')
        ctx.drawImage(canvas,0,0,120,80)
        const {data} = ctx.getImageData(48,35,24,11)
        let sum = 0
        for (let i=0; i<data.length; i+=4) sum += data[i]+data[i+1]+data[i+2]
        return sum
      }
      window.advanceFrame()
      const high = sample()
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyH'}))
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyH'}))
      window.advanceFrame()
      if (beam.textContent !== 'Lähivalot') throw Error('Headlight switch did not dip the beams')
      return { high,low:sample() }
    })
    if (beams.high <= beams.low*1.1) throw Error('High beams failed to illuminate the road: '+JSON.stringify(beams))
    const advance = n => page.evaluate(n => { for (let i=0; i<n; i++) window.advanceFrame() },n)
    await advance(590)
    await page.keyboard.press('h')
    await advance(1)
    await page.keyboard.press('f')
    await advance(1)
    if (!(await page.locator('#description').textContent()).includes('Jalankulkija havaittu')) throw Error('Missing sighting')
    await advance(460)
    await page.keyboard.up('ArrowUp')
    await page.getByRole('heading',{name:'Turvallinen kohtaaminen pimeässä'}).waitFor()
    await click('review')
    const sighting = await page.locator('#observations option').filter({hasText:'Jalankulkija havaittu'}).getAttribute('value')
    async function seek() {
      await page.locator('#observations').selectOption(sighting)
      if (await page.locator('#timeline').inputValue() !== sighting || !(await page.locator('#timestamp').textContent()).includes('Kaukovalot'))
        throw Error('Lost sighting or beam state')
    }
    await seek()
    await click('primary')
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await page.reload()
    await click('open-history')
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    await seek()
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('metsatie-night-meeting')
    await click('primary')
    await page.keyboard.down('ArrowUp')
    await advance(1050)
    await page.keyboard.up('ArrowUp')
    await click('review')
    const events = page.locator('#rule-events')
    await events.getByRole('button',{name:/häikäisivät vastaantulijaa/}).evaluate(node => node.click())
    const glare = Number(await page.locator('#timeline').inputValue())
    await events.getByRole('button',{name:/jäi havaitsematta/}).evaluate(node => node.click())
    const missed = Number(await page.locator('#timeline').inputValue())
    if (!(missed > glare && glare > 0)) throw Error('Review did not seek to distinct events')
    return {beams,sighting,glare,missed}
  } finally {await context.close()}
}
