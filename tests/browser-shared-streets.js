// Run from the production exercise picker, then seek the recorded movement in driver replay.
async root=>{
  const street=new URL(root.url()).searchParams.get('street')
  const ctx=await root.context().browser().newContext({serviceWorkers:'block',viewport:{width:850,height:650},deviceScaleFactor:.5})
  try{
    await ctx.addInitScript(()=>{
      let time=0,callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceStreet=()=>{
        time+=1000/60*8+.00001
        const work=callbacks
        callbacks=[]
        work.forEach(fn=>fn(time))
      }
    })
    const runs=[]
    for(const [key,id,bike,fast] of [
      ['home','koivula-living-street',false,false],['walk','koivula-pedestrian-street',false,false],
      ['cycle','koivula-bicycle-street',true,false],['cycle','koivula-bicycle-street',true,true],
    ]){
      if(street && street!==key)continue
      const page=await ctx.newPage()
      const errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      const by=id=>page.locator('#'+id)
      const click=id=>by(id).evaluate(node=>node.click())
      const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      async function settings(language) {
        await ready()
        await click('open-settings')
        await by('graphics-quality').selectOption('low')
        await by('settings-language').selectOption(language)
        await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
      }
      async function jump(marker) {
        const button=by('junction-guide').locator('button[data-moment="'+marker+'"]')
        if(await button.count()!==1) throw Error(marker+' in '+await by('junction-moments').textContent())
        await button.evaluate(node=>{node.click();window.advanceStreet()})
        if(await button.getAttribute('aria-current')!=='time') throw Error('Missed '+marker)
        return Number(await by('timeline').inputValue())
      }
      await page.goto(root.url())
      await settings('fi')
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
        const gl=document.querySelector('canvas').getContext('webgl2')
        for(let i=0;i<910 && el('review').hidden;i++){
          const speed=Number(el('speed').textContent)
          const target=bike?8:5
          const stop=el('description').textContent.includes('Olet portin sisäpuolella')
          hold('ArrowUp',!stop && (fast || speed<target))
          hold('ArrowDown',stop || !fast && speed>target+1)
          window.advanceStreet()
          if(i%24===23)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
          if(!el('speed-limit').hidden) limits.add(el('speed-limit').textContent)
        }
        for(const code of held)hold(code,false)
        if(gl.isContextLost())throw Error('Shared street WebGL context lost')
        if(el('review').hidden)throw Error('Drive did not finish')
        return [...limits]
      },{bike,fast})
      const title=await page.locator('#feedback-title').innerText()
      if(fast ? !(await page.locator('#rule-events').innerText()).includes('Osuma kadun käyttäjään') :
        !title.includes('turvallinen ajo'))throw Error(id+' '+title+' '+await page.locator('#rule-events').textContent())
      if(!limits.includes('30') || limits.includes('20')===bike)throw Error('Wrong limits '+limits)
      await page.locator('#review').evaluate(n=>n.click())
      const start=await jump('start')
      const user=bike?'Pyöräilijä':'Jalankulkija'
      if(await by('other-label').textContent()!==user || !await by('other-car').isVisible()) throw Error('Missing legend '+user)
      if(!await by('junction-paths').isVisible() || !await by('shared-gap').getAttribute('d')) throw Error('Missing gap')
      if(!await by('trace-player-future').getAttribute('d') || !await by('trace-traffic-future').getAttribute('d')) throw Error('Missing recorded paths')
      if(!/Oma auto .*km.h.*Väli/.test(await by('shared-reading').textContent())) throw Error('Missing measurements')
      const closest=await jump(fast?'touch':'closest')
      if(fast) {
        if(await by('shared-gap').getAttribute('d') || !/0 cm/.test(await by('shared-reading').textContent())) throw Error('Gap at impact')
      } else if(bike) {
        if(!((await jump('slow'))<(await jump('resume')))) throw Error('Wrong bicycle events')
      } else {
        if((await jump('clear'))<=start) throw Error('Premature crossing')
        if(key==='walk' && !((await jump('gate'))<(await jump('parked')))) throw Error('Stop before gate')
      }
      const select=page.locator('#observations')
      const movement=select.locator('option').filter({hasText:bike?'Pyöräilijä lähtee':'Jalankulkija lähtee'})
      const tick=await movement.getAttribute('value')
      await select.selectOption(tick)
      if(Number(tick)!==start || await by('timeline').inputValue()!==tick)throw Error('Missing replay event')
      await page.evaluate(()=>window.advanceStreet())
      if(!await by('junction-paths').isHidden())throw Error('Overlay in cockpit')
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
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
      if(!fast) {
        await click('primary')
        const language=key==='walk'?'sv':'en'
        await settings(language)
        await page.reload()
        await ready()
        await click('open-history')
        await by('history-replay').waitFor()
        await click('history-replay')
        await by('replay-tools').waitFor()
        if(await jump('start')!==start || await jump('closest')!==closest) throw Error('Saved timing changed')
        if(bike && !(await by('junction-phase').textContent()).includes('approach the sign')) throw Error('Premature entry advice')
        const label=language==='sv'?'Minsta avstånd':'Smallest gap'
        if(!(await by('junction-moments').textContent()).includes(label))throw Error('Missing '+label)
        if(key==='walk') {
          await page.setViewportSize({width:390,height:844})
          if(!await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth)) throw Error('Replay panel overflow')
        }
        if(typeof process!=='undefined' && process.env.SHARED_SCREENSHOTS) {
          await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
          await page.screenshot({path:'output/shared-'+key+'.png'})
        }
      }
      if(errors.length)throw Error(errors.join(' | '))
      runs.push({id,title,tick,closest})
      await page.close()
    }
    if(!runs.length) throw Error('Unknown shared street '+street)
    return runs
  }finally{await ctx.close()}
}
