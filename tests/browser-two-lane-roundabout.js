async root=>{
  const ctx=await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceFrame=(ticks=1)=>{
        time+=ticks*(1000/60+.000001)
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const result=[]
    const setLanguage=async language=>{
      await page.locator('#open-settings').evaluate(node=>node.click())
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#graphics-quality').selectOption('low')
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    }
    const drives=[
      {language:'en',early:false,left:'Steer left',right:'Steer right',exitCue:'Puistotie is the next exit',
        actor:'Car in the outer lane', changeLabel:'Lane change started'},
      {language:'sv',early:true,left:'Styr åt vänster',right:'Styr åt höger',exitCue:'Nästa avfart är Puistotie',
        actor:'Bil i yttre körfältet', changeLabel:'Körfältsbytet började'},
    ]
    for(const drive of drives) {
      const {early,language,actor,changeLabel}=drive
      await page.goto(root.url())
      await page.locator('#startup').waitFor({state:'hidden'})
      await setLanguage(language)
      await page.locator('#exercise').selectOption('asemanaukio-two-lane')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      if(await page.locator('#other-label').textContent()!==actor) throw Error('Wrong outer-lane vehicle label')
      await page.locator('#primary').evaluate(node=>{node.click(); window.advanceFrame()})
      const feedback=await page.evaluate(({early,left,right,exitCue})=>{
        const el=id=>document.getElementById(id)
        const held=new Set()
        function hold(code,on){
          if(on===held.has(code)) return
          if(on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        let exitSignalled=false
        const gl=document.querySelector('canvas').getContext('webgl2')
        const change=early ? 0 : 400
        // Keep the checks and indicator on their exact ticks. Render at 15 fps between actions.
        const actions=[change+8,change+20,change+26]
        for(let t=0,frames=0;t<5000 && el('review').hidden;){
          const cue=el('description').textContent
          hold('Digit3',t===change+8)
          hold('KeyE',t===change+20)
          const exit=!exitSignalled && cue.includes(exitCue)
          hold('KeyX',t===change+26 || exit)
          if(exit) exitSignalled=true
          hold('ArrowUp',Number(el('speed').textContent)<15)
          hold('KeyA',cue.startsWith(left))
          hold('KeyD',cue.startsWith(right))
          const next=actions.find(at=>at>t)
          const step=actions.includes(t) || exit ? 1 : Math.min(4,(next??5000)-t)
          window.advanceFrame(step)
          t+=step
          if(++frames%24===0) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('Roundabout WebGL context lost')
        for(const code of held)hold(code,false)
        if(el('review').hidden) throw Error('Roundabout drive did not end')
        return [el('feedback-title').textContent,el('feedback-body').textContent,el('rule-events').textContent]
      },drive)
      if(!early && (feedback[0]!=='Roundabout passed safely' || !feedback[1].includes('safe gap in the outer lane')))throw Error(feedback.join(' '))
      if(early && !feedback[2].includes('Föraren i det yttre körfältet måste bromsa'))throw Error(feedback.join(' '))
      await page.locator('#review').evaluate(n=>n.click())
      if(early) {
        const row=page.locator('#rule-events li').filter({hasText:'Föraren i det yttre körfältet måste bromsa'})
        if(await row.locator('a').filter({hasText:'35 §'}).getAttribute('hreflang')!=='sv' ||
          await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing Swedish lane change source')
      }
      const select=page.locator('#observations'),change=select.locator('option').filter({hasText:changeLabel})
      const tick=await change.getAttribute('value')
      await select.selectOption(tick)
      if(Number(tick)<=0 || await page.locator('#timeline').inputValue()!==tick)throw Error('Missing lane-change replay frame')
      if(!early){
        const outer=select.locator('option').filter({hasText:'Car established in the outer lane'})
        const completed=Number(await outer.getAttribute('value'))
        if(!(completed>Number(tick)))throw Error('Missing completed move after lane change started')
      }
      result.push({language,early,feedback,tick})
    }
    await page.reload()
    await page.locator('#startup').waitFor({state:'hidden'})
    await setLanguage('en')
    await page.locator('#open-history').evaluate(n=>n.click())
    await page.locator('#history-replay').evaluate(n=>n.click())
    const saved=page.locator('#rule-events').getByRole('button',{name:/The driver in the outer lane had to brake/})
    const savedRow=page.locator('#rule-events li').filter({hasText:'The driver in the outer lane had to brake'})
    if(await savedRow.locator('a').filter({hasText:'section 35'}).getAttribute('hreflang')!=='fi' ||
      await savedRow.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing saved lane change source')
    await saved.evaluate(n=>n.click())
    const eventTick=await page.locator('#timeline').inputValue()
    const start=await page.locator('#observations option').filter({hasText:'Lane change started'}).getAttribute('value')
    if(start!==result[1].tick || eventTick!==start) throw Error('Saved lane-change frame changed')
    return {drives:result,savedEnglishTick:eventTick}
  }finally{await ctx.close()}
}
