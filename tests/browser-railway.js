async root => {
  const context = await root.context().browser().newContext({viewport:{width:900,height:700},deviceScaleFactor:.5})
  try {
    await context.addInitScript(() => {
      let time=0, pending=[]
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*(1000/60+0.000001)
        const work=pending
        pending=[]
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    const result = [],errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const by=id=>page.locator('#'+id)
    const click=id=>by(id).evaluate(node=>node.click())
    const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    async function jump(key) {
      const row=by('junction-guide').locator('button[data-moment="'+key+'"]')
      if(await row.count()!==1) throw Error(key+' in '+await by('junction-guide').textContent())
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      if(await row.getAttribute('aria-current')!=='time') throw Error('Wrong marker '+key)
      return Number(await by('timeline').inputValue())
    }
    async function settings(language) {
      await ready()
      await click('open-settings')
      await by('graphics-quality').selectOption('low')
      await by('settings-language').selectOption(language)
      await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    }
    async function shot(key) {
      if(typeof process==='undefined' || !process.env.RAIL_SCREENSHOTS) return
      await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/rail-'+key+'.png'})
    }
    for (const mode of ['wait','rush','clear']) {
      await page.goto(root.url())
      await settings('fi')
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-railway-'+(mode === 'clear' ? 'clear' : 'train'))
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(mode => {
        const get = id => document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (on === held.has(code)) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const gl=document.querySelector('canvas').getContext('webgl2')
        for (let t=0;t<2400 && get('review').hidden;t+=6) {
          const near = get('description').textContent.startsWith('Katso radan')
          const wait = mode === 'wait' && near && t < 1020
          hold('ArrowUp',!wait)
          hold('ArrowDown',wait)
          hold('ArrowLeft',near && t%60<30)
          hold('ArrowRight',near && t%60>=30)
          window.advanceFrame(6)
          if(t%144===138) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost())throw Error('Railway WebGL context lost')
        for (const code of held) hold(code,false)
        if (get('review').hidden || (mode !== 'rush') !== (get('feedback-title').textContent === 'Turvallinen radan ylitys')) throw Error(get('feedback-title').textContent+' '+get('rule-events').textContent)
        get('review').click()
      },mode)
      const left=await jump('check-left')
      if(!await by('railway-gaze').getAttribute('d')) throw Error('Missing gaze')
      const right=await jump('check-right')
      const entry=await jump('entry')
      if(Math.max(left,right)>=entry || !await by('railway-deck').getAttribute('d')) throw Error('Checks after entry')
      if(await by('railway-routes').getAttribute('display')!=='inline' || !await by('junction-paths').isVisible())
        throw Error('Missing overhead guide')
      const train=await by('train-direction').getAttribute('d')
      if(!!train!==(mode!=='clear')) throw Error('Incorrect train on replay')
      if (mode === 'rush') {
        if(await jump('yield')!==entry || await jump('contact')<=entry) throw Error('Merged failure and collision')
        for(const [title,section] of [['Lähdit ylittämään rataa','11 § 3 mom.'],['Osuma junaan','11 § 1 mom.']]) {
          const row=by('rule-events').locator('li').filter({hasText:title})
          if(await row.locator('a').textContent()!=='Tieliikennelaki 729/2018, '+section ||
            await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Wrong train reference for '+title)
        }
        await page.locator('#rule-events').getByRole('button',{name:/Osuma junaan/}).evaluate(el => el.click())
        if (!(await page.locator('#timestamp').textContent()).includes('Juna tasoristeyksessä')) throw Error('Wrong collision frame')
      } else if (mode === 'wait') {
        const checks = page.locator('#observations')
        const before = await checks.locator('option').filter({hasText:'Junan keula saapui tielle'}).getAttribute('value')
        const after = await checks.locator('option').filter({hasText:'Junan perä poistui tieltä'}).getAttribute('value')
        if(await jump('entered')!==Number(before) || await jump('cleared')!==Number(after) || Number(after)>entry)
          throw Error('Train timeline mismatch')
        await shot('clearance')
        await checks.selectOption(after)
        await page.evaluate(()=>window.advanceFrame())
        if(!await by('junction-paths').isHidden()) throw Error('Overlay visible in cockpit')
        if (+before >= +after || !(await page.locator('#timestamp').textContent()).includes('Rata vapaa')) throw Error('Wrong train clearance frame')
      }
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
      if(mode!=='rush') {
        await click('primary')
        const lang=mode==='wait'?'sv':'en'
        await settings(lang)
        await page.reload()
        await ready()
        await click('open-history')
        await by('history-replay').waitFor()
        await click('history-replay')
        await by('replay-tools').waitFor()
        if(await jump('check-left')!==left || await jump('check-right')!==right || await jump('entry')!==entry)
          throw Error('Saved crossing changed')
        if(!(await by('junction-checks').textContent()).includes(lang==='sv'?'Godkänd':'Counted'))
          throw Error('Missing translated checks')
        if(mode==='clear') {
          await page.setViewportSize({width:390,height:844})
          if(await by('trace-traffic-future').getAttribute('d') || await by('train-direction').getAttribute('d'))throw Error('Phantom train')
          if(!await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth)) throw Error('Mobile panel overflow')
          await shot('mobile')
        } else {
          await jump('entered')
          await shot('train')
        }
      }
      if(errors.length)throw Error(errors.join(' | '))
      result.push({mode,left,right,entry})
    }
    return result
  } finally { await context.close() }
}
