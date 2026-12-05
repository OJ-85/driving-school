async root=>{
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advancePassFrame=()=>{
        time+=1000/60+0.000001
        const work=pending; pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url().split('?')[0]+'?debug=1')
    const sizeMap=()=>field('developer-map').evaluate(canvas=>{canvas.style.flex='0 0 300px'})
    await field('developer-view').waitFor()
    await sizeMap()
    await click('open-settings')
    await field('settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await field('free-traffic-density').selectOption('busy')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const live=await page.evaluate(()=>{
      const snapshots={}
      for (let t=1;t<=580;t++) {
        window.dispatchEvent(new KeyboardEvent(t>55?'keydown':'keyup',{code:'ArrowUp',bubbles:true}))
        window.advancePassFrame()
        const tick=Number(document.getElementById('developer-frame').textContent.split(' ').at(-1))
        if (tick>=540 && tick<=550) snapshots[tick]=document.getElementById('developer-map').toDataURL()
      }
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
      document.getElementById('free-finish').click()
      window.advancePassFrame()
      return snapshots
    })
    const label='Near miss with another car · Keskuskatu'
    await field('rule-events').filter({hasText:label}).waitFor()
    await click('review')
    async function seek(){
      const event=field('rule-events').getByRole('button',{name:new RegExp(label)})
      if (await event.count()!==1) throw Error('Expected one car near miss')
      await event.evaluate(node=>node.click())
      await page.evaluate(()=>window.advancePassFrame())
      const tick=Number(await field('timeline').inputValue())
      if (!live[tick] || await field('developer-map').evaluate(canvas=>canvas.toDataURL())!==live[tick]) throw Error('Closest traffic frame differs at '+tick)
      return tick
    }
    const tick=await seek()
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await sizeMap()
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('timeline').waitFor()
    if (await seek()!==tick) throw Error('Saved near-miss time changed')
    return {tick,liveAndSavedMapMatch:true}
  } finally {await ctx.close()}
}
