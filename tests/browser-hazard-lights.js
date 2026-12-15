async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:800},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn=>fn(time))
      }
      if (typeof AudioContext !== 'function') return
      window.relay = []
      const original = AudioParam.prototype.setValueAtTime
      AudioParam.prototype.setValueAtTime = function(value,when) {
        if (value === 1050 || value === 780) window.relay.push(value)
        return original.call(this,value,when)
      }
    })
    const page = await ctx.newPage()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const frames = n => page.evaluate(n=>{for(let i=0;i<n;i++) window.advance()},n)
    const click = id => page.locator('#'+id).evaluate(b=>b.click())
    const hazard = page.getByRole('button',{name:'Hätävilkut',exact:true})
    const lit = () => page.locator('#indicator').evaluate(e=>e.classList.contains('lit'))
    await page.goto(root.url())
    await ready()
    await page.getByLabel('Valitse harjoitus').selectOption('course-inspection')
    await page.locator('#primary').focus()
    await page.keyboard.press('Enter')
    await frames(30)
    await hazard.evaluate(b=>b.click())
    await frames(1)
    if (await hazard.getAttribute('aria-pressed') !== 'true' || !await lit()) throw Error('Switch failed to light both indicators')
    await page.keyboard.press('x')
    await frames(19)
    if (!await lit()) throw Error('Hazard phase ended early')
    await frames(1)
    if (await lit()) throw Error('Missing dark half-cycle')
    await page.keyboard.press('Escape')
    await frames(45)
    if (await lit()) throw Error('Blink clock advanced while paused')
    await page.getByRole('button',{name:'Jatka ajoa',exact:true}).evaluate(b=>b.click())
    await frames(22)
    if (!await lit()) throw Error('Hazards did not resume')
    await page.keyboard.press('b')
    await frames(1)
    if (await hazard.getAttribute('aria-pressed') !== 'false' || await page.locator('#indicator').isVisible())
      throw Error('Switch-off left a directional signal running')
    const relay = await page.evaluate(()=>typeof AudioContext === 'function' ? window.relay : null)
    if (relay===null) {
      if (await page.locator('#audio-unavailable').evaluate(node=>node.hidden) ||
        !await page.locator('#sound-indicators').isDisabled())
        throw Error('Silent browser did not explain unavailable indicator sound')
    } else if (relay.join() !== '1050,780,1050') throw Error('Relay clicks fell out of phase: '+relay)
    await page.getByRole('button',{name:'Päätä tarkastus'}).evaluate(b=>b.click())
    await frames(2)
    await click('review')
    const verify = async () => {
      const log = page.getByLabel('Havainnot ja hallintalaitteet')
      await log.waitFor()
      const at = label => log.locator('option').filter({hasText:label}).getAttribute('value')
      const start = Number(await at('Hätävilkut päälle'))
      if (Number(await at('Hätävilkut pois')) < start+40) throw Error('Switch-off event missing')
      await log.selectOption(String(start))
      await frames(1)
      if (!await lit() || !await hazard.isDisabled()) throw Error('Incorrect replay switch')
      await click('camera')
      return page.evaluate(start=>{
        const timeline = document.getElementById('timeline')
        const source = document.querySelector('.viewport > canvas')
        const snapshot = tick => {
          timeline.value = String(tick)
          timeline.dispatchEvent(new Event('input',{bubbles:true}))
          window.advance()
          const target = document.createElement('canvas')
          target.width = source.width
          target.height = source.height
          const g = target.getContext('2d')
          g.drawImage(source,0,0)
          return g.getImageData(0,0,target.width,target.height).data
        }
        // The car is parked. Only its corner lamps change between these two overhead frames.
        const dark = snapshot(start+20), bright = snapshot(start)
        const points = []
        for (let i=0;i<bright.length;i+=4) {
          if (bright[i]-dark[i] > 12 && bright[i+1]-dark[i+1] > 6)
            points.push([i/4%source.width,Math.floor(i/4/source.width)])
        }
        if (!points.length) throw Error('Exterior lamps stayed dark')
        const xs = points.map(p=>p[0]), ys = points.map(p=>p[1])
        const midX = (Math.min(...xs)+Math.max(...xs))/2, midY = (Math.min(...ys)+Math.max(...ys))/2
        if (Math.max(...xs)-Math.min(...xs)<6 || Math.max(...ys)-Math.min(...ys)<12) throw Error('Missing lamp pair')
        const corners = new Set(points.map(([x,y])=>Number(x>midX)+2*Number(y>midY)))
        if (corners.size !== 4) throw Error('Expected all four illuminated corners')
        return {start,corners:corners.size,pixels:points.length}
      },start)
    }
    const original = await verify()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
    const archived = await verify()
    if (JSON.stringify(archived)!==JSON.stringify(original)) throw Error('Archived lamp phase changed')
    return {...archived,relay:relay ?? 'Web Audio unavailable',pauseAndArchive:true}
  } finally { await ctx.close() }
}
