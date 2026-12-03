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
    for (let n=1; n<=11; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    async function drive(key, unsafe = false) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({key,unsafe}) => {
        const get = id => document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        const reverse = key==='parallel'
        const [turn,straighten,stop] = {square:[200,392,414],angled:[201,302,442],parallel:[10,245,393]}[key]
        get('primary').click()
        window.advanceFrame()
        for (let t=0;t<stop+100 && get('review').hidden;t++) {
          hold('KeyX',!unsafe && t===0)
          hold('Digit2',!unsafe && t===2)
          hold('ArrowDown',t>=stop || (reverse && t===3))
          hold('Digit6',reverse && t===3)
          hold('ArrowUp',t>=10 && t<stop && (t<75 || t%60<(reverse?23:12)))
          hold('KeyD',t>=turn && t<straighten)
          hold('KeyA',reverse && t>=straighten && t<stop)
          hold('Digit5',t===stop+50)
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden) throw Error('Parking drive did not finish: '+get('description').textContent)
        return get('feedback-title').textContent
      },{key,unsafe})
    }
    for (const key of ['square','angled','parallel']) {
      const result = await drive(key)
      if (result !== 'Pysäköinti onnistui') throw Error(key+' '+result+' '+await page.locator('#feedback').textContent())
      await click('review')
      await click('primary')
      if (key !== 'parallel') await click('continue-lesson')
    }
    await page.locator('#lesson-progress').filter({hasText:'3/3 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="12"]').textContent()).includes('Suoritettu')) throw Error('Missing saved parking lesson')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-parking-parallel')
    await drive('parallel',true)
    await click('review')
    await page.getByRole('button',{name:/Tila takana jäi tarkistamatta/}).first().evaluate(node => node.click())
    if (Number(await page.locator('#timeline').inputValue())<=0) throw Error('Missing observation event on replay')
    return {lesson:12,perpendicular:true,angled:true,parallel:true,saved:true,replayedMissedCheck:true}
  } finally {await context.close()}
}
