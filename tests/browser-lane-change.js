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
    const guided = async () => {
      await page.waitForFunction(() => !document.getElementById('guided-mode').disabled,null,{polling:25})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    for (let n=1; n<=9; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    async function drive(left, clean) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({left,clean}) => {
        const get = id => document.getElementById(id)
        const held = new Set()
        const hold = (code,on) => {
          if (held.has(code) === on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const wait = clean ? 300 : 2
        for (let t=0; t<1800 && get('review').hidden; t++) {
          const cue = get('description').textContent
          hold(left?'Digit1':'Digit3',clean && t===wait-30)
          hold(left?'KeyQ':'KeyE',clean && t===wait-15)
          hold(left?'KeyZ':'KeyX',t===Math.max(0,wait-42))
          hold('ArrowUp',t>=wait)
          hold('KeyA',t>=wait && cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',t>=wait && cue.startsWith('Ohjaa oikealle'))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden) throw Error('Lane change did not end')
        return get('feedback-title').textContent
      },{left,clean})
    }
    for (const left of [true,false]) {
      const result = await drive(left,true)
      if (result !== 'Turvallinen kaistanvaihto') throw Error(result)
      await click('review')
      const observations = await page.locator('#observations').textContent()
      if (!observations.includes(left?'Vasen sivupeili':'Oikea sivupeili') || !observations.includes(left?'Vasemman olan yli':'Oikean olan yli')) throw Error('Missing side-specific replay checks')
      await click('primary')
      if (left) await click('continue-lesson')
    }
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="10"]').textContent()).includes('Suoritettu')) throw Error('Completion did not persist')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-lane-change-left')
    await drive(true,false)
    await click('review')
    await page.getByRole('button',{name:/Viereisen kaistan auto joutui jarruttamaan|Osuma viereisen kaistan autoon/}).first().evaluate(node => node.click())
    if (Number(await page.locator('#timeline').inputValue()) <= 0) throw Error('Missing conflict frame')
    return {lesson:10,left:true,right:true,saved:true,replayedChecks:true,unsafeMerge:true}
  } finally { await context.close() }
}
