// Drive pedestrian and cross-traffic near misses, then seek the matching feedback.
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
    const button = name => page.getByRole('button', {name,exact:true})
    const activate = async name => {
      const item = button(name)
      await item.waitFor()
      await item.evaluate(b => b.click())
    }
    const start = async name => {
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await activate(name)
      await page.evaluate(() => window.advanceFrame())
    }
    const drive = (before, brake, after) => page.evaluate(([before,brake,after]) => {
      const segment = (code,ticks) => {
        window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
        for (let i=0; i<ticks; i++) window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
      }
      segment('ArrowUp',before)
      segment('ArrowDown',brake)
      segment('ArrowUp',after)
    },[before,brake,after])
    const seek = async (expected, title = 'Läheltä piti suojatiellä') => {
      const event = page.locator('#rule-events button').filter({hasText:title})
      await event.waitFor()
      await event.evaluate(b => b.click())
      if (Number(await page.locator('#timeline').inputValue()) !== expected) throw Error('Wrong near-miss frame')
    }

    await page.getByLabel('Valitse harjoitus').selectOption('koivula-pedestrian')
    await start('Aloita harjoitus')
    await drive(0,25,271)
    const remark = await page.locator('#instructor-remark').innerText()
    if (!remark.includes('Läheltä piti') || !remark.includes('1 cm')) throw Error('Missing live clearance: '+remark)
    await drive(200,0,0)
    await activate('Katso uusinta')
    await seek(295)

    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-yield')
    await page.locator('#traffic-density').selectOption('busy')
    await start('Aloita harjoitus')
    await drive(0,23,460)
    await activate('Katso uusinta')
    await seek(292, 'Risteävä auto sivuutettiin läheltä')
    const junctionEvent = page.locator('#rule-events li').filter({hasText:'Risteävä auto sivuutettiin läheltä'})
    const detail = await junctionEvent.innerText()
    if (!detail.includes('6 cm') || !detail.includes('auto 4')) throw Error(detail)
    await activate('Palaa palautteeseen')
    await activate('Koeajo')
    await start('Aloita koeajo')
    await page.evaluate(()=>{
      for(const action of ['inspect-component','hold-component']){
        document.querySelector('[data-cabin="'+action+'"]').click();window.advanceFrame()
      }
    })
    await activate('Päätä tarkastus')
    await page.evaluate(() => window.advanceFrame())
    await start('Aloita osuus')
    await drive(100,19,301)
    const form = page.locator('#self-assessment')
    await form.waitFor()
    if (await page.locator('#instructor-remark').innerText()) throw Error('Instructor visible in exam')
    for (const select of await form.locator('select').all()) await select.selectOption('unsure')
    await activate('Näytä koeajon tulos')
    const report = await page.locator('#exam-runs').innerText()
    if (!report.includes('6 cm') || report.includes('Osuma jalankulkijaan') ||
      !(await page.locator('#description').innerText()).includes('välitön vaaratilanne')) throw Error(report)
    if (!(await page.locator('#exam-practice-packs').innerText()).includes('Vaaratilanne suojatiellä')) throw Error('Missing crossing pack')
    await activate('Katso uusinta · Koivulan koereitti')
    await seek(420)
    return {practiceTick:295,junctionTick:292,examTick:420,remark}
  } finally {await context.close()}
}
