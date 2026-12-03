async root => {
  const ctx = await root.context().browser().newContext({ viewport:{width:1280,height:800} })
  try {
    await ctx.addInitScript(() => {
      let pending = [], time = 0
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advance = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
      window.hornEvents = []
      for (const method of ['start','stop']) {
        const original = OscillatorNode.prototype[method]
        OscillatorNode.prototype[method] = function(...args) {
          if (this.frequency.value === 415) window.hornEvents.push(method)
          return original.apply(this,args)
        }
      }
    })
    const page = await ctx.newPage()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const frames = n => page.evaluate(n=>{for(let i=0;i<n;i++) window.advance()},n)
    const click = id => page.locator('#'+id).evaluate(b=>b.click())
    const button = page.getByRole('button',{name:'Äänimerkki',exact:true})
    const verify = async (active,expected) => {
      const events = await page.evaluate(()=>window.hornEvents.join(','))
      if (await button.getAttribute('aria-pressed') !== String(active) || events !== expected)
        throw Error('Horn state or audio mismatch: expected '+active+' / '+expected+', heard '+events)
    }
    await page.goto(root.url())
    await ready()
    await page.getByLabel('Valitse harjoitus').selectOption('course-inspection')
    await page.locator('#primary').focus()
    await page.keyboard.press('Enter')
    await frames(4)
    await page.keyboard.down('t')
    await frames(12)
    await verify(true,'start')
    const box = await button.boundingBox()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.keyboard.up('t')
    await frames(2)
    await verify(true,'start')
    await page.mouse.move(1,1)
    await page.mouse.up()
    await frames(2)
    await verify(false,'start,stop')
    await page.keyboard.press('t')
    await frames(1)
    await verify(true,'start,stop,start')
    await frames(1)
    await verify(false,'start,stop,start,stop')
    await page.keyboard.down('t')
    await frames(2)
    await page.keyboard.press('Escape')
    await page.keyboard.up('t')
    await frames(2)
    await verify(false,'start,stop,start,stop,start,stop')
    await page.getByRole('button',{name:'Jatka ajoa',exact:true}).evaluate(b=>b.click())
    await frames(4)
    await verify(false,'start,stop,start,stop,start,stop')
    await page.getByRole('button',{name:'Päätä tarkastus'}).evaluate(b=>b.click())
    await frames(2)
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    const log = page.getByLabel('Havainnot ja hallintalaitteet')
    const starts = log.locator('option').filter({hasText:'Äänimerkki alkoi'})
    const ends = log.locator('option').filter({hasText:'Äänimerkki päättyi'})
    if (await starts.count()!==3 || await ends.count()!==3) throw Error('Archived horn edges missing')
    const first = Number(await starts.first().getAttribute('value'))
    const end = Number(await ends.first().getAttribute('value'))
    await log.selectOption(String(first))
    await frames(1)
    await verify(true,'')
    if (!await button.isDisabled()) throw Error('Replay allowed live input')
    await page.locator('#play').focus()
    await page.keyboard.press('Enter')
    await frames(1)
    await verify(true,'start')
    await frames(end-first)
    await verify(false,'start,stop')
    await log.selectOption(String(first))
    await click('play')
    await frames(1)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await frames(1)
    await verify(true,'start,stop,start,stop')
    await click('sound-driving')
    await click('play')
    await frames(1)
    await verify(true,'start,stop,start,stop')
    return {mutedPlayback:true,archivedHolds:3,heldTicks:end-first,keyboardPointerOverlap:true,pauseReleased:true,seekSilent:true}
  } finally { await ctx.close() }
}
