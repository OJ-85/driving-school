// Check all pictures in a saved exam, then follow a missed observation into the recorded drive.
async root => {
  const ctx=await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try{
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceBend=()=>{
        time+=1000/60+0.000001
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage(), el=id=>page.locator('#'+id)
    const click=id=>el(id).evaluate(node=>node.click())
    const choose=(id,value)=>el(id).evaluate((node,v)=>{
      node.value=v
      node.dispatchEvent(new Event('change',{bubbles:true}))
    },value)
    const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    const assert=(ok,message)=>{if(!ok) throw Error(message)}
    const cases=[
      ['7',0],['119',0,'7'],['338',1],['443',0],['494',1],['530',1],['600',0,'443'],
      ['700',1],['822',1,'700'],['fast-238',0,'338'],['fast-294',0,'443'],['fast-308',1],
    ]
    await page.goto(root.url())
    await ready()
    const language=await page.evaluate(()=>new URL(location.href).searchParams.get('checkLanguage') || 'fi')
    await click('open-settings')
    await choose('settings-language',language)
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await click('open-theory-exam')
    await el('te-start').waitFor()
    await click('te-start')
    await el('te-questions').waitFor()
    await page.evaluate(cases=>{
      const key='ajovuoro.theory-exam.v1',attempt=JSON.parse(sessionStorage.getItem(key))
      for(const [i,[name]] of cases.entries()){
        const index=i+15,id='kuva-course-corner-ruts-'+name,prev=attempt.items.findIndex(item=>item.id===id)
        if(prev>=0) attempt.items[prev]=attempt.items[index]
        attempt.items[index]={id,order:[0,1]}
      }
      attempt.index=15
      sessionStorage.setItem(key,JSON.stringify(attempt))
    },cases)
    await page.reload()
    await ready()
    await click('open-theory-exam')
    await el('te-questions').waitFor()
    const prompts=[]
    for(const [i,[name,correct,reference]] of cases.entries()){
      await choose('te-jump',String(15+i))
      await click('te-go')
      const panel=el('theory-picture'), images=panel.locator('img')
      await images.first().waitFor()
      const expected=reference?[name,reference]:[name]
      const desc=await el('theory-description').locator('p').textContent()
      assert(await images.count()===expected.length,name+' picture count')
      for(const [j,label] of expected.entries()){
        const image=images.nth(j)
        const suffix=language==='fi'?'':'-'+language
        const src=await image.getAttribute('src')
        assert(src.includes('corner-ruts-'+label+suffix+'-'),name+' image '+label)
        assert(desc.includes(await image.getAttribute('alt')),name+' alternative text')
      }
      assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1),name+' mobile overflow')
      assert(await el('te-title').getAttribute('lang')===language,name+' language')
      prompts.push(await el('te-title').textContent())
      await el('te-answers').locator('input[value="'+(1-correct)+'"]').evaluate(n=>n.click())
    }
    await click('te-finish')
    await click('te-submit')
    for(const prompt of prompts){
      const row=el('te-mistakes').locator('li').filter({hasText:prompt})
      assert(await row.locator('p').last().getAttribute('lang')===language,'Wrong correction for '+prompt)
      assert((await row.locator('a').getAttribute('href')).includes(language==='sv'?'/sv/lagstiftning/2018/729':'/fi/lainsaadanto/2018/729'),'Law for '+prompt)
    }
    await click('te-leave')
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('ajovuoro')
      req.onerror=()=>reject(req.error)
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id:'kuva-course-corner-ruts-494',step:0,dueDay:0})
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
    }))
    await click('open-theory')
    for(let i=0;i<6;i++){
      await el('theory-form').waitFor()
      if(await el('theory-question').innerText()===prompts[4]) break
      if(i===5) throw Error('Rut contact picture missing from practice')
      await el('theory-answers').locator('input').first().evaluate(n=>n.click())
      await click('theory-submit')
      await click('theory-next')
    }
    await el('theory-answers').locator('input[value="0"]').evaluate(n=>n.click())
    await click('theory-submit')
    await click('theory-drive')
    assert(await el('exercise').inputValue()==='course-corner-ruts','Wrong drive')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{
      const keys=new Set()
      function hold(code,on){
        if(keys.has(code)===on) return
        if(on) keys.add(code)
        else keys.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      window.advanceBend()
      for(let t=0;t<950 && document.getElementById('review').hidden;t++){
        hold('ArrowDown',t<120)
        hold('ArrowUp',t>=120 && t%30<5)
        // Keyboard steering builds gradually. Hold long enough to reach the pictured
        // contact change at tick 494 and finish the bend without leaving the lane.
        hold('KeyD',t>=314 && t<630 && t%30<22)
        window.advanceBend()
      }
      for(const key of keys) hold(key,false)
    })
    await click('review')
    assert(await el('rut-change').textContent()===({fi:'Näytä urakosketuksen muutos',sv:'Visa första ändringen i spårkontakten',en:'Show first change in rut contact'})[language],'Wrong replay language')
    await click('rut-change')
    const tick=await el('timeline').inputValue()
    assert(tick==='494','Expected first rut contact change at 494, got '+tick)
    assert((await el('timestamp').textContent()).includes('3/4'),'Wrong tyre count')
    return {language,pictures:12,comparisons:5,replayTick:494,tyresInRuts:3}
  }finally{await ctx.close()}
}
