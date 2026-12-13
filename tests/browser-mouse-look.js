async root => {
  const context = await root.context().browser().newContext({viewport:{width:1360,height:820}, deviceScaleFactor:1})
  try {
    const page = await context.newPage()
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
    const scene = async () => {
      const box = await canvas.boundingBox()
      return page.screenshot({clip:{x:Math.round(box.x + box.width*0.35), y:Math.round(box.y + box.height*0.4), width:200,height:115}})
    }
    await drag(-55, 2)
    await gaze('Vasemmalle')
    const original = await scene()
    await page.mouse.up()
    await forward()
    await drag(-85, 7)
    await gaze('Vasemmalle')
    if ((await scene()).equals(original)) throw Error('Two different mouse poses rendered the same image')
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
    const seek = async () => {
      const observations = page.getByLabel('Lähtötarkastuksen vaiheet')
      const left = observations.locator('option').filter({hasText:'Vasemmalle'}).first()
      await observations.selectOption(await left.getAttribute('value'))
      await gaze('Vasemmalle')
      if (!(await scene()).equals(original)) throw Error('Replay failed to reproduce the original cockpit view')
    }
    await seek()
    await page.reload()
    await button('Edistyminen').click()
    await button('Katso tallennettu uusinta').click()
    await seek()
    return {mirrorChecks:3, continuousCamera:true, liveAndArchivedReplayMatched:true, pauseReset:true, keyboardOverride:true}
  } finally { await context.close() }
}
