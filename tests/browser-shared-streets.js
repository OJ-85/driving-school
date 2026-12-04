// Run from the production exercise picker, then seek the recorded movement in driver replay.
async root=>{
  const ctx=await root.context().browser().newContext({serviceWorkers:'block'})
  try{
    await ctx.addInitScript(()=>{
      let time=0,callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceStreet=()=>{
        time+=50.00001
        const work=callbacks
        callbacks=[]
        work.forEach(fn=>fn(time))
      }
    })
    const runs=[]
    for(const [id,bike,fast] of [
      ['koivula-living-street',false,false],['koivula-pedestrian-street',false,false],
      ['koivula-bicycle-street',true,false],['koivula-bicycle-street',true,true],
    ]){
      const page=await ctx.newPage()
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await page.locator('#primary').evaluate(n=>{n.click();window.advanceStreet()})
      const limits=await page.evaluate(({bike,fast})=>{
        const el=id=>document.getElementById(id)
        const held=new Set(),limits=new Set()
        function hold(code,on){
          if(on===held.has(code))return
          if(on)held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        for(let i=0;i<2200 && el('review').hidden;i++){
          const speed=Number(el('speed').textContent)
          const target=bike?8:5
          const stop=el('description').textContent.includes('Olet portin sisäpuolella')
          hold('ArrowUp',!stop && (fast || speed<target))
          hold('ArrowDown',stop || !fast && speed>target+1)
          window.advanceStreet()
          if(!el('speed-limit').hidden) limits.add(el('speed-limit').textContent)
        }
        for(const code of held)hold(code,false)
        if(el('review').hidden)throw Error('Drive did not finish')
        return [...limits]
      },{bike,fast})
      const title=await page.locator('#feedback-title').innerText()
      if(fast ? !(await page.locator('#rule-events').innerText()).includes('Osuma kadun käyttäjään') :
        !title.includes('turvallinen ajo'))throw Error(id+' '+title+' '+await page.locator('#rule-events').textContent())
      if(!limits.includes('30') || limits.includes('20')===bike)throw Error('Wrong limits '+limits)
      await page.locator('#review').evaluate(n=>n.click())
      const select=page.locator('#observations')
      const movement=select.locator('option').filter({hasText:bike?'Pyöräilijä lähtee':'Jalankulkija lähtee'})
      const tick=await movement.getAttribute('value')
      await select.selectOption(tick)
      if(!tick || await page.locator('#timeline').inputValue()!==tick)throw Error('Missing replay event')
      if(fast) {
        const row=page.locator('#rule-events li').filter({hasText:'Nopeusrajoitus ylittyi'})
        const citation=await row.locator('a').innerText(), checked=await row.locator('time').getAttribute('datetime')
        if(!citation.includes('C32') || !checked) throw Error('Missing posted-limit reference')
        await page.reload()
        await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
        await page.locator('#open-history').evaluate(n=>n.click())
        const saved=page.locator('#saved-events li').filter({hasText:'Nopeusrajoitus ylittyi'})
        await saved.locator('time').waitFor({state:'attached'})
        if(await saved.locator('a').innerText()!==citation || await saved.locator('time').getAttribute('datetime')!==checked)
          throw Error('Saved report lost the original citation')
      }
      runs.push({id,title,tick})
      await page.close()
    }
    return runs
  }finally{await ctx.close()}
}
