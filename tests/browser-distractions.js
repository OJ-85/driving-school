async root => {
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let pending=[],time=0
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advance=ticks=>{
        while(ticks>0){
          const step=Math.min(5,ticks)
          time+=step*1000/60+0.000001
          const work=pending
          pending=[]
          work.forEach(fn=>fn(time))
          ticks-=step
        }
      }
    })
    const page=await ctx.newPage(), results=[]
    const click=id=>page.locator('#'+id).evaluate(el=>el.click())
    const run=n=>page.evaluate(n=>window.advance(n),n)
    async function start(kind){
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('peltotie-'+kind)
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.waitForFunction(()=>document.getElementById('primary').textContent.includes('tauko'),null,{polling:25})
      await run(1)
    }
    async function seek(label){
      const select=page.locator('#observations')
      const at=await select.locator('option').filter({hasText:label}).first().getAttribute('value')
      await select.selectOption(at)
      await run(1)
      if(await page.locator('#timeline').inputValue()!==at) throw Error(label)
      return Number(at)
    }
    for(const kind of ['phone','passenger']) for(const read of [false,true]) {
      await start(kind)
      await run(155)
      if(!await page.locator('#attention-engage').isVisible()) throw Error('Missing choice')
      await click(read?'attention-engage':'attention-dismiss')
      await run(90)
      if (read) {
        const panel=page.locator('#attention-panel')
        if(!await panel.locator('#attention-cue').isVisible() || !await panel.evaluate(el=>el.classList.contains('reading'))) throw Error('Missing reading view')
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
          window.advance(5)
        }
        key(false)
      })
      const title=await page.locator('#feedback-title').textContent()
      if(title!==(read?'Ajovireen ja tarkkaavaisuuden palaute':'Huomio säilyi liikenteessä')) throw Error(title)
      await click('review')
      const action=read?(kind==='phone'?'Puhelin otettiin käteen':'Katse siirtyi kutsukorttiin'):'Lukeminen siirrettiin tauolle'
      const tick=await seek(action)
      if(read) {
        if(!await page.locator('#attention-panel').isVisible() || await page.locator('#attention-engage').isVisible()) throw Error('Incorrect replay controls')
        const end=await seek('Lukeminen päättyi')
        if(end<=tick || await page.locator('#attention-panel').isVisible()) throw Error('Attention failed to return')
      }
      if(kind==='passenger' && read) {
        await click('primary')
        await click('open-history')
        await page.locator('#history-replay').waitFor()
        await page.reload()
        await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
        await click('open-history')
        await page.locator('#history-replay').waitFor()
        await click('history-replay')
        await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
        if(await seek(action)!==tick) throw Error('Saved replay changed the decision frame')
      }
      results.push({kind,read,tick})
    }
    for (const park of [true,false]) {
      await start('fatigue')
      await run(100)
      if(!(await page.locator('#attention-cue').textContent()).includes('haukottelet')) throw Error('Missing fatigue cue')
      if(park) {
        await run(150)
        await page.keyboard.press('x')
        await run(20)
        await page.keyboard.down('d')
        await run(5)
        await page.keyboard.up('d')
        await run(70)
        await page.keyboard.down('a')
        await run(5)
        await page.keyboard.up('a')
        await run(50)
        await page.keyboard.down('ArrowDown')
        await run(110)
        await page.keyboard.press('5')
        await run(2)
        await page.keyboard.up('ArrowDown')
      } else await run(900)
      const title=await page.locator('#feedback-title').textContent()
      if(title!==(park?'Pysähdyit lepäämään':'Ajovireen ja tarkkaavaisuuden palaute')) throw Error('Fatigue: '+title)
      if(!park && !(await page.locator('#rule-events').textContent()).includes('väsyneenä')) throw Error('Missing fatigue rating')
      await click('review')
      results.push({kind:'fatigue',park,tick:await seek(park?'Pysäköity lepoa varten':'Silmäluomet painuvat')})
    }
    return results
  } finally {await ctx.close()}
}
