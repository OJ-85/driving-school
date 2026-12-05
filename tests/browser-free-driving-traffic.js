async root => {
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceTraffic=()=>{
        time+=1000/60+0.000001
        const work=pending; pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url().split('?')[0]+'?debug=1')
    await field('developer-view').waitFor()
    await click('open-settings')
    await field('settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
      for (let t=0;t<550;t++) window.advanceTraffic()
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
    })
    const picture=()=>field('developer-map').evaluate(canvas=>canvas.toDataURL())
    const finalPicture=await picture()
    await field('developer-traffic').filter({hasText:'Torikatua kiertävä auto'}).waitFor()
    await field('feedback-title').filter({hasText:'Collision with another car'}).waitFor()
    await click('review')
    const eventTick=async title=>{
      const event=field('rule-events').getByRole('button',{name:new RegExp(title)})
      if (await event.count()!==1) throw Error('Expected one '+title+' event')
      await event.evaluate(node=>node.click())
      await page.evaluate(()=>window.advanceTraffic())
      return Number(await field('timeline').inputValue())
    }
    const yieldTick=await eventTick('Crossing traffic had to brake')
    const contact=await eventTick('Collision with another car')
    if (yieldTick>=contact || contact!==Number(await field('timeline').getAttribute('max')) || await picture()!==finalPicture) throw Error('Live and replay traffic differ')
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('timeline').waitFor()
    if (await eventTick('Crossing traffic had to brake')!==yieldTick || await eventTick('Collision with another car')!==contact || await picture()!==finalPicture) throw Error('Saved replay changed the encounter')
    return {yieldTick,contact,matchingTrafficMap:true}
  } finally { await ctx.close() }
}
