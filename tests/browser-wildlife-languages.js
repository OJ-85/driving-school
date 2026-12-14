// Run against the production preview. Use the same 60 Hz clock as the recorded drives.
async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},deviceScaleFactor:0.5,serviceWorkers:'block'})
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceClip=ticks=>{
        const gl=document.querySelector('canvas').getContext('webgl2')
        const pixel=new Uint8Array(4)
        // Stay below the simulator's 150 ms cap and end exactly on the requested tick.
        const step=8
        for(let i=0,frame=0;i<ticks;i+=step){
          time+=Math.min(step,ticks-i)*1000/60+0.000001
          const work=pending
          pending=[]
          work.forEach(fn=>fn(time))
          // Drain queued WebGL work during fast playback and before navigating away.
          if(++frame%24===0 || i+step>=ticks) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        }
      }
    })
    const page=await ctx.newPage(), field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    const advance=ticks=>page.evaluate(n=>window.advanceClip(n),ticks)
    const select=(id,value)=>field(id).evaluate((node,v)=>{
      node.value=v
      node.dispatchEvent(new Event('change',{bubbles:true}))
    },value)
    const assert=(ok,message)=>{if(!ok) throw Error(message)}
    const changeLanguage=async code=>{
      await click('open-settings')
      await select('settings-language',code)
      await page.locator('#settings form[method="dialog"] button').evaluate(b=>b.click())
    }
    const encounters=[
      ['metsatie-hirvi-1',95,'älgen','moose'],
      ['metsatie-peura',119,'hjorten','deer'],
      ['metsatie-poro',114,'ren','reindeer'],
    ]
    await page.goto(root.url())
    await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    for(const language of ['sv','en']){
      await changeLanguage(language)
      await click('open-clips')
      assert(await field('clip-panel').getAttribute('lang')===language,'Wrong panel language')
      for(const [id,onset,sv,en] of encounters){
        await select('clip-select',id)
        await page.waitForFunction(()=>!document.getElementById('clip-start').disabled,null,{polling:25})
        assert((await field('clip-instructions').innerText()).toLowerCase().includes(language==='sv'?sv:en),'Wrong observation cue for '+id)
        await advance(1)
        await click('clip-start')
        await click('clip-pause')
        assert((await field('clip-pause').innerText())===(language==='sv'?'Fortsätt klippet':'Resume clip'),'Wrong pause state')
        // Render while paused so the first frame after setup establishes the clock
        // without consuming any of the response window.
        await advance(1)
        await click('clip-pause')
        await advance(onset+3)
        await click('clip-react')
        await advance(650)
        const result=await field('clip-result').innerText()
        assert(result===(language==='sv'?'Du upptäckte faran i tid':'You spotted the hazard in time'),
          'Wrong score for '+id+' ('+language+') '+result+' · '+await field('clip-status').textContent())
        assert((await field('clip-explanation').innerText()).toLowerCase().includes(language==='sv'?sv:en),'Wrong feedback')
        assert((await field('clip-source').getAttribute('hreflang'))===(language==='sv'?'sv':'fi'),'Wrong legal source')
        await click('clip-cue')
        assert(Number(await field('clip-seek').inputValue())===onset,'Wrong cue position')
        const value=await field('clip-seek').getAttribute('aria-valuetext')
        assert(value.includes(language==='sv'?',':'.'),'Wrong timestamp format '+value)
        await click('clip-response')
        const response=Number(await field('clip-seek').inputValue())
        assert(response===onset+3,'Wrong response frame for '+id+' · '+response)
      }
      assert((await field('clip-progress').innerText()).endsWith('3/50'),'Language duplicated progress')
      await click('clip-leave')
      await page.reload()
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    }
    await click('open-theory-exam')
    await field('te-start').waitFor()
    await click('te-start')
    await field('te-questions').waitFor()
    const pictureIds=['hirvi-piennar','hirvi-edessa','peura-vasen','peura-kaista','poro-tiella','poro-vastakaista']
    const riskIds=['riski-hirvi-pientareella','riski-peura-keskiviiva','riski-poro-kaistalla']
    await page.evaluate(({pictureIds,riskIds})=>{
      const key='ajovuoro.theory-exam.v1', attempt=JSON.parse(sessionStorage.getItem(key))
      const insert=(index,id,order)=>{
        const i=attempt.items.findIndex(item=>item.id===id)
        if(i>=0) attempt.items[i]=attempt.items[index]
        attempt.items[index]={id,order}
      }
      pictureIds.forEach((s,i)=>insert(15+i,'kuva-metsatie-'+s,[0,1]))
      riskIds.forEach((id,i)=>insert(65+i,id,[2,0,1]))
      attempt.index=65
      sessionStorage.setItem(key,JSON.stringify(attempt))
    },{pictureIds,riskIds})
    await page.reload()
    await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    for(const language of ['en','sv']){
      await changeLanguage(language)
      await click('open-theory-exam')
      await field('te-questions').waitFor()
      for(const index of [15,16,17,18,19,20,65,66,67]){
        await select('te-jump',String(index))
        await click('te-go')
        assert(await field('te-title').getAttribute('lang')===language,'Wrong question language at '+index+' for '+language+': '+await field('te-title').textContent())
        const desc=field('theory-description').locator('p')
        assert(await desc.getAttribute('lang')===language,'Wrong scene description language')
        if(index<65) {
          const image=field('theory-picture').locator('img')
          await image.waitFor()
          assert((await image.getAttribute('alt'))===(await desc.textContent()),'Mismatched picture description')
        } else {
          await field('theory-play').waitFor()
          await click('theory-play')
          await advance(10)
          await click('theory-play')
          assert(await field('te-answers').locator('label').first().getAttribute('lang')===language,'Wrong risk choices')
        }
      }
      if(language==='en'){
        await field('te-answers').locator('input[value="0"]').evaluate(r=>r.click())
        await click('te-leave')
      }
    }
    assert(await field('te-answers').locator('input[value="0"]').isChecked(),'Changed language lost the answer')
    await click('te-finish')
    await click('te-submit')
    const review=field('te-mistakes').locator('li').filter({hasText:'Varför finns det skäl att börja bromsa innan renen rör sig?'})
    assert((await review.textContent()).includes('Du kan inte veta när renen går undan'),'Wrong risk explanation')
    await click('te-leave')
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('ajovuoro')
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id:'riski-poro-kaistalla',step:0,dueDay:0})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }))
    await click('open-theory')
    for(let i=0;i<3;i++){
      await field('theory-form').waitFor()
      if((await field('theory-question').innerText()).startsWith('Varför finns det skäl')) break
      if(i===2) throw Error('Due reindeer question missing in practice')
      await field('theory-answers').locator('input').first().evaluate(r=>r.click())
      await click('theory-submit')
      await click('theory-next')
    }
    await field('theory-answers').locator('input[value="0"]').evaluate(r=>r.click())
    await click('theory-submit')
    assert((await field('theory-drive-goal').innerText()).includes('situationen som visas i klippet'),'Wrong practice recommendation')
    await click('theory-drive')
    assert(await field('exercise').inputValue()==='metsatie-reindeer','Wrong recommended drive')
    return {languages:['sv','en'],timedClips:3,pictures:6,riskQuestions:3,progress:'3/50',resumedAnswer:true,recommendedDrive:true}
  } finally {await ctx.close()}
}
