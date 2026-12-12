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
    const field=id=>page.locator('#'+id)
    const setLanguage=async lang=>{
      await field('startup').waitFor({state:'hidden'})
      await field('open-settings').click()
      await field('settings-language').selectOption(lang)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    }
    const replayCopy={
      fi:{line:'Linja 11',yield:'Et antanut pysäkiltä lähtevälle bussille tilaa',waiting:'Bussi odottaa tilaa',signal:'Vasen vilkku',near:'Bussi sivuutettiin liian läheltä',boarding:'Bussi pysäkillä'},
      sv:{line:'Linje 11',yield:'Bussen fick inte utrymme att lämna hållplatsen',waiting:'Bussen väntar på utrymme',signal:'Vänster blinkers',near:'Nära kollision med bussen',boarding:'Bussen står vid hållplatsen'},
      en:{line:'Route 11',yield:'You did not give the departing bus room',waiting:'Bus waiting for space',signal:'Left indicator',near:'Near miss with the bus',boarding:'Bus at the stop'},
    }
    async function jump(label) {
      const option=field('observations').locator('option').filter({hasText:label})
      const tick=await option.getAttribute('value')
      await field('observations').selectOption(tick)
      if (await field('timeline').inputValue()!==tick || !(await field('timestamp').textContent()).includes(label)) throw Error('Wrong replay marker: '+label)
      return tick
    }
    const copy=replayCopy[language]
    for (const arrival of [true,false]) {
      const {result,cues} = await drive(arrival,true)
      const copy = labels[language]
      const stages = arrival ? [copy.right, copy.boarding] : [copy.left, copy.leaving, copy.route]
      if (result !== {fi:'Turvallisesti pysäkin ohi',sv:'Säker passage vid hållplatsen',en:'Bus stop passed safely'}[language] || !stages.every(stage => cues.includes(stage))) throw Error(result+' '+cues)
      await click('review')
      if (!arrival) {
        const [leaving,route]={fi:['Bussi siirtyy kaistalle','Bussi ajokaistalla'],sv:['Bussen kör ut i körfältet','Bussen är i körfältet'],en:['Bus pulling into the lane','Bus in the lane']}[language]
        if (Number(await jump(leaving))>=Number(await jump(route))) throw Error('Bus should finish merging after it starts pulling out')
      }
      await click('primary')
      if (arrival) await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="11"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    await click('solo-mode')
    await setLanguage(language)
    await field('exercise').selectOption('koivula-bus-departure')
    if (await field('other-label').textContent()!==copy.line) throw Error('Wrong bus label')
    const departure=await drive(false,false)
    if (!departure.cues.includes(labels[language].left)) throw Error('Missing departure signal cue')
    await click('review')
    await field('rule-events').getByRole('button',{name:new RegExp(copy.yield)}).evaluate(node=>node.click())
    if (Number(await page.locator('#timeline').inputValue()) <= 0) throw Error('Missing yield event on replay')
    const signalTick=await jump(copy.signal), waitTick=await jump(copy.waiting)
    if (Number(waitTick)<=Number(signalTick)) throw Error('Waiting should follow the signal')
    await click('primary')
    await page.locator('#exercise').selectOption('koivula-bus-arrival')
    await drive(true,false,language,63)
    await click('review')
    const nearMiss=page.locator('#rule-events').getByRole('button',{name:new RegExp(copy.near)})
    await nearMiss.evaluate(node=>node.click())
    const closePassTick=Number(await page.locator('#timeline').inputValue())
    if (closePassTick!==309) throw Error('Wrong bus clearance replay frame: '+closePassTick)
    const boardingTick=await jump(copy.boarding)
    await page.reload()
    const savedLanguage=language==='sv' ? 'en' : 'sv'
    await setLanguage(savedLanguage)
    await click('open-history')
    await click('history-replay')
    if (await jump(replayCopy[savedLanguage].boarding)!==boardingTick) throw Error('Saved bus arrival time changed')
    await field('rule-events').getByRole('button',{name:new RegExp(replayCopy[savedLanguage].near)}).evaluate(node=>node.click())
    if (Number(await field('timeline').inputValue())!==closePassTick) throw Error('Saved near miss time changed')
    return {lesson:11,language,savedLanguage,signalTick,waitTick,boardingTick,closePassTick}
  } finally { await context.close() }
}
