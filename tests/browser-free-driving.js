async root => {
  const context = await root.context().browser().newContext({viewport:{width:390,height:844}})
  try {
    await context.addInitScript(() => {
      let time=0, pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceFreeFrame=()=>{
        time+=1000/60+0.000001
        const work=pending; pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await context.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    await click('open-settings')
    await field('settings-language').selectOption('en')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    if(await field('title').textContent()!=='Free driving in Koivula' || await field('exercise-picker').isVisible()) throw Error('Free driving entry')
    await field('free-destination').selectOption('2')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await field('description').filter({hasText:'Park'}).waitFor()
    await page.evaluate(()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
      for(let i=0;i<405;i++) window.advanceFreeFrame()
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
      document.getElementById('free-finish').click()
      window.advanceFreeFrame()
    })
    await field('feedback-title').filter({hasText:'Free driving feedback'}).waitFor()
    await field('rule-events').filter({hasText:'Keskuskatu'}).waitFor()
    await click('review')
    const event=field('rule-events').locator('button').first()
    await event.evaluate(node=>node.click())
    const tick=await field('timeline').inputValue()
    if(Number(tick)<60) throw Error('Replay lost the assessed event')
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('timeline').waitFor()
    await field('title').filter({hasText:'Free driving in Koivula'}).waitFor()
    await event.evaluate(node=>node.click())
    if(await field('timeline').inputValue()!==tick) throw Error('Saved free drive changed the event time')
    await click('primary')
    await field('history').waitFor()
    await field('history').locator('form[method="dialog"] button').evaluate(node=>node.click())
    await click('free-mode')
    await field('free-destination').selectOption('0')
    await click('primary')
    await field('description').filter({hasText:'Current street'}).waitFor()
    await click('primary')
    await click('leave')
    if(await field('free-mode').getAttribute('aria-pressed')!=='false' || !await field('exercise-picker').isVisible()) throw Error('Could not leave free driving')
    await page.setViewportSize({width:320,height:700})
    for (const [language,mode,title,destination] of [['fi','Vapaa ajo','Vapaa ajo Koivulassa','Kirjasto'],['sv','Fri körning','Fri körning i Koivula','Biblioteket']]) {
      await click('open-settings')
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await page.getByRole('button',{name:mode,exact:true}).evaluate(node=>node.click())
      if(await field('title').textContent()!==title || !await field('free-destination').getByRole('option',{name:destination}).count()) throw Error('Missing '+language+' navigation')
      const density=field('free-traffic-density')
      const [label,heavy]=language==='fi' ? ['Liikennetiheys','Vilkas'] : ['Trafiktäthet','Livlig']
      if (!await page.getByLabel(label,{exact:true}).and(density).count() || !await density.getByRole('option',{name:heavy}).count()) throw Error('Missing '+language+' traffic controls')
      if(!await field('free-mode').evaluate(node=>node.getBoundingClientRect().right<=document.documentElement.clientWidth)) throw Error('Mode menu exceeds the viewport')
      await click('solo-mode')
    }
    return {selectedDestination:'Park',noDirections:true,savedEventTick:tick,languages:['fi','sv','en']}
  } finally { await context.close() }
}
