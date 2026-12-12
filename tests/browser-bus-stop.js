async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('cityLanguage') || 'fi')
  const labels = {
    fi:{right:'oikeaa vilkkua',left:'vasenta vilkkua',leaving:'siirtyy ajokaistalle',route:'jatkaa Torikatua',boarding:'on pysäkillä'},
    sv:{right:'blinkar höger',left:'blinkar vänster',leaving:'kör ut i körfältet',route:'fortsätter längs Torikatu',boarding:'står vid hållplatsen'},
    en:{right:'signalling right',left:'signalling left',leaving:'pulling into the lane',route:'continues along Torikatu',boarding:'is at the stop'},
  }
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
    await page.locator('#lesson-language').selectOption(language)
    async function drive(arrival, respond, locale = language, gasAt = 0) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({arrival,respond,copy,locale,gasAt}) => {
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
        if (respond && get('instructor-remark').lang !== locale) throw Error('Wrong opening language')
        const cues = new Set()
        for (let tick=0;tick<2800 && get('review').hidden;tick++) {
          const cue = get('description').textContent
          cues.add(cue)
          const movingAway = cue.includes(copy.route)
          hold('ArrowUp',respond ? (arrival ? tick >= 360 : movingAway) : tick >= gasAt)
          hold('ArrowDown',respond && !arrival && (cue.includes(copy.left) || cue.includes(copy.leaving)))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden) throw Error('Bus drive did not finish')
        return {result:get('feedback-title').textContent,cues:[...cues].join(' ')}
      },{arrival,respond,copy:labels[locale],locale,gasAt})
    }
    for (const arrival of [true,false]) {
      const {result,cues} = await drive(arrival,true)
      const copy = labels[language]
      const stages = arrival ? [copy.right, copy.boarding] : [copy.left, copy.leaving, copy.route]
      if (result !== {fi:'Turvallisesti pysäkin ohi',sv:'Säker passage vid hållplatsen',en:'Bus stop passed safely'}[language] || !stages.every(stage => cues.includes(stage))) throw Error(result+' '+cues)
      await click('review')
      await click('primary')
      if (arrival) await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="11"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-bus-departure')
    await drive(false,false,'fi')
    await click('review')
    await page.getByRole('button',{name:/Et antanut pysäkiltä lähtevälle bussille tilaa/}).first().evaluate(node => node.click())
    if (Number(await page.locator('#timeline').inputValue()) <= 0) throw Error('Missing yield event on replay')
    await click('primary')
    await page.locator('#exercise').selectOption('koivula-bus-arrival')
    await drive(true,false,'fi',63)
    await click('review')
    const nearMiss=page.locator('#rule-events').getByRole('button',{name:/Bussi sivuutettiin liian läheltä/})
    await nearMiss.evaluate(node=>node.click())
    const closePassTick=Number(await page.locator('#timeline').inputValue())
    if (closePassTick!==309) throw Error('Wrong bus clearance replay frame: '+closePassTick)
    return {lesson:11,language,arrival:true,departure:true,saved:true,replayedMissedYield:true,closePassTick}
  } finally { await context.close() }
}
