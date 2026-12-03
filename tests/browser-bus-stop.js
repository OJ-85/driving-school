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
    for (let n=1; n<=10; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    async function drive(arrival, respond) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({arrival,respond}) => {
        const get = id => document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (held.has(code) === on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const cues = new Set()
        for (let tick=0;tick<2800 && get('review').hidden;tick++) {
          const cue = get('description').textContent
          cues.add(cue)
          const movingAway = cue.includes('jatkaa Torikatua')
          hold('ArrowUp',!respond || (arrival ? tick >= 360 : movingAway))
          hold('ArrowDown',respond && !arrival && (cue.includes('vasenta vilkkua') || cue.includes('siirtyy ajokaistalle')))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden) throw Error('Bus drive did not finish')
        return {result:get('feedback-title').textContent,cues:[...cues].join(' ')}
      },{arrival,respond})
    }
    for (const arrival of [true,false]) {
      const {result,cues} = await drive(arrival,true)
      if (result !== 'Turvallisesti pysäkin ohi' || !cues.includes(arrival?'oikeaa vilkkua':'vasenta vilkkua')) throw Error(result+' '+cues)
      await click('review')
      await click('primary')
      if (arrival) await click('continue-lesson')
    }
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="11"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-bus-departure')
    await drive(false,false)
    await click('review')
    await page.getByRole('button',{name:/Et antanut pysäkiltä lähtevälle bussille tilaa/}).first().evaluate(node => node.click())
    if (Number(await page.locator('#timeline').inputValue()) <= 0) throw Error('Missing yield event on replay')
    return {lesson:11,arrival:true,departure:true,saved:true,replayedMissedYield:true}
  } finally { await context.close() }
}
