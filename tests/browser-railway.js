async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time=0, pending=[]
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60+0.000001
        const work=pending
        pending=[]
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    const result = []
    for (const mode of ['wait','rush','clear']) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-railway-'+(mode === 'clear' ? 'clear' : 'train'))
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(mode => {
        const get = id => document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (on === held.has(code)) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        for (let t=0;t<2400 && get('review').hidden;t++) {
          const near = get('description').textContent.startsWith('Katso radan')
          const wait = mode === 'wait' && near && t < 1020
          hold('ArrowUp',!wait)
          hold('ArrowDown',wait)
          hold('ArrowLeft',near && t%60<30)
          hold('ArrowRight',near && t%60>=30)
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden || (mode !== 'rush') !== (get('feedback-title').textContent === 'Turvallinen radan ylitys')) throw Error(get('feedback-title').textContent+' '+get('rule-events').textContent)
        get('review').click()
      },mode)
      if (mode === 'rush') {
        await page.locator('#rule-events').getByRole('button',{name:/Osuma junaan/}).evaluate(el => el.click())
        if (!(await page.locator('#timestamp').textContent()).includes('Juna tasoristeyksessä')) throw Error('Wrong collision frame')
      } else if (mode === 'wait') {
        const checks = page.locator('#observations')
        const before = await checks.locator('option').filter({hasText:'Junan keula saapui tielle'}).getAttribute('value')
        const after = await checks.locator('option').filter({hasText:'Junan perä poistui tieltä'}).getAttribute('value')
        await checks.selectOption(after)
        if (+before >= +after || !(await page.locator('#timestamp').textContent()).includes('Rata vapaa')) throw Error('Wrong train clearance frame')
      }
      result.push(mode)
    }
    return result
  } finally { await context.close() }
}
