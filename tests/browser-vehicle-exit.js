async root=>{
  const ctx=await root.context().browser().newContext({viewport:{width:980,height:740}})
  try{
    await ctx.addInitScript(()=>{
      let pending=[],time=100
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.tickExit=(ticks=1)=>{
        time+=ticks*(1000/60+.000001)
        const work=pending;pending=[];work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(root.url().split('?')[0]+'?debug=1')
    await page.getByLabel('Valitse harjoitus').selectOption('course-safe-exit')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const result=await page.evaluate(()=>{
      const el=id=>document.getElementById(id)
      const frame=window.tickExit
      const check=(ok,message)=>{if(!ok) throw Error(message)}
      const click=id=>{el(id).click();frame()}
      const act=name=>{document.querySelector('[data-cabin="'+name+'"]').click();frame()}
      const key=(name,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:name,bubbles:true}))
      click('primary');frame()
      check(!el('vehicle-exit').hidden && el('developer-traffic').textContent.includes('Ohittava pyöräilijä'),'Missing exit traffic')
      click('developer-toggle')
      check(el('developer-view').hidden,'Unable to switch back to the driving view')
      const brakeButton=document.querySelector('[data-cabin="parking-brake"]')
      act('parking-brake')
      check(el('parking-brake-switch').getAttribute('aria-pressed')==='true','Dashboard missed the cabin control')
      key('KeyK',true);key('KeyK',false);frame()
      check(!brakeButton.disabled,'Dashboard release did not reach the exit checklist')
      click('parking-brake-switch')
      check(brakeButton.disabled,'Dashboard application did not secure the parked car')
      act('stop-engine')
      key('Digit1',true);frame()
      check(el('exit-traffic').textContent.includes('lähestyy pyöräilijä'),'Mirror did not show cyclist')
      for(let i=0;i<42;i++) frame(8)
      key('Digit1',false);key('KeyQ',true);frame()
      check(el('exit-traffic').textContent.includes('ei näy liikkujaa'),'Blind spot did not clear')
      key('KeyQ',false);act('open-driver-door');act('leave-vehicle')
      check(el('feedback-title').textContent==='Poistuit autosta' && !el('rule-events').textContent,'Clean exit feedback')
      click('review')
      const select=el('observations')
      const open=[...select.options].find(o=>o.textContent.includes('ovi avattiin'))
      check(!!open,'Missing door event in replay')
      select.value=open.value;select.dispatchEvent(new Event('change'));frame()
      check(el('vehicle-exit').disabled && !document.querySelector('[data-cabin="leave-vehicle"]').hidden,'Door state not restored')
      click('primary');click('primary');frame()
      // The retry returns straight to a fresh drive.
      for(let i=0;i<19;i++) frame(8)
      act('open-driver-door')
      check(el('feedback-title').textContent==='Ovi esti pyöräilijän kulun','Unsafe door opening did not interrupt the drive')
      click('review')
      check(el('junction-checks').querySelectorAll('span[data-moment]').length===2,'Missing checks incorrectly marked as completed')
      check(!el('junction-moments').querySelector('[data-moment="bike"]'),'Cyclist never cleared the door')
      el('junction-moments').querySelector('[data-moment="blocked"]').click();frame()
      check(el('timeline').value===el('timeline').max,'Wrong blocked frame')
      check(el('junction-phase').textContent.includes('Pidä ovi kiinni'),'Missing door conflict advice')
      check(!el('trace-traffic-future').getAttribute('d'),'Path continues after danger')
      return {clean:true,doorTick:Number(open.value),unsafe:true}
    })
    if(errors.length) throw Error(errors.join(', '))
    return result
  }finally{await ctx.close()}
}
