async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:800,height:620}})
  try {
    await ctx.addInitScript(()=>{
      let pending=[],time=0,frames=0
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advance=ticks=>{
        while(ticks>0){
          const step=Math.min(8,ticks)
          time+=step*1000/60+0.000001
          const work=pending
          pending=[]
          work.forEach(fn=>fn(time))
          if(++frames%25===0) {
            const gl=document.querySelector('canvas').getContext('webgl2')
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
            if(gl.isContextLost()) throw Error('WebGL context lost on Peltotie')
          }
          ticks-=step
        }
      }
    })
    const page=await ctx.newPage(), results=[]
    const click=id=>page.locator('#'+id).evaluate(el=>el.click())
    const run=n=>page.evaluate(n=>window.advance(n),n)
    const text=id=>page.locator('#'+id).textContent()
    const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    async function language(locale) {
      await click('open-settings')
      await page.locator('#settings-language').selectOption(locale)
      await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    }
    async function start(kind,locale){
      await page.goto(root.url())
      await ready()
      await language(locale)
      await page.locator('#exercise').selectOption('peltotie-'+kind)
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await run(1)
    }
    const path=id=>page.locator('#'+id).getAttribute('d')
    async function jump(key) {
      const row=page.locator('#junction-guide button[data-moment="'+key+'"]')
      await row.evaluate(node=>{node.click();window.advance(1)})
      if(!await page.locator('#junction-paths').isVisible() || await row.getAttribute('aria-current')!=='time')
        throw Error('Missing guide marker '+key)
      return Number(await page.locator('#timeline').inputValue())
    }
    async function shot(key) {
      if(!process.env.ATTENTION_SCREENSHOTS) return
      await page.locator('#junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/attention-'+key+'.png'})
    }
    async function seek(label){
      const select=page.locator('#observations')
      const at=await select.locator('option').filter({hasText:label}).first().getAttribute('value')
      await select.selectOption(at)
      await run(1)
      if(await page.locator('#timeline').inputValue()!==at || !(await text('timestamp')).includes(label)) throw Error(label)
      return Number(at)
    }
    for(const kind of ['phone','passenger']) for(const read of [false,true]) {
      const locale=read?(kind==='phone'?'en':'sv'):'fi'
      await start(kind,locale)
      // The message arrives 2.5 s (tick 150) into the drive. Whether the start click's own frame has
      // already run one tick varies, so step on a tick at a time until the choice shows.
      await run(150)
      for(let i=0;i<20 && !await page.locator('#attention-engage').isVisible();i++) await run(1)
      if(!await page.locator('#attention-engage').isVisible()) throw Error('Missing choice')
      if(await page.locator('#attention-panel').getAttribute('lang')!==locale) throw Error('Wrong prompt language')
      await click(read?'attention-engage':'attention-dismiss')
      await run(90)
      if (read) {
        const panel=page.locator('#attention-panel')
        if(!await panel.locator('#attention-cue').isVisible() || !await panel.evaluate(el=>el.classList.contains('reading'))) throw Error('Missing reading view')
        if(!(await text('description')).includes(locale==='en'?'Look back at the road':'Lyft blicken')) throw Error('Missing distraction guidance')
        await click('attention-dismiss')
      }
      await run(5)
      await page.keyboard.down('ArrowDown')
      await run(400)
      await page.keyboard.up('ArrowDown')
      await page.evaluate(()=>{
        const key=(on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'ArrowUp',bubbles:true}))
        for(let i=0;i<350 && document.getElementById('review').hidden;i++){
          key(Number(document.getElementById('speed').textContent)<43)
          window.advance(8)
        }
        key(false)
      })
      const title=await page.locator('#feedback-title').textContent()
      if(title!=={fi:'Huomio säilyi liikenteessä',en:'Alertness and attention feedback',sv:'Respons på vakenhet och uppmärksamhet'}[locale]) throw Error(title)
      if(read && !(await text('feedback-body')).includes(locale==='en'?'1.5 s':'1,5 s')) throw Error(await text('feedback-body'))
      if(read) {
        const label=kind==='phone'?'section 98, subsection 2':'3 § och övningens observationsmål'
        const ref=page.locator('#rule-events a').filter({hasText:label})
        await ref.locator('..').locator('time[datetime="2026-12-19"]').waitFor()
      }
      await click('review')
      const lights=await jump('lead-brake')
      if(lights!==240 || !await path('pass-lead-brake') || Boolean(await path('pass-away'))!==read || await path('pass-rest'))
        throw Error('Wrong braking or attention overlay')
      if(read) {
        if(!(await text('junction-phase')).includes(locale==='en'?'looking away':'tittade bort')) throw Error('Missing distraction overlap')
        await shot(kind)
        await jump('returned')
        if(!(await text('shared-reading')).includes(locale==='en'?'Eyes off the road · 1.5':'Blicken borta från vägen · 1,5')) throw Error(await text('shared-reading'))
        await jump('cue')
        if(await path('pass-away') || await path('pass-lead-brake')) throw Error('Replay reveals future actions')
      } else {
        await jump('deferred')
        if(!(await text('shared-reading')).includes('myöhemmäksi')) throw Error('Deferred choice missing')
      }
      const action=read?(kind==='phone'?'You picked up the phone':'Du tittade på inbjudningskortet'):'Lukeminen siirrettiin tauolle'
      const tick=await seek(action)
      if(read) {
        if(!await page.locator('#attention-panel').isVisible() || await page.locator('#attention-engage').isVisible()) throw Error('Incorrect replay controls')
        const brake=await seek(locale==='en'?'Brake lights ahead came on':'Bromsljusen på bilen framför tändes')
        const end=await seek(locale==='en'?'You stopped reading':'Du slutade läsa')
        if(!(tick<brake && brake<end)) throw Error('Missed overlap between reading and braking')
        if(end<=tick || await page.locator('#attention-panel').isVisible()) throw Error('Attention failed to return')
      }
      if(kind==='passenger' && read) {
        await click('primary')
        await language('en')
        if(!(await text('feedback-body')).includes('1.5 s')) throw Error('Wrong duration after language change')
        await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
        await page.reload()
        await ready()
        await click('open-history')
        await page.locator('#saved-events a').filter({hasText:'section 3 and the observation objective in this exercise'})
          .locator('..').locator('time[datetime="2026-12-19"]').waitFor()
        await page.locator('#history-replay').waitFor()
        await click('history-replay')
        await page.locator('#replay-tools').waitFor()
        if(await jump('lead-brake')!==lights || !await path('pass-away') || !(await text('junction-phase')).includes('looking away'))
          throw Error('Wrong saved attention guide')
        if(await seek('You looked at the invitation')!==tick || !(await text('attention-cue')).includes('Summer party')) throw Error('Saved replay changed the decision frame')
      }
      results.push({kind,read,tick})
    }
    for (const park of [true,false]) {
      await start('fatigue',park?'en':'fi')
      await run(100)
      if(!(await text('attention-cue')).includes(park?'yawning':'haukottelet')) throw Error('Missing fatigue cue')
      if(park) {
        if(!(await text('description')).includes('Signal right')) throw Error('Missing rest area guidance')
        await run(150)
        await page.keyboard.press('x')
        await run(20)
        await page.keyboard.down('d')
        await run(50)
        await page.keyboard.up('d')
        await run(25)
        await page.keyboard.down('a')
        await run(50)
        await page.keyboard.up('a')
        await run(5)
        await page.keyboard.down('ArrowDown')
        await run(110)
        if(!(await text('description')).includes('select P')) throw Error('Missing parking guidance: '+await text('description'))
        await page.keyboard.press('5')
        await run(2)
        await page.keyboard.up('ArrowDown')
      } else await run(900)
      const title=await page.locator('#feedback-title').textContent()
      if(title!==(park?'You stopped to rest':'Ajovireen ja tarkkaavaisuuden palaute')) throw Error('Fatigue: '+title+' '+await text('rule-events'))
      if(!park && !(await page.locator('#rule-events').textContent()).includes('väsyneenä')) throw Error('Missing fatigue rating')
      if(!park) await page.locator('#rule-events a').filter({hasText:'17 § 1 mom. ja harjoituksen taukopaikka'})
        .locator('..').locator('time[datetime="2026-12-19"]').waitFor()
      await click('review')
      await jump(park?'rest-area':'fatigue')
      if(!await path('pass-rest') || await path('pass-gap') || await path('pass-away')) throw Error('Wrong rest area overlay')
      if(park) {
        if(!(await text('shared-reading')).includes('Whole car in the rest area')) throw Error('Missing entry')
        await jump('parked')
        if(!(await text('shared-reading')).includes('Gear · P')) throw Error('Missing P')
        await shot('parked')
      }
      results.push({kind:'fatigue',park,tick:await seek(park?'Parked to rest':'Silmäluomet painuvat')})
    }
    return results
  } finally {await ctx.close()}
}
