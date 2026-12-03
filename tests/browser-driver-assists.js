async root => {
  const ctx=await root.context().browser().newContext()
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
        let cues=''
        window.advance(1)
        for(let t=0;t<1400 && document.getElementById('review').hidden;) {
          const rightUntil=clean ? 9 : 40, leftFrom=clean ? 235 : 40, leftUntil=clean ? 249 : 80
          const brakeFrom=clean ? 0 : 6, brakeUntil=clean ? 12 : 25
          if(t===0 || t===rightUntil) key('KeyD',t===0)
          if(t===brakeFrom || t===brakeUntil) key('ArrowDown',t===brakeFrom)
          if(t===leftFrom || t===leftUntil) key('KeyA',t===leftFrom)
          if(!clean && t===81) key('ArrowUp',true)
          const ticks=t<=leftUntil ? 1 : 5
          window.advance(ticks)
          if(t===8 || t===18 || t===36) cues+=document.getElementById('description').textContent
          t+=ticks
        }
        key('ArrowUp',false)
        return cues
      },clean)
      if(!seen.includes(abs?'ABS säätää':'Pyörät lukossa')) throw Error('Missing live brake cue '+seen)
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
    return results
  } finally {await ctx.close()}
}
