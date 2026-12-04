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
    async function drive(takeExit,cruiseKmh=83) {
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({takeExit,cruiseKmh})=>{
        const get=id=>document.getElementById(id), held=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        let signAt=null, peak=0
        const limits=new Set()
        let previewedReduction=false
        for(let t=0;t<4000 && get('review').hidden;t++) {
          const cue=get('description').textContent, speed=Number(get('speed').textContent)
          peak=Math.max(peak,speed)
          limits.add(Number(get('speed-limit').textContent))
          if(signAt===null && cue.includes('Koivula oikealle')) signAt=t
          hold('Digit1',t===342)
          hold('KeyQ',t===365)
          hold('KeyZ',t===380)
          hold('Digit3',takeExit && signAt!==null && t===signAt+160)
          hold('KeyE',takeExit && signAt!==null && t===signAt+185)
          hold('KeyX',takeExit && signAt!==null && t===signAt+205)
          const ramp=cue.includes('Hidasta Koivulan rampille')
          const limit=Number(get('speed-limit').textContent)
          const lowerAhead=cue.includes('Vaihtuva merkki näyttää 80')
          if(lowerAhead && limit===100) previewedReduction=true
          const reduced=lowerAhead || limit===80
          hold('ArrowUp',t>300 && speed<(ramp?56:reduced?76:cruiseKmh))
          hold('ArrowDown',ramp ? speed>57 : reduced && speed>77)
          hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',cue.startsWith('Ohjaa oikealle'))
          window.advanceFrame()
        }
        for(const code of held) hold(code,false)
        if(get('review').hidden) throw Error('Motorway drive did not finish: '+get('description').textContent)
        return {title:get('feedback-title').textContent,peak,limits:[...limits],previewedReduction}
      },{takeExit,cruiseKmh})
    }
    const clean=await drive(true)
    if(clean.title!=='Turvallisesti Koivulan rampille') throw Error(clean+' '+await page.locator('#feedback').textContent())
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
    const picker=page.getByLabel('Valitse harjoitus')
    await picker.selectOption('rantavayla-kesa-120')
    const summer=await drive(true,118)
    if(summer.title!==clean.title || summer.peak<117 || summer.peak>120 || summer.limits.join()!=='120,60') throw Error(JSON.stringify(summer))
    await click('review')
    const limitAt=async end=>page.locator('#timeline').evaluate((node,end)=>{
      node.value=end ? node.max : '0'
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.advanceFrame()
      return document.getElementById('speed-limit').textContent
    },end)
    if(await limitAt(false)!=='120' || await limitAt(true)!=='60') throw Error('Wrong limit in summer replay')
    await click('primary')
    await picker.selectOption('rantavayla-talvi')
    const winter=await drive(true,93)
    if(winter.title!==clean.title || winter.limits.join()!=='100,80,60' || !winter.previewedReduction) throw Error(JSON.stringify(winter))
    await click('review')
    if(await limitAt(false)!=='100' || await limitAt(true)!=='60' || !(await page.locator('#conditions').innerText()).includes('Talvi')) throw Error('Wrong winter replay')
    await click('primary')
    await picker.selectOption('rantavayla-koivula')
    const missed=await drive(false)
    if(missed.title!=='Koivulan liittymä jäi väliin') throw Error('Wrong missed exit result: '+missed)
    await click('review')
    await page.getByRole('button',{name:/Koivulan liittymä jäi väliin/}).first().evaluate(node=>node.click())
    const tick=Number(await page.locator('#timeline').inputValue())
    if(tick<=0) throw Error('Missing exit marker')
    return {lesson:16,saved:true,clean,summer,winter,missed,missedExitTick:tick}
  } finally {await context.close()}
}
