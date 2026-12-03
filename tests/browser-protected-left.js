async root => {
  const context = await root.context().browser().newContext()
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
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const ready = () => page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
    const guided = async () => {
      await page.waitForFunction(() => !document.getElementById('guided-mode').disabled,null,{polling:25})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    for (let n=1; n<=8; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(number => document.getElementById('lesson').value === String(number+1),n,{polling:25})
    }
    async function drive(kind, clean = true) {
      await ready()
      return page.evaluate(({kind,clean}) => {
        const get = id => document.getElementById(id)
        const keys = new Set()
        const hold = (code,on) => {
          if (keys.has(code) === on) return
          if (on) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const wait = !clean ? 0 : kind === 'red' ? 14*60 : kind === 'amber' ? 22*60 : 9*60
        let red = false, green = false
        for (let tick=0; tick<2000 && get('review').hidden; tick++) {
          const cue = get('description').textContent
          hold('ArrowDown',tick<wait)
          hold('ArrowUp',tick>=wait)
          if (kind === 'turn') {
            hold('KeyZ', tick === 2)
            hold('Digit1', tick === 5)
            hold('KeyQ', tick === 10)
            hold('KeyA', cue.startsWith('Ohjaa vasemmalle'))
            hold('KeyD', cue.startsWith('Ohjaa oikealle'))
            red ||= cue.includes('Vasen nuolivalo · Punainen')
            green ||= cue.includes('Vasen nuolivalo · Vihreä')
          }
          window.advanceFrame()
        }
        for (const code of keys) hold(code,false)
        if (get('review').hidden || (kind === 'turn' && (!red || clean && !green))) throw Error('Missing turn or signal state')
        return get('title').textContent
      },{kind,clean})
    }
    for (const task of ['red','amber','turn']) {
      const result = await drive(task)
      if (!result.includes('suoritettu')) throw Error(result)
      if (task !== 'turn') await click('continue-lesson')
    }
    await page.locator('#lesson-progress').filter({hasText:'3/3 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="9"]').textContent()).includes('Suoritettu')) throw Error('Lesson completion lost')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-protected-left')
    await drive('turn',false)
    await click('review')
    await page.getByRole('button',{name:/Pysäytysviiva ylittyi punaisella/}).evaluate(node => node.click())
    if (!(await page.locator('#timestamp').textContent()).includes('Vasen nuolivalo · Punainen')) throw Error('Wrong replay light')
    return {lesson:9, cleanDrives:3, completionPersisted:true, redArrowReplay:true}
  } finally { await context.close() }
}
