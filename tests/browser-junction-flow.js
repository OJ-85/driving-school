// Compare traffic in the picker, drive into a newly spawned car's path, then reopen that instant from IndexedDB.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1280,height:800}})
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
    await page.goto(root.url().split('?')[0]+'?debug=1')
    const density = page.getByLabel('Liikennetiheys')
    const exercise = page.getByLabel('Valitse harjoitus')
    const map = page.locator('#developer-extent')
    await map.selectOption('network')
    await exercise.selectOption('koivula-empty')
    if (await density.isVisible()) throw Error('Density shown in the empty observation exercise')
    await exercise.selectOption('koivula-yield')
    const counts = []
    for (const setting of ['','quiet','busy']) {
      await density.selectOption(setting)
      counts.push(await page.evaluate(() => {
        window.advanceFrame()
        return document.getElementById('developer-traffic').textContent.split('\n').length
      }))
    }
    if (counts.join(',') !== '4,2,6') throw Error('Incorrect starting traffic '+counts)
    await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
    const live = await page.evaluate(() => {
      const byId = id => document.getElementById(id)
      const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      byId('primary').click(); window.advanceFrame()
      key('ArrowDown',true)
      for (let i=0;i<1550;i++) window.advanceFrame()
      key('ArrowDown',false); key('ArrowUp',true)
      let traffic
      for (let i=0;i<550 && byId('review').hidden;i++) {
        window.advanceFrame()
        if (!traffic && byId('developer-events').textContent.includes('auto 13')) traffic = byId('developer-traffic').textContent
      }
      if (!traffic || byId('review').hidden || !byId('description').textContent.includes('vilkas')) throw Error('Missing live incident')
      return traffic
    })
    await page.getByRole('button',{name:'Edistyminen',exact:true}).evaluate(b => b.click())
    await page.locator('#history-replay').waitFor()
    await page.reload()
    await map.selectOption('network')
    await page.getByRole('button',{name:'Edistyminen',exact:true}).evaluate(b => b.click())
    const event = page.locator('#saved-events button').filter({hasText:/joutui jarruttamaan.*auto 13/})
    await event.waitFor()
    await event.evaluate(b => b.click())
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    const replay = await page.evaluate(() => {
      window.advanceFrame()
      return {tick:Number(document.getElementById('timeline').value),cars:document.getElementById('developer-traffic').textContent,
        description:document.getElementById('description').textContent}
    })
    if (replay.cars !== live || !replay.description.includes('vilkas') || !replay.tick) throw Error('Saved frame differs: '+JSON.stringify({live,replay}))
    return {initial:counts,replayed:replay.tick,actor:13}
  } finally {await context.close()}
}
