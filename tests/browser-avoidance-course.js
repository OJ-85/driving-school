// Drive both gates on ice, then revisit the steering input and a separate collision.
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
    await page.getByLabel('Valitse harjoitus').selectOption('course-avoidance-ice')
    if (!(await page.locator('#conditions').innerText()).includes('jäinen')) throw Error('Missing icy surface')
    async function drive(steer) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled, null, {polling:25})
      await page.evaluate(steer => {
        const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',{code,bubbles:true}))
        document.getElementById('primary').click()
        window.advanceFrame()
        for (let tick = 0; tick < 720 && document.getElementById('review').hidden; tick++) {
          if (steer && tick === 0) key('KeyD',true)
          if (steer && tick === 6) key('KeyD',false)
          if (steer && tick === 260) key('KeyA',true)
          if (steer && tick === 278) key('KeyA',false)
          window.advanceFrame()
        }
      },steer)
    }
    const click = id => page.locator('#'+id).evaluate(button => button.click())
    await drive(true)
    const result = await page.locator('#feedback-body').innerText()
    if (!result.includes('palasit omalle ajolinjalle')) throw Error(result)
    if (!(await page.locator('#feedback-tip').innerText()).includes('31,8 m')) throw Error('Wrong approach distance')
    await click('review')
    await click('jump')
    if (await page.locator('#timeline').inputValue() !== '1') throw Error('Wrong steering frame')
    await click('primary')
    await drive(false)
    await click('review')
    await page.getByRole('button',{name:/Osuma kartioon/}).evaluate(button => button.click())
    const collisionTick = Number(await page.locator('#timeline').inputValue())
    if (collisionTick <= 1) throw Error('Missing collision frame')
    return {steeringTick:1,collisionTick,result}
  } finally {await context.close()}
}
