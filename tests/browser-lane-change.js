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
    async function drive(left, clean, straight = false, zipper = false, ambulance = false) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({left,clean,straight,zipper,ambulance}) => {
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
        const wait = ambulance && clean ? 195 : clean ? 300 : 2
        for (let t=0; t<1800 && get('review').hidden; t++) {
          const cue = get('description').textContent
          hold('Digit2',ambulance && t===110)
          hold(left?'Digit1':'Digit3',clean && t===wait-30)
          hold(left?'KeyQ':'KeyE',clean && t===wait-15)
          hold(left?'KeyZ':'KeyX',!straight && t===Math.max(0,wait-42))
          hold('ArrowUp',t>=wait && (!zipper || Number(get('speed').textContent) < 24))
          hold('KeyA',!straight && t>=wait && cue.startsWith('Ohjaa vasemmalle'))
          const unsafeRight = ambulance && !clean && !straight && t<90
          hold('KeyD',!straight && t>=wait && (unsafeRight || cue.startsWith('Ohjaa oikealle')))
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden) throw Error('Lane change did not end')
        return get('feedback-title').textContent
      },{left,clean,straight,zipper,ambulance})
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
    for (const straight of [false,true]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-bus-lane')
      const title = await drive(true,!straight,straight)
      const expected = straight ? 'Asemakadun linja-autokaistan palaute' : 'Linja-autokaista huomioitu'
      if (title !== expected) throw Error(title+' '+await page.locator('#rule-events').textContent())
      await click('review')
      if (straight) {
        await page.getByRole('button',{name:/Ajoit suoraan linja-autokaistalla/}).first().evaluate(node => node.click())
        if (!(await page.locator('#timestamp').innerText()).includes('Oikea kaista varattu')) throw Error('Wrong restriction at replay event')
      }
      await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
      if (!(await page.locator('#timestamp').innerText()).includes('E10.1 ohitettu')) throw Error('Missing end sign on timeline')
    }
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-zipper')
    const result = await drive(true,true,false,true)
    if (result !== 'Liityit vuorollasi') throw Error(result+' '+await page.locator('#rule-events').textContent())
    await click('review')
    await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
    if (!(await page.locator('#timestamp').innerText()).includes('Jonon autojen välissä')) throw Error('Missing zipper order on timeline')
    for (const straight of [false,true]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-emergency-behind')
      const title = await drive(false,!straight,straight,false,true)
      if (title !== (straight ? 'Hälytysajoneuvon väistämisen palaute' : 'Annoit ambulanssille tilaa')) throw Error(title+' '+await page.locator('#rule-events').textContent())
      await click('review')
      if (straight) {
        await page.locator('#rule-events').getByRole('button',{name:/Takaa lähestyvä ambulanssi joutui hidastamaan/}).evaluate(el=>el.click())
        if (!(await page.locator('#timestamp').textContent()).includes('Ambulanssi jarruttaa')) throw Error('Missing ambulance braking frame')
      } else {
        const obs = page.locator('#observations')
        if (!(await obs.textContent()).includes('Taustapeili')) throw Error('Missing rear mirror observation')
        const clear = await obs.locator('option').filter({hasText:'Ambulanssin perä ohitti auton'}).getAttribute('value')
        await obs.selectOption(clear)
        if (await page.locator('#timeline').inputValue()!==clear || !(await page.locator('#timestamp').textContent()).includes('Ambulanssi ohitti')) throw Error('Wrong ambulance pass frame')
      }
    }
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-emergency-behind')
    await drive(false,false,false,false,true)
    await click('review')
    await page.locator('#rule-events').getByRole('button',{name:/Osuma viereisen kaistan autoon/}).evaluate(el=>el.click())
    const timeline = page.locator('#timeline')
    if (await timeline.inputValue() !== await timeline.getAttribute('max')) throw Error('Wrong adjacent-car collision frame')
    return {rearAmbulance:true,zipper:true,lesson:10,left:true,right:true,saved:true,replayedChecks:true,unsafeMerge:true,busLane:true}
  } finally { await context.close() }
}
