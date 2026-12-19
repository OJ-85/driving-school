async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:800,height:620},serviceWorkers:'block'})
  try {
    await ctx.addInitScript(()=>{
      let time=0, callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceDrive=(ticks=3)=>{
        time+=ticks*(1000/60+0.000001)
        const work=callbacks
        callbacks=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage(), results=[]
    for(const late of [false,true]) {
      await page.goto(root.url())
      await page.locator('#startup').waitFor({state:'hidden'})
      await page.locator('#open-settings').evaluate(node=>node.click())
      await page.locator('#graphics-quality').selectOption('low')
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await page.getByLabel('Valitse harjoitus').selectOption('soratie-kelirikko')
      await page.locator('#conditions').filter({hasText:'Kevät · soratie · kelirikko'}).waitFor()
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await page.locator('#primary').evaluate(node=>{node.click();window.advanceDrive()})
      const screenshot=async name=>page.screenshot({path:'test-results/gravel-'+name+'.png',clip:await page.locator('.viewport').boundingBox()})
      if(!late) {
        await page.waitForLoadState('networkidle')
        await page.evaluate(()=>window.advanceDrive())
        await screenshot('warning')
      }
      await page.evaluate(late=>{
        const el=id=>document.getElementById(id)
        const held=new Set()
        function hold(code,on) {
          if(held.has(code)===on) return
          if(on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        const gl=document.querySelector('canvas').getContext('webgl2')
        for(let i=0;i<860 && el('review').hidden;i++) {
          const at=parseInt(el('trip').textContent), speed=parseInt(el('speed').textContent)
          const target=at>=(late?180:125) ? 17 : 35
          hold('ArrowUp',speed<target)
          hold('ArrowDown',speed>target+1 && at>=(late?180:125))
          window.advanceDrive(8)
          // Keep the manual clock from queuing an entire drive ahead of the renderer.
          if(i%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('WebGL context lost on Soratie')
        for(const code of held) hold(code,false)
        if(el('review').hidden) throw Error('Soratie did not finish')
      },late)
      const title=await page.locator('#feedback-title').innerText()
      if(title!=='Kelirikko-osuus ajettu') throw Error(title)
      const rules=await page.locator('#rule-events').textContent()
      if(rules.includes('Vauhti oli liian suuri')!==late) throw Error('Incorrect speed feedback '+rules)
      const source=page.locator('#rule-events li').filter({hasText:'5 § ja harjoituksen tilannenopeustavoite'})
      if(late) {
        await source.filter({hasText:'Harjoituksen tavoite vaurion kohdalla on enintään 20 km/h.'})
          .locator('time[datetime="2026-12-19"]').first().waitFor()
      } else if(await source.count()) throw Error('Clean crossing reported a speeding event')
      const body=await page.locator('#feedback-body').innerText()
      if(!body.includes('oikea eturengas') || !body.includes('vasen eturengas')) throw Error(body)
      await page.locator('#review').evaluate(node=>node.click())
      const choices=page.locator('#observations'), timeline=page.locator('#timeline')
      const find=async label=>Number(await choices.locator('option').filter({hasText:label}).getAttribute('value'))
      const brake=await find('Ensimmäinen jarrutus')
      const rut=await find('Pehmeä ajoura · ensikosketus')
      const hole=await find('Veden täyttämä painanne · ensikosketus')
      if(!brake || (brake>rut)!==late || hole<=rut) throw Error('Incorrect contact order '+[brake,rut,hole])
      for(const [tick,wheel,name] of [[rut,'oikea eturengas','rut'],[hole,'vasen eturengas','depression']]) {
        await choices.selectOption(String(tick))
        if(await timeline.inputValue()!==String(tick) || !(await page.locator('#timestamp').textContent()).includes(wheel)) throw Error('Missing tyre at '+tick)
        if(!late) {
          await timeline.evaluate((node,tick)=>{node.value=String(tick-95);node.dispatchEvent(new Event('input'));window.advanceDrive()},tick)
          await screenshot(name)
        }
      }
      results.push({late,brake,rut,hole,body})
    }
    return results
  } finally {await ctx.close()}
}
