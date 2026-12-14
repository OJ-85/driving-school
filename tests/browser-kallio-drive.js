async root => {
  const context=await root.context().browser().newContext({viewport:{width:1000,height:760}})
  try {
    await context.addInitScript(()=>{
      let queue=[], time=0
      window.kallioClips=[]
      window.kallioEffects=0
      // Navigation uses decoded recordings. Impact bursts use the same generated
      // noise buffer as the driving loop, but play it once through a filter.
      const recordings=new WeakSet()
      const decode=AudioContext.prototype.decodeAudioData
      AudioContext.prototype.decodeAudioData=async function(...args) {
        const buffer=await decode.apply(this,args)
        recordings.add(buffer)
        return buffer
      }
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args) {
        if (!this.loop && !recordings.has(this.buffer)) window.kallioEffects++
        if (!this.loop && recordings.has(this.buffer) && this.buffer.duration>1 && this.buffer.getChannelData(0).some(sample=>Math.abs(sample)>0.01))
          window.kallioClips.push(document.getElementById('description').textContent)
        return start.apply(this,args)
      }
      window.requestAnimationFrame=fn=>queue.push(fn)
      window.framesForDrive=count=>{
        // Simulate at 60 Hz with up to six physics steps per rendered frame.
        const gl=document.querySelector('canvas').getContext('webgl2')
        let rendered=0
        while (count>0) {
          const steps=Math.min(count,6)
          count-=steps
          time+=steps*1000/60+0.000001
          const current=queue
          queue=[]
          current.forEach(fn=>fn(time))
          // Keep the accelerated clock from queuing a whole drive of GPU work before reload.
          if (++rendered%25===0 || count===0) {
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
            if (gl.isContextLost()) throw Error('WebGL context lost during the Kallio drive')
          }
        }
      }
    })
    const page=await context.newPage()
    const requests=[]
    page.on('request',req=>{ if (/church-(approach|bay|stop)-.*\.mp3$/.test(req.url())) requests.push(req.url()) })
    page.setDefaultTimeout(20000)
    const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    // CI has timed out on these reloads now and then. Report which one and what the page was doing.
    const reload=async label=>{
      const started=Date.now(), answer=(work,ms)=>Promise.race([work.catch(error=>'error '+error.message),new Promise(done=>setTimeout(()=>done('no answer in '+ms+' ms'),ms))])
      const before=await answer(page.evaluate(()=>({mode:document.getElementById('drive-panel').dataset.mode,worker:navigator.serviceWorker.controller?.state??null})),5000)
      try { await page.reload({waitUntil:'domcontentloaded'}) }
      catch (error) {
        const after=await answer(page.evaluate(()=>document.readyState+' '+location.href),5000)
        throw Error(`Reload ${label} failed after ${Date.now()-started} ms (${String(error.message).split('\n')[0]}). Before: ${JSON.stringify(before)}. After: ${JSON.stringify(after)}`)
      }
    }
    const click=id=>page.locator('#'+id).evaluate(el=>el.click())
    const frames=n=>page.evaluate(n=>window.framesForDrive(n),n)
    const result=async title=>{
      if (await page.locator('#feedback-title').innerText()!==title) throw Error('Unexpected outcome: '+await page.locator('#feedback-title').innerText())
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    }
    await page.goto(root.url())
    await ready()
    await click('open-kallio-map')
    await click('open-kallio-drive')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    if (await page.locator('#exercise').inputValue()!=='helsinki-kallio-v1-church-approach') throw Error('Map did not select the exercise')
    await page.locator('#primary').focus()
    await page.keyboard.press('Enter')
    await frames(2)
    if (!await page.locator('#kallio-drive-credit').isVisible() || await page.locator('#district-city').innerText()!=='Helsinki') throw Error('Missing Helsinki drive attribution')
    const cues=['Seuraa Itäistä Papinkatua','Hidasta ja aja kokonaan','Pysäytä auto tähän.']
    async function cue(i) {
      await page.waitForFunction(({i,text})=>window.kallioClips.length===i+1 && window.kallioClips[i].includes(text),{i,text:cues[i]},{polling:25})
      if (!(await page.locator('#road-caption .caption-text').innerText()).includes(cues[i])) throw Error('Caption differs from the active navigation clip')
    }
    await cue(0)
    await page.keyboard.down('ArrowUp')
    await frames(220)
    await page.keyboard.up('ArrowUp')
    await frames(130)
    await cue(1)
    await frames(237)
    await cue(2)
    await page.keyboard.down('ArrowDown')
    await frames(65)
    await page.keyboard.up('ArrowDown')
    await result('Pysähdyit ruutuun')
    if (requests.length!==3) throw Error('Repeated or missing Kallio recording')
    await click('review')
    const seek=async key=>{
      await page.locator('#junction-moments [data-moment="'+key+'"]').evaluate(button=>button.click())
      await frames(1)
      return Number(await page.locator('#timeline').inputValue())
    }
    const brakeTick=await seek('bay-brake')
    if (!brakeTick || !(await page.locator('#kallio-brake').getAttribute('d')).startsWith('M')) throw Error('Missing brake marker')
    if (await seek('bay-stop')!==Number(await page.locator('#timeline').getAttribute('max'))) throw Error('Wrong bay stop frame')
    if (!(await page.locator('#shared-reading').textContent()).includes('Takana') ||
      !(await page.locator('#kallio-bay').getAttribute('d')).endsWith(' Z') ||
      !(await page.locator('#kallio-body').getAttribute('d')).endsWith(' Z')) throw Error('Bay or whole-car measurement missing')
    if(process.env.ROUTE_SCREENSHOTS) await page.screenshot({path:'output/kallio-stop.png'})
    for (const [tick,text] of [[580,cues[2]],[340,cues[1]],[10,cues[0]]]) {
      await page.locator('#timeline').evaluate((el,tick)=>{el.value=String(tick); el.dispatchEvent(new Event('input'))},tick)
      if (!(await page.locator('#timestamp').innerText()).includes(text)) throw Error('Replay did not restore the direction at tick '+tick)
    }
    if (await page.evaluate(()=>window.kallioClips.length)!==3) throw Error('Scrubbing replay played live navigation')
    await click('primary')
    await click('open-settings')
    await page.locator('#settings-language').selectOption('sv')
    await page.locator('#sound-navigation').evaluate(el=>{if(el.checked)el.click()})
    await page.locator('#settings form[method="dialog"] button').evaluate(el=>el.click())
    await click('primary')
    await frames(2)
    if (!(await page.locator('#description').innerText()).includes('Följ Östra Prästgatan') ||
      !(await page.locator('#road-caption .caption-text').innerText()).includes('Följ Östra Prästgatan')) throw Error('Muted guidance lost the Swedish directions')
    await page.keyboard.down('ArrowUp')
    await page.keyboard.down('d')
    await frames(220)
    await page.keyboard.up('d')
    await page.keyboard.up('ArrowUp')
    await result('Kontakt med kantstenen')
    if (await page.evaluate(()=>window.kallioClips.length)!==3) throw Error('Muted retry played a navigation clip')
    if (!await page.evaluate(()=>window.kallioEffects>0)) throw Error('Muting directions also silenced the kerb impact')
    await click('review')
    await click('jump')
    const tick=Number(await page.locator('#timeline').inputValue())
    if (!tick || tick!==Number(await page.locator('#timeline').getAttribute('max'))) throw Error('Wrong collision frame')
    await reload('after the kerb replay')
    await ready()
    await click('open-history')
    const savedContact=page.locator('#saved-events button').filter({hasText:'Kontakt med kantstenen'})
    await savedContact.waitFor()
    await savedContact.evaluate(button=>button.click())
    await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
    if (Number(await page.locator('#timeline').inputValue())!==tick || !await page.locator('#kallio-drive-credit').isVisible()) throw Error('Archived Helsinki collision did not restore')
    if (!(await page.locator('#timestamp').innerText()).includes('Kontakt med kantstenen')) throw Error('Archived collision still gives an active driving instruction')
    await reload('after the archived replay')
    await ready()
    await click('open-settings')
    await page.locator('#sound-navigation').evaluate(el=>{if(!el.checked)el.click()})
    await page.locator('#settings form[method="dialog"] button').evaluate(el=>el.click())
    await click('open-kallio-map')
    await page.getByRole('button',{name:'Väj för en fotgängare i Berghäll'}).evaluate(el=>el.click())
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    if (await page.locator('#exercise').inputValue()!=='helsinki-kallio-v1-church-crossing') throw Error('Map selected the wrong crossing lesson')
    await page.locator('#primary').focus()
    await page.keyboard.press('Enter')
    await frames(2)
    if (!(await page.locator('#description').innerText()).includes('Ge fotgängaren fri passage')) throw Error('Missing crossing instruction')
    await page.waitForFunction(()=>window.kallioClips.some(text=>text.includes('Ge fotgängaren fri passage')),null,{polling:25})
    async function hold(key,ticks) {
      await page.keyboard.down(key)
      await frames(ticks)
      await page.keyboard.up(key)
    }
    await hold('ArrowUp',220)
    await frames(140)
    await hold('ArrowDown',440)
    await hold('ArrowUp',220)
    await frames(59)
    await hold('ArrowDown',100)
    await result('Du stannade i rutan')
    if (!(await page.locator('#source').innerText()).includes('27') || !(await page.locator('body').innerText()).includes('Du lät fotgängaren gå över gatan obehindrat.')) throw Error('Missing right-of-way feedback')
    await click('primary')
    await frames(2)
    await hold('ArrowUp',220)
    await frames(240)
    await result('Kollision med en fotgängare')
    await reload('after the pedestrian collision')
    await ready()
    await click('open-history')
    await page.locator('#saved-events button').filter({hasText:'Kollision med fotgängaren'}).first().evaluate(button=>button.click())
    await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
    const crossingTick=Number(await page.locator('#timeline').inputValue())
    if (crossingTick<=0 || crossingTick!==Number(await page.locator('#timeline').getAttribute('max')) ||
      !(await page.locator('#timestamp').innerText()).includes('Kollision med en fotgängare')) throw Error('Pedestrian impact replay did not restore')
    if (await seek('walk-315726910')>=crossingTick || !(await page.locator('#shared-reading').textContent()).includes('Fotgängare · Avstånd'))
      throw Error('Missing church crossing approach in Swedish')
    if (await page.locator('#junction-moments [data-moment="bay-stop"]').count()) throw Error('Unexpected arrival after a collision')
    return {cleanStop:true,navigationClips:3,replayCues:3,archivedContactTick:tick,pedestrianYield:true,pedestrianImpactTick:crossingTick}
  } finally { await context.close() }
}
