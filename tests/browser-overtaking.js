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
    for (let n=1; n<=13; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    async function drive(wait) {
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(wait=>{
        const get=id=>document.getElementById(id), held=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        for (let t=0;t<3400 && get('review').hidden;t++) {
          const cue=get('description').textContent, speed=Number(get('speed').textContent)
          hold('Digit1',t===wait+8)
          hold('KeyQ',t===wait+20)
          hold('KeyZ',t===wait+35)
          hold('Digit3',t===wait+1150)
          hold('KeyX',t===wait+1165)
          hold('ArrowUp',speed<(t<wait?46:78))
          hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',cue.startsWith('Ohjaa oikealle'))
          window.advanceFrame()
        }
        for(const code of held) hold(code,false)
        if(get('review').hidden) throw Error('Overtaking task did not finish: '+get('description').textContent)
        return get('feedback-title').textContent
      },wait)
    }
    for (const [wait,title] of [[9999,'Turvallinen kohtaaminen'],[280,'Turvallinen ohitus']]) {
      const result=await drive(wait)
      if(result!==title) throw Error(result+' '+await page.locator('#feedback').textContent())
      await click('review')
      if(wait===280) {
        const observations=await page.locator('#observations').textContent()
        for(const label of ['Vasen sivupeili','Vasemman olan yli','Oikea sivupeili']) if(!observations.includes(label)) throw Error('Replay lacks '+label)
      }
      await click('primary')
      if(wait===9999) await click('continue-lesson')
    }
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if(!(await page.locator('#lesson option[value="14"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-overtaking-pass')
    await drive(0)
    await click('review')
    const eventTicks=[]
    for (const title of ['Ohitusväli ei riittänyt','Vastaantuleva auto joutui jarruttamaan','Törmäys maantien liikenteeseen']) {
      await page.getByRole('button',{name:new RegExp(title)}).first().evaluate(node=>node.click())
      const tick=Number(await page.locator('#timeline').inputValue())
      if(tick <= (eventTicks.at(-1) ?? 0)) throw Error('Replay events out of order at '+title)
      eventTicks.push(tick)
    }
    return {lesson:14,metOncoming:true,passed:true,saved:true,replayedChecks:true,eventTicks}
  } finally {await context.close()}
}
