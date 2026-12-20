async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:360,height:800}})
  try {
    await ctx.addInitScript(() => {
      let callbacks = [], time = 0
      window.requestAnimationFrame = fn => callbacks.push(fn)
      window.advance = () => {
        time += 1000/60 + 0.000001
        const work = callbacks
        callbacks = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const frames = count => page.evaluate(count=>{for(let i=0;i<count;i++) window.advance()},count)
    const click = id => page.locator('#'+id).evaluate(el=>el.click())
    const button = page.getByRole('button',{name:'Seisontajarru',exact:true})
    const pressed = async value => {
      if (await button.getAttribute('aria-pressed') !== String(value)) throw Error('Wrong parking brake state')
    }
    await page.goto(root.url())
    await ready()
    await page.getByLabel('Valitse harjoitus').selectOption('course-braking-dry')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await frames(3)
    if (!await page.locator('#viewport').evaluate(el=>el === document.activeElement)) throw Error('Drive started with focus outside the road view')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await frames(1)
    if (await button.isDisabled()) throw Error('An unbound key paused the drive')
    await pressed(false)
    const before = Number(await page.locator('#speed').innerText())
    const box = await button.boundingBox()
    if (!box || box.x < 0 || box.x+box.width > 360) throw Error('Dashboard control outside the mobile viewport')
    await page.keyboard.press('k')
    await frames(40)
    await pressed(true)
    const slowed = Number(await page.locator('#speed').innerText())
    if (!(slowed < before && slowed > 0)) throw Error('Moving brake failed to slow the car progressively')
    await page.keyboard.press('Escape')
    await frames(2)
    if (!await button.isDisabled()) throw Error('Paused dashboard accepted changes')
    await page.getByRole('button',{name:'Jatka ajoa',exact:true}).evaluate(el=>el.click())
    await frames(2)
    await pressed(true)
    const hazards = page.getByRole('button',{name:'Hätävilkut',exact:true})
    await hazards.focus()
    await page.keyboard.press('Space')
    await frames(1)
    if (await hazards.getAttribute('aria-pressed') !== 'true') throw Error('Space did not activate focused hazard lights')
    await page.keyboard.press('Tab')
    if (!await button.evaluate(el=>el === document.activeElement)) throw Error('Tab did not reach the parking brake')
    await page.keyboard.press('Enter')
    await frames(1)
    await pressed(false)
    await page.keyboard.down('ArrowDown')
    await frames(90)
    await page.keyboard.up('ArrowDown')
    await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode === 'result' && document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#history-replay').waitFor()
    await click('history-replay')
    const log = page.getByLabel('Havainnot ja hallintalaitteet')
    const at = label => log.locator('option').filter({hasText:label}).getAttribute('value')
    const on = await at('Seisontajarru kytketty'), off = await at('Seisontajarru vapautettu')
    if (!(Number(off)>Number(on))) throw Error('Missing archived brake times')
    const replayBrake = page.locator('#parking-brake-switch')
    for (const [tick,active] of [[off,false],[on,true]]) {
      await log.selectOption(tick)
      await frames(1)
      // The replay cockpit hides inactive switches to leave room for the gauges.
      if (!await page.locator('#cockpit').isVisible()) throw Error('Missing replay cockpit')
      if (await replayBrake.getAttribute('aria-pressed') !== String(active)) throw Error('Wrong archived parking brake state')
      if (await button.isVisible() !== active) throw Error('Wrong parking brake visibility during replay')
      if (!await replayBrake.isDisabled()) throw Error('Replay dashboard accepted changes')
    }
    return {startKmh:before,brakedKmh:slowed,onTick:Number(on),offTick:Number(off),viewport:360}
  } finally { await ctx.close() }
}
