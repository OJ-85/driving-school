async root=>{
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844}})
  try{
    await ctx.addInitScript(()=>{
      let pending=[],time=100
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceBriefing=(ticks=1)=>{
        time+=ticks*(1000/60+.000001)
        const work=pending;pending=[];work.forEach(fn=>fn(time))
      }
      const draw=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(window.examSeedForTest ?? 0) : draw(array)
      const request=window.fetch.bind(window)
      window.routeRequests=[]
      window.fetch=(url,...options)=>{
        if(/\/start-[^/]+\.mp3$/.test(String(url))) window.routeRequests.push(String(url))
        return request(url,...options)
      }
    })
    const page=await ctx.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(root.url().split('?')[0]+'?debug=1')
    await page.locator('#developer-view').waitFor()
    const click=id=>page.locator('#'+id).evaluate(node=>node.click())
    const step=()=>page.evaluate(()=>window.advanceBriefing())
    const start=async()=>{
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary');await step();await step()
    }
    const cabin=async action=>{await page.locator('[data-cabin="'+action+'"]').evaluate(node=>node.click());await step()}
    const expect=(ok,why)=>{if(!ok) throw Error(why)}
    await click('exam-mode')
    expect((await page.locator('#stage').textContent()).includes('Alkukeskustelu'),'Missing opening discussion')
    const questions=page.locator('#exam-briefing details')
    await questions.nth(0).locator('summary').click()
    expect((await questions.nth(0).innerText()).includes('kaksi kakkosta'),'Missing grading answer')
    await questions.nth(1).locator('summary').click()
    expect((await page.locator('#exam-route-answer').innerText()).includes('varikolle'),'Missing short route')
    await page.getByLabel('Koeajon pituus').selectOption('full')
    expect((await page.locator('#exam-route-answer').innerText()).includes('Rantalaan'),'Wrong first destination')
    await page.evaluate(()=>{window.examSeedForTest=16})
    await click('change-exam-route')
    expect((await page.locator('#exam-route-answer').innerText()).includes('Koskelaan'),'Route redraw left a stale answer')
    await page.getByLabel('Koeajon pituus').selectOption('short')
    await page.getByLabel('Tämän kokeen reittiohjeet').selectOption('text')
    await start()
    await cabin('door')
    await click('ask-examiner');await step()
    expect((await page.locator('#description').innerText()).includes('renkaan sivupinnat'),'Wrong inspection assignment')
    const tick=await page.locator('#developer-frame').innerText()
    await page.evaluate(()=>{for(let i=0;i<100;i++) window.advanceBriefing(8)})
    expect(tick===await page.locator('#developer-frame').innerText(),'Simulation ran during consultation')
    await start()
    expect(await page.locator('[data-cabin="door"]').getAttribute('aria-pressed')==='true','Inspection lost on resume')
    await cabin('inspect-component');await cabin('approve-component');await cabin('finish')
    await start()
    await click('ask-examiner')
    expect((await page.locator('#description').innerText()).includes('Aja Koivukatua'),'Missing current road instruction')
    expect(await page.evaluate(()=>window.routeRequests.length)===0,'Text-only exam fetched a voice clip')
    await click('leave')
    expect(await page.locator('#exam-briefing').isHidden(),'Briefing leaked into ordinary driving')
    await click('exam-mode')
    expect(await page.locator('#exam-directions').inputValue()==='settings' && await page.locator('#exam-briefing details[open]').count()===0,'New exam retained discussion choices')
    await start()
    await cabin('inspect-component');await cabin('approve-component');await cabin('finish')
    await start()
    await page.waitForFunction(()=>window.routeRequests.length>0,null,{polling:25})
    expect(!errors.length,errors.join(', '))
    return {shortAndFullBriefings:true,routeRedraw:true,pauseAt:tick,textOnly:true,defaultAudioRestored:true}
  }finally{await ctx.close()}
}
