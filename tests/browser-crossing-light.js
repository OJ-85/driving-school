// Compare the rendered road in identical starting poses, then reopen a night drive from history.
async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks * (1000 / 60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    await page.goto(root.url())
    const pick = page.getByLabel('Valitse harjoitus')
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const conditions = () => page.locator('#conditions').textContent()
    await pick.selectOption('koivula-pedestrian')
    const light = page.locator('#exercise-condition')
    async function roadBrightness(id) {
      await light.selectOption('koivula-pedestrian'+id)
      return page.evaluate(() => {
        window.advanceFrame()
        const frame = document.createElement('canvas')
        frame.width = 64
        frame.height = 48
        const sample = frame.getContext('2d')
        sample.drawImage(document.querySelector('canvas'),0,0,64,48)
        const {data} = sample.getImageData(14,18,36,22)
        let total = 0
        for (let i=0; i<data.length; i+=4) total += (data[i]+data[i+1]+data[i+2])/3
        return Math.round(total/(data.length/4))
      })
    }
    const day = await roadBrightness('')
    const dusk = await roadBrightness('-dusk')
    if (!(await conditions()).includes('hämärä')) throw Error('Missing dusk conditions')
    const night = await roadBrightness('-night')
    const restored = await roadBrightness('')
    if (!(day > dusk+10 && dusk > night+10 && Math.abs(restored-day)<3))
      throw Error('Day/dusk/night/restored brightness: '+[day,dusk,night,restored])
    await light.selectOption('koivula-pedestrian-night')
    await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.keyboard.down('ArrowUp')
    await page.evaluate(() => {
      for (let t=0; t<500 && document.getElementById('review').hidden; t+=8) window.advanceFrame(8)
    })
    await page.keyboard.up('ArrowUp')
    await click('review')
    const seek = async () => {
      await page.getByRole('button',{name:/Osuma jalankulkijaan/}).evaluate(node => node.click())
      if (!(await conditions()).includes('pimeä')) throw Error('Replay lost night conditions')
      return Number(await page.locator('#timeline').inputValue())
    }
    const tick = await seek()
    await click('primary')
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await page.reload({waitUntil:'domcontentloaded',timeout:90000})
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    if (!tick || await seek() !== tick) throw Error('Archived night contact changed')
    return { day,dusk,night,restored,contactTick:tick }
  } finally { await context.close() }
}
