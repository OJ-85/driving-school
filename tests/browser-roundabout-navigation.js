// Verify spoken directions and the final result for each roundabout exit.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:1280,height:800}})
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
      window.spoken = 0
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (!this.loop) window.spoken++
        return start.apply(this,args)
      }
    })
    const runs = []
    const routes=[
      {route:'first',id:'koivula-roundabout-first',language:'sv',exit:'första avfarten',street:'Lehmustie',
        left:'Styr åt vänster',right:'Styr åt höger',clear:'Bilen har passerat din infart',heading:'Säker körning i cirkulationsplatsen'},
      {route:'second',id:'koivula-roundabout',language:'fi',exit:'toisesta liittymästä',street:'Puistotie',
        left:'Ohjaa vasemmalle',right:'Ohjaa oikealle',clear:'Auto ohitti liittymäsi',passed:'Ensimmäinen liittymä ohitettu',heading:'Turvallinen ajo kiertoliittymässä'},
      {route:'third',id:'koivula-roundabout-third',language:'en',exit:'third exit',street:'Lehmustie',
        left:'Steer left',right:'Steer right',clear:'The car has passed your entrance',passed:'You have passed the second exit',heading:'Roundabout passed safely'},
    ]
    for (const directions of routes) {
      const {route,id,language,exit,street,heading}=directions
      const page = await context.newPage()
      const files = new Set()
      page.on('response', r => {
        const match = r.url().match(/roundabout-(first|second|third|leave)-[^/]+\.mp3$/)
        if (r.ok() && match) files.add(match[1])
      })
      await page.goto(root.url().split('?')[0]+'?debug=1')
      await page.locator('#developer-view').waitFor()
      await page.locator('#open-settings').evaluate(node=>node.click())
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#keyboard-panel summary').evaluate(node=>{if(!node.parentElement.open) node.click()})
      await page.locator('#binding-signalRight').selectOption('KeyY')
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await page.locator('#solo-mode').evaluate(node=>node.click())
      await page.locator('#exercise').selectOption(id)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(() => {document.getElementById('primary').click(); window.advanceFrame()})
      await page.waitForFunction(() => window.spoken === 1,null,{polling:25})
      if (!files.has(route)) throw Error('Missing spoken arrival for '+route)
      const caption = page.locator('#road-caption')
      if (!await caption.isVisible() || await caption.getAttribute('lang') !== language || !(await caption.locator('.caption-text').innerText()).includes(exit)) throw Error('Missing localized road caption for '+route)
      if (!(await page.locator('#description').innerText()).includes(exit)) throw Error('Missing '+exit)
      // Yield to the browser at the exit instruction so its audio can finish loading.
      const drive = async stage => page.evaluate(({route,stage,left,right,passed,clear}) => {
        const byId = id => document.getElementById(id)
        const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        const tap=code=>{key(code,true);key(code,false)}
        const prompt=()=>byId('description').textContent
        if (!stage) {
          key('ArrowDown',true)
          if(route!=='first') {
            if(prompt().includes('(Y)')) throw Error('Premature exit signal prompt')
            tap('KeyY')
            window.advanceFrame()
            const cancel=route==='second'?'Sammuta oikea vilkku':'Cancel the right indicator'
            if(!prompt().includes(cancel+' (Y)')) throw Error('Missing correction for an early signal')
            tap('KeyY')
            window.advanceFrame()
            if(prompt().includes('(Y)')) throw Error('Early signal correction did not clear')
          }
          for (let i=0;i<1000 && !byId('description').textContent.includes(clear);i++) {
            key('ArrowLeft',byId('description').textContent.includes('←'))
            window.advanceFrame()
          }
          key('ArrowLeft',false)
          if (!byId('description').textContent.includes(clear)) throw Error('Missing entrance cue for '+route)
          key('ArrowDown',false)
          key('ArrowUp',true)
        }
        let signalled = false
        // The hazard switch overrides the turn stalk.
        if(route==='first' || stage) {
          if(!prompt().includes('(Y)')) throw Error('Missing remapped exit key')
          tap('KeyB')
          window.advanceFrame()
          if(!prompt().includes('(B)') || prompt().includes('(Y)')) throw Error('Missing hazard correction')
          tap('KeyB')
          window.advanceFrame()
          if(!prompt().includes('(Y)')) throw Error('No signal prompt after hazards')
        }
        // At roundabout speeds the keyboard can follow each steering cue through the exit.
        for (let i=0;i<2000 && byId('review').hidden;i++) {
          key('ArrowUp',Number(byId('speed').textContent) < 18)
          const cue = byId('description').textContent
          if (!stage && passed && cue.includes(passed)) return
          if (cue.includes('(Y)')) {
            if(signalled || (route!=='first' && !stage)) throw Error('Early or repeated signal request: '+cue)
            tap('KeyY')
            signalled = true
          }
          key('KeyA',cue.startsWith(left))
          key('KeyD',cue.startsWith(right))
          window.advanceFrame()
        }
        if(!signalled) throw Error('Missing exit prompt for '+route)
      },{...directions,stage})
      await drive(0)
      if (route !== 'first') {
        await page.waitForFunction(() => window.spoken === 2,null,{polling:25})
        if (!files.has('leave')) throw Error('Missing spoken exit instruction for '+route)
        const leave = language === 'en' ? 'Take the next exit.' : 'Poistu seuraavasta liittymästä.'
        if (await caption.locator('.caption-text').innerText() !== leave) throw Error('Missing exit caption for '+route)
        await drive(1)
      }
      await page.getByRole('heading',{name:heading}).waitFor()
      const feedback = await page.locator('#feedback-body').innerText()
      if (!feedback.includes(exit) || !feedback.includes(street)) throw Error('Wrong result for '+route+': '+feedback)
      const comparison=await page.evaluate(()=>{
        const byId=id=>document.getElementById(id)
        const press=id=>{byId(id).click();window.advanceFrame()}
        press('review')
        if(byId('compare-junction').hidden) throw Error('Missing roundabout comparison')
        press('compare-junction')
        // The first frames label the driver's leftward glance. Check the
        // numbered route at the actual exit, independent of playback speed.
        byId('junction-moments').querySelector('[data-moment="leave"]').click()
        window.advanceFrame()
        const destination=byId('junction-caption').textContent
        const moments=Array.from(byId('junction-moments').querySelectorAll('[data-moment]'),m=>m.dataset.moment)
        return {destination,moments}
      })
      const {destination,moments}=comparison
      const order=route==='first' ? ['indicate','entry','leave'] :
        route==='second' ? ['entry','first','indicate','leave'] : ['entry','first','second','indicate','leave']
      const expected=({first:'Avfart 1',second:'2. liittymä',third:'Exit 3'})[route]+' · '+street
      if(destination!==expected || order.some((key,i)=>!moments.includes(key) || i>0 &&
        moments.indexOf(key)<=moments.indexOf(order[i-1]))) throw Error('Wrong example for '+route+' '+JSON.stringify(comparison))
      runs.push({route,language,feedback,spoken:[...files],destination})
      await page.close()
    }
    return runs
  } finally {await context.close()}
}
