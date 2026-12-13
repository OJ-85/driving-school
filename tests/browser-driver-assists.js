async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:800,height:620}})
  try {
    await ctx.addInitScript(()=>{
      let pending=[],time=0
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advance=ticks=>{
        time+=ticks*1000/60+0.000001
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage(), results=[]
    const instrument=page.locator('#assist-instruments')
    const click=id=>page.locator('#'+id).evaluate(el=>el.click())
    const table=page.locator('#assist-comparison tbody')
    for (const [abs,esc,clean] of [[true,true,true],[true,true,false],[false,true,false],[true,false,false],[false,false,false]]) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('course-driver-assists')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      for (const [id,on] of [['assist-abs',abs],['assist-esc',esc]]) {
        const input=page.locator('#'+id)
        if (await input.isChecked() !== on) await click(id)
      }
      await click('primary')
      await page.waitForFunction(()=>document.getElementById('primary').textContent.includes('tauko'),null,{polling:25})
      const seen=await page.evaluate(clean=>{
        const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        let cues='', cockpit='', driving=false
        window.advance(1)
        for(let t=0;t<1400 && document.getElementById('review').hidden;) {
          // Keyboard steering builds up gradually at speed, so the clean run holds each key longer
          // and then drives on past the finish instead of coasting.
          const rightUntil=clean ? 22 : 40, leftFrom=clean ? 230 : 40, leftUntil=clean ? 255 : 80
          if(clean && t>=275 && !driving) { key('ArrowUp',true); driving=true }
          const brakeFrom=clean ? 0 : 6, brakeUntil=clean ? 12 : 25
          if(t===0 || t===rightUntil) key('KeyD',t===0)
          if(t===brakeFrom || t===brakeUntil) key('ArrowDown',t===brakeFrom)
          if(t===leftFrom || t===leftUntil) key('KeyA',t===leftFrom)
          if(!clean && t===81) key('ArrowUp',true)
          const next=[6,8,12,18,25,36,rightUntil,leftFrom,leftUntil,81,275].filter(n=>n>t)
          const ticks=Math.min(8,...next.map(n=>n-t))
          window.advance(ticks)
          if(t===8 || t===18 || t===36){
            cues+=document.getElementById('description').textContent
            cockpit+=' '+document.getElementById('assist-instruments').textContent
          }
          t+=ticks
        }
        key('ArrowUp',false)
        return {cues,cockpit}
      },clean)
      const brakeState=abs?'ABS säätää':'Pyörät lukossa'
      if(!seen.cues.includes(brakeState) || !seen.cockpit.includes(brakeState)) throw Error('Missing brake intervention')
      if(!esc && !seen.cockpit.includes('ESC pois')) throw Error('Wrong stability control setting')
      if((await table.locator('tr').count())!==4) throw Error('Missing comparison rows')
      const own=await table.locator('[data-selected]').innerText()
      if(!own.includes('ABS '+(abs?'päällä':'pois')+', ESC '+(esc?'päällä':'pois')+' (oma ajo)')) throw Error(own)
      if(clean && !own.includes('Rata suoritettu')) throw Error('Expected both gates to clear: '+own)
      const rows=await table.innerText()
      await click('review')
      const observations=page.locator('#observations')
      const label=abs?'ABS säätää jarrutusta':'Pyörät lukossa'
      const tick=await observations.locator('option').filter({hasText:label}).getAttribute('value')
      await observations.selectOption(tick)
      if(!(await page.locator('#timestamp').textContent()).includes(label)) throw Error('Wrong intervention frame')
      if((await page.locator('#camera').textContent()).includes('ohjaamoon')) await click('camera')
      await page.evaluate(()=>window.advance(1))
      await instrument.filter({hasText:brakeState}).waitFor()
      if (await table.innerText()!==rows) throw Error('Live/replay comparison mismatch')
      if(!abs && !esc) {
        await click('primary')
        await click('open-history')
        await page.locator('#history-replay').waitFor()
        await page.reload()
        await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
        await click('open-history')
        await page.locator('#history-replay').waitFor()
        await click('history-replay')
        await page.locator('#stage').filter({hasText:'Tallennettu uusinta'}).waitFor()
        if(await table.innerText()!==rows) throw Error('Saved replay changed the comparison')
      }
      results.push(own)
    }
    await page.goto(root.url())
    await page.getByLabel('Valitse harjoitus').selectOption('course-avoidance-dry')
    await click('primary')
    await page.evaluate(()=>window.advance(1))
    if(!await instrument.isHidden()) throw Error('Assist display leaked onto the dry course')
    return results
  } finally {await ctx.close()}
}
