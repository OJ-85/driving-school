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
    for (let n=1; n<=15; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    async function drive(takeExit) {
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(takeExit=>{
        const get=id=>document.getElementById(id), held=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        let signAt=null
        for(let t=0;t<4000 && get('review').hidden;t++) {
          const cue=get('description').textContent, speed=Number(get('speed').textContent)
          if(signAt===null && cue.includes('Koivula oikealle')) signAt=t
          hold('Digit1',t===342)
          hold('KeyQ',t===365)
          hold('KeyZ',t===380)
          hold('Digit3',takeExit && signAt!==null && t===signAt+160)
          hold('KeyE',takeExit && signAt!==null && t===signAt+185)
          hold('KeyX',takeExit && signAt!==null && t===signAt+205)
          const ramp=cue.includes('Hidasta Koivulan rampille')
          hold('ArrowUp',t>300 && speed<(ramp?56:83))
          hold('ArrowDown',ramp && speed>57)
          hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',cue.startsWith('Ohjaa oikealle'))
          window.advanceFrame()
        }
        for(const code of held) hold(code,false)
        if(get('review').hidden) throw Error('Motorway drive did not finish: '+get('description').textContent)
        return get('feedback-title').textContent
      },takeExit)
    }
    const clean=await drive(true)
    if(clean!=='Turvallisesti Koivulan rampille') throw Error(clean+' '+await page.locator('#feedback').textContent())
    await click('review')
    const observations=await page.locator('#observations').textContent()
    for(const label of ['Vasen sivupeili','Oikea sivupeili','Liittyminen päättyi','Auto hidastuskaistalla']) {
      if(!observations.includes(label)) throw Error('Missing replay observation '+label)
    }
    await click('primary')
    await page.reload()
    await guided()
    if(!(await page.locator('#lesson option[value="16"]').textContent()).includes('Suoritettu')) throw Error('Missing saved motorway lesson')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('rantavayla-koivula')
    const missed=await drive(false)
    if(missed!=='Koivulan liittymä jäi väliin') throw Error('Wrong missed exit result: '+missed)
    await click('review')
    await page.getByRole('button',{name:/Koivulan liittymä jäi väliin/}).first().evaluate(node=>node.click())
    const tick=Number(await page.locator('#timeline').inputValue())
    if(tick<=0) throw Error('Missing exit marker')
    return {lesson:16,saved:true,clean,missed,missedExitTick:tick}
  } finally {await context.close()}
}
