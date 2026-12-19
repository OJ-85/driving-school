async root => {
  const context=await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceFrame=(ticks=1)=>{
        time+=ticks*(1000/60+0.000001)
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await context.newPage()
    for(const mode of ['follow','miss','closed']) {
      await page.goto(root.url(),{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      if(mode==='follow') {
        await page.locator('#open-settings').evaluate(node=>node.click())
        await page.locator('#graphics-quality').selectOption('low')
        await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
      }
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-detour-koskela')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(mode=>{
        const get=id=>document.getElementById(id), held=new Set()
        const gl=document.querySelector('canvas').getContext('webgl2')
        function hold(code,on) {
          if (held.has(code)===on) return
          if(on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        // The signed road turns right, left, left, right. Repeat the same pedal inputs on all runs.
        const turns=mode==='closed'?[]:mode==='miss'?[720]:[720,1544,2590,3414]
        const changes=[18,...turns.flatMap(start=>[start-28,start-27,start,start+105])]
        for(let t=0,frame=0;t<4050 && get('review').hidden;frame++) {
          const index=turns.findIndex(start=>t>=start && t<start+105)
          const signal=turns.findIndex(start=>t===start-28)
          hold('ArrowDown',t<18)
          hold('ArrowUp',t>=18 && t%52<9)
          hold('KeyA',index===1 || index===2)
          hold('KeyD',index===0 || index===3)
          hold('KeyZ',signal===1 || signal===2)
          hold('KeyX',signal===0 || signal===3)
          const next=changes.find(tick=>tick>t)??Infinity
          const ticks=Math.min(8,(t%52<9?9:52)-t%52,next-t)
          window.advanceFrame(ticks)
          t+=ticks
          // Drain queued rendering work during accelerated playback, before the next navigation.
          if(frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('WebGL context lost during '+mode)
        for(const code of held) hold(code,false)
        const title=get('feedback-title').textContent
        if(get('review').hidden || (mode==='follow')!==(title==='Palasit kiertotieltä Järvitielle'))
          throw Error(mode+' '+title+' '+get('rule-events').textContent)
        get('review').click()
      },mode)
      if(await page.locator('#junction-guide-title').textContent()!=='Opasteet ja reittivalinnat') throw Error('Missing Finnish guide')
      if(mode==='follow') {
        const choices=page.locator('#feedback-body button')
        if(await choices.count()!==4) throw Error('Missing detour decisions')
        let last=0
        for(const [i,direction] of ['oikealle','vasemmalle','vasemmalle','oikealle'].entries()) {
          if(!(await choices.nth(i).textContent()).includes('Koskela '+direction)) throw Error('Wrong exit label')
          await choices.nth(i).evaluate(el=>el.click())
          const tick=Number(await page.locator('#timeline').inputValue())
          if(tick<=last) throw Error('Wrong replay decision')
          last=tick
        }
      } else {
        const event=mode==='closed' ? /Ajoit kiertotien sulkuaitaan/ : /Valitsit toisen reitin/
        const row=page.locator('#rule-events li').filter({hasText:event})
        if(mode==='closed') {
          if(await row.locator('a').textContent()!=='Tieliikennelaki 729/2018, 3 ja 8 §' ||
            await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Wrong closure reference')
        } else if(await row.locator('time,a').count()) throw Error('Route choice was treated as a legal violation')
        await page.locator('#rule-events').getByRole('button',{name:event}).evaluate(el=>el.click())
        const tick=Number(await page.locator('#timeline').inputValue())
        if(tick<=0) throw Error('Missed event seek')
        const key=mode==='closed'?'closed':'direction'
        await page.locator('#junction-guide button[data-moment="'+key+'"]').evaluate(el=>{el.click();window.advanceFrame()})
        if(Number(await page.locator('#timeline').inputValue())!==tick) throw Error('Wrong guide event')
        const reading=await page.locator('#shared-reading').textContent()
        if(mode==='closed') {
          if(!reading.includes('Tie suljettu · Järvitie') || !reading.includes('Koskela oikealle') ||
            await page.locator('#feedback-body button').count() || !await page.locator('#signposted-closure').getAttribute('d'))
            throw Error('Missing closed road or invented exit')
        } else if(!reading.includes('Koskela vasemmalle') || !reading.includes('Oma valinta · Myllytie suoraan'))
          throw Error('Missing exit comparison')
      }
    }
    return ['follow','miss','closed']
  } finally {await context.close()}
}
