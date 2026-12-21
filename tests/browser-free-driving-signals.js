async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    await ctx.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceTurnFrame=(ticks=1)=>{
        time+=ticks*1000/60+0.000001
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
      window.advanceTurnFrame()
      // Keyboard steering builds gradually. Hold the right key until the exit is aligned.
      // Batch identical inputs without skipping any key transition or accelerator pulse.
      const changes=[150,690,698,745,810,816,820,821,863,900,1110,1341]
      for (let t=1;t<=1340;) {
        key('ArrowUp',t<150 || t%100<18 || t>=900 && t<1110)
        key('KeyD',t>=745 && t<863)
        if (t===690 || t===698) key('Digit3',t===690)
        if (t===810 || t===816) key('KeyE',t===810)
        if (t===820 || t===821) key('KeyX',t===820)
        const n=Math.min(8,changes.find(tick=>tick>t)-t,t%100<18 ? 18-t%100 : 100-t%100)
        window.advanceTurnFrame(n)
        t+=n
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
      if (await event.count()!==1) throw Error('Expected one finding for '+label)
      await event.evaluate(node=>node.click())
      return Number(await field('timeline').inputValue())
    }
    const tick=await seek(label)
    const shoulder='Right blind spot checked too late · Torikatu'
    const observationTick=await seek(shoulder)
    const missedMirror=await field('rule-events').getByRole('button',{name:/Right mirror check missed/}).count()
    if (observationTick<=745 || observationTick>=810 || observationTick>=tick || missedMirror) throw Error('Turn observation mismatch '+JSON.stringify({observationTick,tick,missedMirror}))
    const stop='Stop line crossed without stopping · Torikatu'
    const stopTick=await seek(stop)
    const speedTicks=[]
    for (const limit of [40,30]) speedTicks.push(await seek('Speed limit exceeded · Torikatu · '+limit+' km/h'))
    if (!(tick<speedTicks[0] && speedTicks[0]<stopTick && stopTick<speedTicks[1])) throw Error('Event order approaching STOP changed')
    if (tick<=820 || tick>=990) throw Error('Replay did not seek to the confirmed turn')
    async function guide(language) {
      const panel=field('junction-guide')
      if(await panel.getAttribute('lang')!==language) throw Error('Wrong guide language')
      async function jump(key,tick) {
        const row=panel.locator('button[data-moment="'+key+'-'+tick+'"]')
        await row.evaluate(node=>{node.click();window.advanceTurnFrame()})
        if(await row.getAttribute('aria-current')!=='time' || Number(await field('timeline').inputValue())!==tick)
          throw Error('Wrong guide time '+key)
      }
      const path=id=>field(id).getAttribute('d')
      await jump('look',690)
      await jump('turn',771)
      if(await panel.locator('[aria-current=time]').count()!==1) throw Error('Duplicate turn target')
      if((await field('feedback-tip').textContent()).includes('Turn left')) throw Error('Stale directions after finishing')
      if(!await path('trace-player-past') || !await path('trace-player-future') || !await path('free-body'))
        throw Error('Missing turn path')
      if(await field('cycle-exercise').getAttribute('display')!=='none') throw Error('Unexpected cycle practice overlay')
      const reading=await field('shared-reading').textContent()
      const signalDelay=language==='en' ? '0.82 s' : '0,82 s'
      if(!reading.includes(signalDelay)) throw Error('Missing signal timing at turn onset '+reading)
      if(language==='en' && (!reading.includes('Mirror · checked') || !reading.includes('Blind spot · too late')))
        throw Error('Wrong confirmed observations '+reading)
      if(process.env.ROUTE_SCREENSHOTS) {
        await page.locator('canvas').first().scrollIntoViewIfNeeded()
        await page.screenshot({path:'output/route-turn-'+language+'.png'})
        await panel.evaluate(node=>node.scrollIntoView({block:'start'}))
        await page.screenshot({path:'output/route-guide-'+language+'.png'})
      }
      await jump('look',810)
      const delay=language==='en' ? '0.65 s' : '0,65 s'
      if(!(await field('junction-phase').textContent()).includes(delay)) throw Error('Missing turn check delay in '+language)
      await jump('indicator',820)
      if(!(await field('shared-reading').textContent()).includes(signalDelay)) throw Error('Missing signal timing at activation')
      await jump('exit',863)
      if(!(await field('junction-phase').textContent()).includes(signalDelay)) throw Error('Missing signal timing at confirmed exit')
      await jump('limit',932)
      if(!/40 km\/h/.test(await field('shared-reading').textContent())) throw Error('Higher speed limit missing')
      await jump('limit',1260)
      await jump('line',1298)
      if(!await path('free-stop-line') || !/30 km\/h/.test(await field('shared-reading').textContent())) throw Error('Missing STOP approach')
      if(process.env.ROUTE_SCREENSHOTS) {
        await page.locator('canvas').first().scrollIntoViewIfNeeded()
        await page.screenshot({path:'output/route-stop-'+language+'.png'})
      }
      await field('observations').selectOption('932')
      if(await field('timeline').inputValue()!=='932') throw Error('Wrong speed sign in observations')
      await click('camera')
    }
    if(observationTick!==771 || tick!==863 || stopTick!==1298 || speedTicks.join()!=='1141,1319') throw Error('Unexpected assessment ticks')
    await guide('en')
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    await field('history').waitFor({state:'hidden'})
    await field('timeline').waitFor()
    if (await seek(label)!==tick || await seek(shoulder)!==observationTick || await seek(stop)!==stopTick) throw Error('Saved turn or STOP time changed')
    for (const [i,limit] of [40,30].entries()) {
      if (await seek('Speed limit exceeded · Torikatu · '+limit+' km/h')!==speedTicks[i]) throw Error('Saved speeding event changed')
    }
    if(new URL(root.url()).searchParams.has('retry')) {
      const original=await field('history-drive').inputValue()
      async function verifyRetryStart() {
        await field('timeline').waitFor()
        if(await field('timeline').inputValue()!=='1058') throw Error('Replay opened on an inherited event')
        if(!(await field('retry-start').innerText()).includes('17.6 s')) throw Error('Missing retry start time')
        if(await field('jump').isVisible()) throw Error('Offered a jump to a new error on a clean retry')
        if(await seek(shoulder)!==771) throw Error('Could not inspect a carried-over observation')
        await click('retry-start')
        if(await field('timeline').inputValue()!=='1058') throw Error('Wrong handover tick')
      }
      await field('rule-events').locator('li').filter({hasText:stop}).locator('button[aria-describedby]').evaluate(node=>node.click())
      await field('description').filter({hasText:'paused at 17.6 s'}).waitFor()
      await click('primary')
      await page.evaluate(()=>{
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown',bubbles:true}))
        window.advanceTurnFrame()
        for(let i=0;i<32;i++) window.advanceTurnFrame(8)
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown',bubbles:true}))
        document.getElementById('free-finish').click()
        window.advanceTurnFrame()
      })
      await field('feedback-title').filter({hasText:'Free driving feedback'}).waitFor()
      await field('retry-summary').filter({hasText:'Retry · Resumed at 17.6 s · 0 new events'}).waitFor()
      if(!await field('improvement').evaluate(node=>node.hidden) || !await field('suggested-practice').evaluate(node=>node.hidden))
        throw Error('A clean retry suggested a fix for a mistake made before taking control')
      if(await field('area-grades').locator('.retry-grade').filter({hasText:'No new grade for this retry.'}).count()!==2)
        throw Error('Missing explanation for whole-drive grades on a clean retry')
      if(await field('rule-events').locator('li').filter({hasText:'From the previous drive'}).count()!==2)
        throw Error('Incorrect inherited event labels in feedback')
      await click('review')
      await verifyRetryStart()
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
      await page.reload()
      await field('startup').waitFor({state:'hidden'})
      await click('open-history')
      await field('history-outcome').filter({hasText:'Resumed at 17.6 s · 0 new events'}).waitFor()
      await field('saved-grades').locator('.retry-grade').filter({hasText:'No new grade for this retry.'}).nth(1).waitFor()
      const saved=field('saved-events').locator('button')
      await saved.filter({hasText:shoulder}).waitFor()
      if(await saved.count()!==2 || await saved.filter({hasText:'From the previous drive'}).count()!==2)
        throw Error('Lost or misclassified turn mistakes')
      await field('share-progress').locator('summary').evaluate(node=>node.click())
      await click('create-share')
      await field('share-url').waitFor()
      const teacher=await ctx.newPage()
      await teacher.goto(await field('share-url').inputValue())
      await teacher.locator('#report-recent tr').first().filter({hasText:'Retry · 0 new events'}).waitFor()
      if(await teacher.locator('#report-observations li').count()) throw Error('A replayed mistake was counted twice')
      for(const [lang,expected] of [['fi','Uusi yritys · 0 uutta tapahtumaa'],['sv','Nytt försök · 0 nya händelser']]) {
        await teacher.locator('#report-language').selectOption(lang)
        await teacher.locator('#report-recent tr').first().filter({hasText:expected}).waitFor()
      }
      await teacher.close()
      await click('history-replay')
      await verifyRetryStart()
      await click('primary')
      await field('history').waitFor()
      await saved.filter({hasText:shoulder}).evaluate(node=>node.click())
      await field('timeline').waitFor()
      if(await field('timeline').inputValue()!=='771') throw Error('Explicit event seek ignored')
      await click('primary')
      await field('history').waitFor()
      await field('history-drive').selectOption(original)
      await saved.filter({hasText:stop}).waitFor()
      if(await saved.count()!==5 || await saved.filter({hasText:'From the previous drive'}).count())
        throw Error('The saved original was changed')
      await click('history-replay')
      await field('timeline').waitFor()
      if(await seek(stop)!==stopTick) throw Error('Original STOP marker moved')
      if(await field('retry-start').isVisible() || await field('retry-summary').isVisible())
        throw Error('Original drive inherited retry controls')
      return {stopTick,retryStart:stopTick-240,originalEvents:5,inherited:2,newEvents:0}
    }
    for (const language of ['fi','sv']) {
      await click('primary')
      await page.locator('#history form[method="dialog"] button').first().evaluate(node=>node.click())
      await click('open-settings')
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await click('open-history')
      await field('history-replay').waitFor()
      await click('history-replay')
      await field('history').waitFor({state:'hidden'})
      await field('timeline').waitFor()
      await guide(language)
    }
    // Retry the signal from the archived Swedish replay. The handover belongs
    // before steering at 771, while the original finding stays at the exit at 863.
    await field('rule-events').locator('li').filter({hasText:'Du blinkade för sent · Torikatu'})
      .locator('button[aria-describedby]').evaluate(node=>node.click())
    for(const [language,expected] of [
      ['sv',/8,9 s.*Svängen började 4 s senare.*Du blinkade för sent.*14,4 s/],
      ['fi',/8,9 s.*Käännös alkoi 4 s myöhemmin.*Suuntamerkki tuli liian myöhään.*14,4 s/],
      ['en',/8\.9 s.*turn began 4 s later.*Turn signal started too late.*14\.4 s/],
    ]) {
      if(language!=='sv') {
        await click('open-settings')
        await field('settings-language').selectOption(language)
        await field('settings').evaluate(dialog=>new Promise(resolve=>{
          dialog.addEventListener('close',()=>resolve(true),{once:true})
          dialog.querySelector('form[method=dialog] button').click()
        }))
      }
      const description=await field('description').textContent()
      if(!expected.test(description)) throw Error('Wrong signal retry context '+description)
    }
    await click('primary')
    await page.evaluate(()=>{
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      window.advanceTurnFrame()
      const changes=[690,698,705,710,716,745,863,901]
      for(let t=532;t<=900;) {
        key('ArrowUp',t%100<18)
        key('KeyD',t>=745 && t<863)
        if(t===690 || t===698) key('Digit3',t===690)
        if(t===698 || t===705) key('KeyX',t===698)
        if(t===710 || t===716) key('KeyE',t===710)
        const n=Math.min(8,changes.find(tick=>tick>t)-t,t%100<18 ? 18-t%100 : 100-t%100)
        window.advanceTurnFrame(n)
        t+=n
      }
      key('ArrowUp',false)
      document.getElementById('free-finish').click()
      window.advanceTurnFrame()
    })
    await field('retry-summary').filter({hasText:'Retry · Resumed at 8.9 s · 0 new events'}).waitFor()
    await click('review')
    if(await field('timeline').inputValue()!=='531') throw Error('Wrong turn retry handover')
    const exit=page.locator('button[data-moment="exit-863"]')
    if(!(await exit.textContent()).includes('Torikatu')) throw Error('The corrected drive missed the original exit')
    return {actualExit:'Torikatu',lateSignalTick:tick,observationTick,displayed,speedTicks,stopTick,restored:true,signalRetry:531}
  } finally { await ctx.close() }
}
