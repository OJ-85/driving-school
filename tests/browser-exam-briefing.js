async root=>{
  const language=await root.evaluate(()=>new URL(location.href).searchParams.get('language') || 'fi')
  const labels={
    fi:{exam:'Koeajo',intro:'Alkukeskustelu',grade:'kaksi kakkosta',depot:'varikolle',length:'Koeajon pituus',rantala:'Rantalaan',koskela:'Koskelaan',directions:'Tämän kokeen reittiohjeet',tyre:'renkaan sivupinnat',road:'Aja Koivukatua',ask:'Kysy ajo-ohjeesta',answer:'Vastaanottajan ajo-ohje'},
    sv:{exam:'Körprov',intro:'Inledande samtal',grade:'två tvåor',depot:'depån',length:'Körprovets längd',rantala:'Rantala',koskela:'Koskela',directions:'Väganvisningar under provet',tyre:'alla fyra däcken',road:'Kör längs Koivukatu',ask:'Fråga om vägen',answer:'Förarprövarens anvisning'},
    en:{exam:'Driving test',intro:'Opening discussion',grade:'two grades of 2',depot:'depot',length:'Driving test length',rantala:'Rantala',koskela:'Koskela',directions:'Directions for this test',tyre:'all four tyres',road:'Drive along Koivukatu',ask:'Ask for directions',answer:'Examiner’s instruction'},
  }[language]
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
    if(language!=='fi'){
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    const click=id=>page.locator('#'+id).evaluate(node=>node.click())
    const step=()=>page.evaluate(()=>window.advanceBriefing())
    const start=async()=>{
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary');await step();await step()
    }
    const cabin=async action=>{await page.locator('[data-cabin="'+action+'"]').evaluate(node=>node.click());await step()}
    const expect=(ok,why)=>{if(!ok) throw Error(why)}
    await page.getByRole('button',{name:labels.exam,exact:true}).waitFor()
    await click('exam-mode')
    expect((await page.locator('#stage').textContent()).includes(labels.intro),'Missing opening discussion')
    const questions=page.locator('#exam-briefing details')
    await questions.nth(0).locator('summary').click()
    expect((await questions.nth(0).innerText()).includes(labels.grade),'Missing grading answer')
    await questions.nth(1).locator('summary').click()
    expect((await page.locator('#exam-route-answer').innerText()).includes(labels.depot),'Missing short route')
    await page.getByLabel(labels.length).selectOption('full')
    expect((await page.locator('#exam-route-answer').innerText()).includes(labels.rantala),'Wrong first destination')
    await page.evaluate(()=>{window.examSeedForTest=16})
    await click('change-exam-route')
    expect((await page.locator('#exam-route-answer').innerText()).includes(labels.koskela),'Route redraw left a stale answer')
    expect((await page.locator('#exam-streets li').allTextContents()).some(t=>t.includes(labels.koskela)),'Itinerary missed the redrawn destination')
    expect(await page.locator('#exam-format-picker').getAttribute('lang')===language,'Wrong format language')
    await page.getByLabel(labels.length).selectOption('short')
    await page.getByLabel(labels.directions).selectOption('text')
    await start()
    await cabin('door')
    await page.getByRole('button',{name:labels.ask,exact:true}).click();await step()
    expect(await page.locator('#title').innerText()===labels.answer,'Wrong examiner heading')
    expect((await page.locator('#description').innerText()).includes(labels.tyre),'Wrong inspection assignment')
    const tick=await page.locator('#developer-frame').innerText()
    await page.evaluate(()=>{for(let i=0;i<100;i++) window.advanceBriefing(8)})
    expect(tick===await page.locator('#developer-frame').innerText(),'Simulation ran during consultation')
    await start()
    expect(await page.locator('[data-cabin="door"]').getAttribute('aria-pressed')==='true','Inspection lost on resume')
    await cabin('inspect-component');await cabin('approve-component');await cabin('finish')
    await start()
    await click('ask-examiner')
    expect((await page.locator('#description').innerText()).includes(labels.road),'Missing current road instruction')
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
