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
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    const by=id=>page.locator('#'+id)
    async function stopReference(list,label) {
      const link=by(list).locator('a').filter({hasText:label})
      if(await link.getAttribute('href')!=='https://www.finlex.fi/fi/lainsaadanto/2018/729' ||
        await link.locator('..').locator('time[datetime="2026-12-19"]').count()!==1)
        throw Error('Wrong controller stop reference in '+list)
    }
    async function jump(key) {
      const row=by('junction-guide').locator('button[data-moment="'+key+'"]')
      if(await row.count()!==1) throw Error(key+' in '+await by('junction-guide').textContent())
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      if(await row.getAttribute('aria-current')!=='time') throw Error('Wrong marker '+key)
      return Number(await by('timeline').inputValue())
    }
    async function shot(key) {
      if(typeof process==='undefined' || !process.env.WORKS_SCREENSHOTS) return
      await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/works-'+key+'.png'})
    }
    for (const mode of ['wait','rush']) {
      await page.goto(root.url())
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      await by('open-settings').evaluate(node=>node.click())
      await by('graphics-quality').selectOption('low')
      await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-roadworks-controller')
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
        window.advanceFrame(8)
        const gl=document.querySelector('canvas').getContext('webgl2')
        let stopped = false
        for (let t=0;t<3100 && get('review').hidden;t+=8) {
          const cue = get('description').textContent
          const obey = mode === 'wait'
          const wait = obey && cue.startsWith('Ohjaaja näyttää')
          const speed = Number(get('speed').textContent)
          stopped ||= wait && speed === 0
          hold('ArrowUp',!obey || !wait && speed < 28)
          hold('ArrowDown',wait)
          hold('KeyA',obey && cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',obey && cue.startsWith('Ohjaa oikealle'))
          hold('KeyZ',obey && cue.includes('näytä vasenta vilkkua'))
          hold('KeyX',obey && cue.includes('Näytä oikeaa vilkkua'))
          window.advanceFrame(8)
          if(t%200===192) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('Roadworks WebGL context lost')
        for (const code of held) hold(code,false)
        const clean = get('feedback-title').textContent === 'Työmaa ohitettu ajoluvalla'
        if (get('review').hidden || (mode === 'wait') !== clean || mode === 'wait' && !stopped)
          throw Error(get('feedback-title').textContent+' '+get('rule-events').textContent)
        get('review').click()
      },mode)
      const stamp = page.locator('#timestamp')
      if (mode === 'wait') {
        const checks = page.locator('#observations')
        const clear = await checks.locator('option').filter({hasText:'Vastaantulijan perä ohitti ohjaajan'}).getAttribute('value')
        const release = await checks.locator('option').filter({hasText:'Liikenteenohjaaja antoi ajoluvan'}).getAttribute('value')
        if(await jump('passed')!==Number(clear) || await by('works-stop').getAttribute('display')!=='inline' ||
          !(await by('junction-phase').textContent()).includes('ei vielä ole ajolupa')) throw Error('Missing wait after clearance')
        if(!await by('trace-traffic-past').getAttribute('d') || !await by('junction-paths').isVisible())
          throw Error('Missing oncoming route')
        await shot('passed')
        if(await jump('released')!==Number(release) || Number(release)-Number(clear)!==120 ||
          await by('works-proceed').getAttribute('display')!=='inline') throw Error('Wrong permission marker')
        const order=[]
        for(const key of ['limit-30','brake','stopped','passed','released','left','outbound','clear','right','inbound','limit-50'])
          order.push(await jump(key))
        if(order.some((tick,i)=>i && tick<order[i-1])) throw Error('Marker order '+order)
        if(!(await by('shared-reading').textContent()).includes('50\u00a0km/h')) throw Error('Missing restored limit')
        await jump('outbound')
        if(!await by('trace-player-future').getAttribute('d') || !(await by('junction-caption').textContent()).includes('Vasen vilkku'))
          throw Error('Missing signalled lane change')
        await shot('outbound')
        await checks.selectOption(clear)
        if (!(await stamp.textContent()).includes('Pysäytysmerkki')) throw Error('Stop order missing at clearance')
        await checks.selectOption(release)
        if (+release <= +clear || !(await stamp.textContent()).includes('Ajolupa')) throw Error('Missing release')
      } else {
        if(await jump('controller')!==await jump('stop')) throw Error('Wrong stop marker')
        if(await jump('closed')<=await jump('stop')) throw Error('Missing impact after stop order')
        await jump('closed')
        if(!await by('works-zone').getAttribute('d') || !await by('works-player').getAttribute('transform') ||
          await by('trace-player-future').getAttribute('d')) throw Error('Invalid collision overlay')
        await shot('impact')
        await page.setViewportSize({width:390,height:844})
        if(!await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth)) throw Error('Mobile overflow')
        await shot('mobile')
        const rules = page.locator('#rule-events')
        await stopReference('rule-events','8 ja 65 § sekä liite 3.3, C1')
        await rules.getByRole('button',{name:/Ohitit liikenteenohjaajan pysäytysmerkin/}).evaluate(el => el.click())
        if (!(await stamp.textContent()).includes('Pysäytysmerkki')) throw Error('Wrong stop frame')
        if (await rules.getByRole('button',{name:/Ajoit suljetulle työalueelle/}).count() !== 1) throw Error('Missed closure impact')
        const impact=await jump('closed')
        await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
        await by('primary').evaluate(node=>node.click())
        await by('open-settings').evaluate(node=>node.click())
        await by('settings-language').selectOption('en')
        await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
        await page.reload()
        await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
        await by('open-history').evaluate(node=>node.click())
        await by('history-replay').waitFor()
        await stopReference('saved-events','sections 8 and 65 and Annex 3.3, C1')
        await by('history-replay').evaluate(node=>node.click())
        await by('replay-tools').waitFor()
        await stopReference('rule-events','sections 8 and 65 and Annex 3.3, C1')
        if(await jump('closed')!==impact || await by('junction-guide-title').textContent()!=='Permission and lane changes')
          throw Error('Saved impact changed')
        await shot('saved')
      }
    }
    if(errors.length) throw Error(errors.join(' | '))
    return ['wait','rush']
  } finally { await context.close() }
}
