// Repeat the priority drive's steering and pedal decisions against B4, then seek the resulting rule event.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1280,height:800}})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60+0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    let prioritySteering
    const results = []
    for (const [scenario,rush] of [['priority',false],['yield',false],['yield',true]]) {
      const page = await context.newPage()
      await page.goto(root.url().split('?')[0]+'?debug=1')
      await page.locator('#developer-view').waitFor()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-narrow-'+scenario)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      const run = await page.evaluate(({scenario,rush,prioritySteering}) => {
        const el = id => document.getElementById(id)
        const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        const tap = code => {key(code,true); key(code,false)}
        const frame = window.advanceFrame
        el('primary').click(); frame()
        const initial = el('description').textContent
        if (!initial.includes(scenario === 'priority' ? 'B3' : 'B4')) throw Error('Wrong approach cue: '+initial)
        const steering = []
        let released = false, rightSignal = false, checkedReturn = false, held = false
        for (let i=0;i<1800 && el('review').hidden;i++) {
          const cue = el('description').textContent
          const wait = !rush && cue.startsWith('B4: anna')
          const turn = rush ? prioritySteering[i] : cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0
          steering.push(turn)
          key('ArrowDown',wait); key('ArrowUp',!wait)
          key('KeyA',turn===-1); key('KeyD',turn===1)
          key('Digit1',i===0); key('KeyQ',i===1)
          if (!wait && !released) {tap('KeyZ'); released=true}
          key('Digit3',!checkedReturn && cue.includes('Tarkista oikea peili'))
          key('KeyE',checkedReturn && cue.includes('Tarkista oikea peili'))
          if (cue.includes('Tarkista oikea peili')) checkedReturn=true
          if (!rightSignal && cue.includes('Autorivi ohitettu')) {tap('KeyX'); rightSignal=true}
          frame()
          held ||= el('developer-traffic').textContent.includes('Odottaa B4')
        }
        if (el('review').hidden) throw Error('Drive failed to finish')
        const feedback = el('feedback-body').textContent
        if (!rush && (!feedback.includes(scenario === 'priority' ? 'B3' : 'B4') || el('feedback-title').textContent !== 'Turvallinen kohtaaminen'))
          throw Error('Expected clean, sign-specific feedback: '+feedback+' '+el('developer-events').textContent)
        return {steering,held}
      },{scenario,rush,prioritySteering})
      if (scenario === 'priority') {
        if (!run.held) throw Error('Oncoming car did not wait at the sign')
        prioritySteering = run.steering
      }
      let tick
      if (rush) {
        await page.locator('#review').evaluate(b => b.click())
        await page.getByRole('button',{name:/B4-merkin väistämisvelvollisuus/}).evaluate(b => b.click())
        tick = Number(await page.locator('#timeline').inputValue())
        if (!tick) throw Error('Missing B4 event in replay')
      }
      results.push({scenario,rush,held:run.held,tick})
      await page.close()
    }
    return results
  } finally {await context.close()}
}
