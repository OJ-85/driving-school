async root => {
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceTurnFrame=()=>{
        time+=1000/60+0.000001
        const work=pending; pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    await click('open-settings')
    await field('settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await field('free-destination').selectOption('1') // The navigator asks for a left turn.
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      for (let t=1;t<=990;t++) {
        key('ArrowUp',t<150 || t%100<18)
        key('KeyD',t>=776 && t<859)
        if (t===820 || t===821) key('KeyX',t===820)
        window.advanceTurnFrame()
      }
      key('ArrowUp',false)
      document.getElementById('free-finish').click()
      window.advanceTurnFrame()
    })
    const label='Turn signal started too late · Torikatu'
    await field('rule-events').filter({hasText:label}).waitFor()
    await click('review')
    const seek=async ()=>{
      const event=field('rule-events').getByRole('button',{name:new RegExp(label)})
      if (await event.count()!==1) throw Error('Expected one late signal on the actual exit street')
      await event.evaluate(node=>node.click())
      return Number(await field('timeline').inputValue())
    }
    const tick=await seek()
    if (tick<=820 || tick>=990) throw Error('Replay did not seek to the confirmed turn')
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('timeline').waitFor()
    if (await seek()!==tick) throw Error('Saved turn time changed')
    return {actualExit:'Torikatu',lateSignalTick:tick,restored:true}
  } finally { await ctx.close() }
}
