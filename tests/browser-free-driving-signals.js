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
    const displayed=await page.evaluate(()=>{
      const limits=[]
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      for (let t=1;t<=1340;t++) {
        key('ArrowUp',t<150 || t%100<18 || t>=900 && t<1110)
        key('KeyD',t>=776 && t<859)
        if (t===690 || t===698) key('Digit3',t===690)
        if (t===810 || t===816) key('KeyE',t===810)
        if (t===820 || t===821) key('KeyX',t===820)
        window.advanceTurnFrame()
        const limit=document.getElementById('speed-limit').textContent
        if (limits.at(-1)!==limit) limits.push(limit)
      }
      key('ArrowUp',false)
      document.getElementById('free-finish').click()
      window.advanceTurnFrame()
      return limits
    })
    if (displayed.join()!=='30,40,30') throw Error('Unexpected dashboard limits '+displayed)
    const label='Turn signal started too late · Torikatu'
    await field('rule-events').filter({hasText:label}).waitFor()
    await click('review')
    const seek=async (label)=>{
      const event=field('rule-events').getByRole('button',{name:new RegExp(label)})
      if (await event.count()!==1) throw Error('Expected one late signal on the actual exit street')
      await event.evaluate(node=>node.click())
      return Number(await field('timeline').inputValue())
    }
    const tick=await seek(label)
    const shoulder='Right blind spot check missed · Torikatu'
    const observationTick=await seek(shoulder)
    const missedMirror=await field('rule-events').getByRole('button',{name:/Right mirror check missed/}).count()
    if (observationTick<=776 || observationTick>=810 || observationTick>=tick || missedMirror) throw Error('Turn observation mismatch '+JSON.stringify({observationTick,tick,missedMirror}))
    const stop='Stop line crossed without stopping · Torikatu'
    const stopTick=await seek(stop)
    const speedTicks=[]
    for (const limit of [40,30]) speedTicks.push(await seek('Speed limit exceeded · Torikatu · '+limit+' km/h'))
    if (!(tick<speedTicks[0] && speedTicks[0]<stopTick && stopTick<speedTicks[1])) throw Error('Event order approaching STOP changed')
    if (tick<=820 || tick>=990) throw Error('Replay did not seek to the confirmed turn')
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('timeline').waitFor()
    if (await seek(label)!==tick || await seek(shoulder)!==observationTick || await seek(stop)!==stopTick) throw Error('Saved turn or STOP time changed')
    for (const [i,limit] of [40,30].entries()) {
      if (await seek('Speed limit exceeded · Torikatu · '+limit+' km/h')!==speedTicks[i]) throw Error('Saved speeding event changed')
    }
    return {actualExit:'Torikatu',lateSignalTick:tick,observationTick,displayed,speedTicks,stopTick,restored:true}
  } finally { await ctx.close() }
}
