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
    for (const mode of ['wait','rush']) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-roadworks-controller')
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
        let stopped = false
        for (let t=0;t<3100 && get('review').hidden;t++) {
          const cue = get('description').textContent
          const obey = mode === 'wait'
          const wait = obey && cue.startsWith('Ohjaaja näyttää')
          const speed = Number(get('speed').textContent)
          stopped ||= wait && speed === 0
          hold('ArrowUp',!obey || !wait && speed < 28)
          hold('ArrowDown',wait)
          hold('KeyA',obey && cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',obey && cue.startsWith('Ohjaa oikealle'))
          hold('KeyZ',obey && cue.includes('näytä vasenta vilkkua'))
          hold('KeyX',obey && cue.includes('Näytä oikeaa vilkkua'))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        const clean = get('feedback-title').textContent === 'Työmaa ohitettu ajoluvalla'
        if (get('review').hidden || (mode === 'wait') !== clean || mode === 'wait' && !stopped)
          throw Error(get('feedback-title').textContent+' '+get('rule-events').textContent)
        get('review').click()
      },mode)
      const stamp = page.locator('#timestamp')
      if (mode === 'wait') {
        const checks = page.locator('#observations')
        const clear = await checks.locator('option').filter({hasText:'Vastaantulijan perä ohitti ohjaajan'}).getAttribute('value')
        const release = await checks.locator('option').filter({hasText:'Liikenteenohjaaja antoi ajoluvan'}).getAttribute('value')
        await checks.selectOption(clear)
        if (!(await stamp.textContent()).includes('Pysäytysmerkki')) throw Error('Stop order missing at clearance')
        await checks.selectOption(release)
        if (+release <= +clear || !(await stamp.textContent()).includes('Ajolupa')) throw Error('Missing release')
      } else {
        const rules = page.locator('#rule-events')
        await rules.getByRole('button',{name:/Ohitit liikenteenohjaajan pysäytysmerkin/}).evaluate(el => el.click())
        if (!(await stamp.textContent()).includes('Pysäytysmerkki')) throw Error('Wrong stop frame')
        if (await rules.getByRole('button',{name:/Ajoit suljetulle työalueelle/}).count() !== 1) throw Error('Missed closure impact')
      }
    }
    return ['wait','rush']
  } finally { await context.close() }
}
