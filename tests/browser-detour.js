async root => {
  const context=await root.context().browser().newContext()
  try {
    await context.addInitScript(()=>{
      let time=0, pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceFrame=()=>{
        time+=1000/60+0.000001
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await context.newPage()
    for(const mode of ['follow','miss','closed']) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-detour-koskela')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await page.evaluate(mode=>{
        const get=id=>document.getElementById(id), held=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if(on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        // The signed road turns right, left, left, right. Repeat the same pedal inputs on all runs.
        const turns=mode==='closed'?[]:mode==='miss'?[737]:[737,1564,2613,3444]
        for(let t=0;t<4050 && get('review').hidden;t++) {
          const index=turns.findIndex(start=>t>=start && t<start+99)
          const signal=turns.findIndex(start=>t===start-28)
          hold('ArrowDown',t<18)
          hold('ArrowUp',t>=18 && t%52<9)
          hold('KeyA',index===1 || index===2)
          hold('KeyD',index===0 || index===3)
          hold('KeyZ',signal===1 || signal===2)
          hold('KeyX',signal===0 || signal===3)
          window.advanceFrame()
        }
        for(const code of held) hold(code,false)
        const title=get('feedback-title').textContent
        if(get('review').hidden || (mode==='follow')!==(title==='Palasit kiertotieltä Järvitielle'))
          throw Error(mode+' '+title+' '+get('rule-events').textContent)
        get('review').click()
      },mode)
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
        await page.locator('#rule-events').getByRole('button',{name:event}).evaluate(el=>el.click())
        if(Number(await page.locator('#timeline').inputValue())<=0) throw Error('Missed event seek')
      }
    }
    return ['follow','miss','closed']
  } finally {await context.close()}
}
