async root => {
  const compact = new URL(root.url()).searchParams.get('layout')==='compact'
  const viewport = compact ? {width:800,height:620} : {width:1360,height:820}
  const context = await root.context().browser().newContext({viewport, deviceScaleFactor:1})
  try {
    const page = await context.newPage()
    // Keep the first mouse pose on its exact observation tick. Otherwise wind
    // moves the trees between the recorded gaze and the live screenshot.
    await page.addInitScript(()=>{
      const request=window.requestAnimationFrame.bind(window)
      let frame, tick=0
      window.requestAnimationFrame=callback=>request(now=>{
        if(now!==frame && !window.holdClock) tick++
        frame=now
        callback(tick*(1000/60+0.000001))
      })
      window.oneTick=()=>{tick++}
    })
    await page.goto(root.url())
    const button = name => page.getByRole('button', {name,exact:true})
    await button('Asetukset').click()
    await page.getByLabel('Kuvanlaatu',{exact:true}).selectOption('standard')
    await button('Sulje').click()
    await page.getByLabel('Valitse harjoitus').selectOption('course-inspection')
    await button('Aloita harjoitus').click()
    for (const action of ['door','seat-middle','belt']) await page.locator('[data-cabin="'+action+'"]').click()
    for (const name of ['left','center','right']) await page.locator('#mirror-'+name).click()
    await page.locator('#cabin-mirrors').filter({hasText:'Kaikki kolme peiliä tarkistettu.'}).waitFor()

    const canvas = page.locator('.viewport > canvas')
    const gaze = label => page.locator('#gaze').filter({hasText:label}).waitFor()
    const forward = () => page.locator('#gaze').waitFor({state:'hidden'})
    const drag = async (yaw, pitch) => {
      const box = await canvas.boundingBox()
      const x = box.x + box.width/2, y = box.y + box.height/2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + box.width*yaw/360, y - box.height*pitch/120)
    }
    const dimensions = () => canvas.evaluate(node=>{
      const {width,height}=node.getBoundingClientRect()
      return [width,height,node.width,node.height].join(' × ')
    })
    const scene = async name => {
      const box = await canvas.boundingBox()
      const path=process.env.ROUTE_SCREENSHOTS ? 'output/mouse-'+viewport.width+'-'+name+'.png' : undefined
      return page.screenshot({path,clip:{x:Math.round(box.x + box.width*0.35), y:Math.round(box.y + box.height*0.4), width:200,height:115}})
    }
    await page.evaluate(()=>{window.holdClock=true})
    await drag(-55, 2)
    await page.evaluate(()=>window.oneTick())
    await gaze('Vasemmalle')
    const original = await scene('live')
    const liveSize = await dimensions()
    await page.mouse.up()
    await page.evaluate(()=>{window.holdClock=false})
    await forward()
    await drag(-85, 7)
    await gaze('Vasemmalle')
    if ((await scene('turned')).equals(original)) throw Error('Two different mouse poses rendered the same image')
    await page.keyboard.down('ArrowRight')
    await gaze('Oikealle')
    await page.keyboard.up('ArrowRight')
    await gaze('Vasemmalle')
    await page.mouse.up()
    await drag(128, 0)
    await gaze('Oikean olan yli')
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await button('Jatka ajoa').click()
    await forward()
    await drag(0, 35)
    await gaze('Ylös')
    await page.mouse.up()
    await forward()
    await button('Päätä tarkastus').click()
    await button('Katso uusinta').click()
    const seek = async name => {
      const observations = page.getByRole('combobox',{name:'Lähtötarkastuksen vaiheet',exact:true})
      const left = observations.locator('option').filter({hasText:'Vasemmalle'}).first()
      await observations.selectOption(await left.getAttribute('value'))
      await gaze('Vasemmalle')
      const image = await scene(name)
      const size = await dimensions()
      if (size!==liveSize) throw Error(name+' changed the cockpit size from '+liveSize+' to '+size)
      if (!image.equals(original)) throw Error(name+' failed to reproduce the original cockpit view at '+size)
      const horn=page.locator('#horn-switch')
      if (!await horn.isDisabled() || await horn.isVisible()!==compact) throw Error('Unexpected replay dashboard controls')
      if (process.env.ROUTE_SCREENSHOTS && name==='saved') await page.screenshot({path:'output/cockpit-'+viewport.width+'.png'})
    }
    await seek('replay')
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden)
    await page.reload()
    await button('Edistyminen').click()
    await button('Katso tallennettu uusinta').click()
    await seek('saved')
    return {liveSize,mirrorChecks:3, continuousCamera:true, liveAndArchivedReplayMatched:true, pauseReset:true, keyboardOverride:true}
  } finally { await context.close() }
}
