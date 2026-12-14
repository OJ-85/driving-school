async root=>{
  const pedestrian=new URL(root.url()).searchParams.has('walker')
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advancePassFrame=(ticks=1)=>{
        time+=ticks*1000/60+0.000001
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
    await field('free-traffic-density').selectOption(pedestrian ? 'quiet' : 'busy')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    const live=await page.evaluate(pedestrian=>{
      const snapshots={}
      window.advancePassFrame()
      const end=pedestrian ? 1680 : 580
      const changes=pedestrian ? [241,384,1563,1564,1565,end+1] : [56,540,end+1]
      for (let t=1;t<=end;) {
        const gas=pedestrian ? t>240 && (t<384 || t%100<18) : t>55
        window.dispatchEvent(new KeyboardEvent(gas?'keydown':'keyup',{code:'ArrowUp',bubbles:true}))
        const n=Math.min(!pedestrian && t>=540 && t<=550 ? 1 : 8,changes.find(at=>at>t)-t,t%100<18 ? 18-t%100 : 100-t%100)
        window.advancePassFrame(n)
        t+=n
        const tick=Number(document.getElementById('developer-frame').textContent.split(' ').at(-1))
        if (pedestrian ? tick===1563 : tick>=540 && tick<=550) snapshots[tick]=document.getElementById('developer-map').toDataURL()
      }
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
      document.getElementById('free-finish').click()
      window.advancePassFrame()
      return snapshots
    },pedestrian)
    const label=pedestrian ? 'Near miss at the pedestrian crossing · Keskuskatu' : 'Near miss with another car · Keskuskatu'
    await field('rule-events').filter({hasText:label}).waitFor()
    await click('review')
    async function seek(){
      const event=field('rule-events').getByRole('button',{name:new RegExp(label)})
      if (await event.count()!==1) throw Error('Expected one near miss with this road user')
      await event.evaluate(node=>node.click())
      await page.evaluate(()=>window.advancePassFrame())
      const tick=Number(await field('timeline').inputValue())
      if(pedestrian) {
        if(tick!==1563) throw Error('Expected measured pedestrian gap at 1563, got '+tick)
        if(!(await field('junction-phase').textContent()).includes('47 cm at 20 km/h')) throw Error('Missing clearance evidence')
      }
      if (!live[tick] || await field('developer-map').evaluate(canvas=>canvas.toDataURL())!==live[tick]) throw Error('Closest traffic frame differs at '+tick)
      return tick
    }
    const tick=await seek()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await sizeMap()
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('history').waitFor({state:'hidden'})
    await field('timeline').waitFor()
    if (await seek()!==tick) throw Error('Saved near-miss time changed')
    return {tick,liveAndSavedMapMatch:true}
  } finally {await ctx.close()}
}
