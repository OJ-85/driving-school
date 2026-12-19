async root=>{
  const context=await root.context().browser().newContext({serviceWorkers:'block'})
  try {
    await context.addInitScript(()=>{
      // The cyclist is alongside the driver's door at tick 250.
      const random=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=a=>a instanceof Uint32Array && a.length===1 ? a.fill(100) : random(a)
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceExit=ticks=>{
        while(ticks>0){
          const n=Math.min(8,ticks)
          time+=n*1000/60+0.000001
          const work=pending;pending=[]
          work.forEach(fn=>fn(time))
          ticks-=n
        }
      }
    })
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const click=selector=>page.locator(selector).evaluate(node=>node.click())
    const frames=(n=1)=>page.evaluate(n=>window.advanceExit(n),n)
    const act=async name=>{await click('[data-cabin="'+name+'"]');await frames()}
    const start=async()=>{
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('#primary')
      await frames()
    }
    const secure=async()=>{await act('parking-brake');await act('stop-engine')}
    const open=async()=>{
      for(const key of ['1','q']){
        await page.keyboard.down(key);await frames();await page.keyboard.up(key)
      }
      await act('open-driver-door')
    }
    const exit=async count=>{
      await frames(320)
      await open()
      await act('leave-vehicle')
      await page.locator('#review').waitFor()
      if(await page.locator('#rule-events').textContent()) throw Error('Expected a clean exit')
      if(count===3) {
        await click('#review')
        if(await page.locator('#return-lesson').isVisible()) throw Error('Unexpected return button during replay')
        await click('#primary')
        await page.locator('#return-lesson').waitFor()
        await click('#return-lesson')
        if(!await extra.evaluate(el=>el===document.activeElement && el.textContent.includes('Suoritettu')))
          throw Error('Return did not focus the completed extra')
        if(!(await page.locator('#lesson-progress').innerText()).includes('0/1')) throw Error('Optional drive passed the core task')
      }
      await click('#open-history')
      await page.waitForFunction(n=>document.getElementById('history-drive').options.length===n,count,{polling:25})
      await page.reload()
      await page.locator('#startup').waitFor({state:'hidden'})
      await click('#guided-mode')
      await page.locator('#lesson-extras').waitFor()
    }
    const extra=page.locator('#lesson-extras button').filter({hasText:'Turvallinen autosta poistuminen'})
    await page.goto(root.url())
    await page.locator('#exercise').selectOption('course-safe-exit')
    await start()
    await secure()
    await frames(245)
    await open()
    await click('#rule-events button[aria-describedby]')
    await start()
    await exit(2)
    if((await extra.textContent()).includes('Suoritettu')) throw Error('Retry credited as extra practice after reload')
    await extra.evaluate(node=>node.click())
    await start()
    await secure()
    await exit(3)
    await extra.filter({hasText:'Suoritettu'}).waitFor({state:'attached'})
    return {retryCredited:false,fullDriveCredited:true}
  } finally {await context.close()}
}
