async root=>{
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceFrame=()=>{
        time+=1000/60+.000001
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const result=[]
    for(const early of [false,true]) {
      await page.goto(root.url())
      await page.getByLabel('Valitse harjoitus').selectOption('asemanaukio-two-lane')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await page.locator('#primary').evaluate(node=>{node.click(); window.advanceFrame()})
      const feedback=await page.evaluate(early=>{
        const el=id=>document.getElementById(id)
        const held=new Set()
        function hold(code,on){
          if(on===held.has(code)) return
          if(on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        let exitSignalled=false
        const change=early ? 0 : 400
        for(let t=0;t<5000 && el('review').hidden;t++){
          const cue=el('description').textContent
          hold('Digit3',t===change+8)
          hold('KeyE',t===change+20)
          const exit=!exitSignalled && cue.includes('Seuraava haara on Puistotie')
          hold('KeyX',t===change+26 || exit)
          if(exit) exitSignalled=true
          hold('ArrowUp',Number(el('speed').textContent)<15)
          hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
          hold('KeyD',cue.startsWith('Ohjaa oikealle'))
          window.advanceFrame()
        }
        for(const code of held)hold(code,false)
        if(el('review').hidden) throw Error('Roundabout drive did not end')
        return [el('feedback-title').textContent,el('feedback-body').textContent,el('rule-events').textContent]
      },early)
      if(!early && (feedback[0]!=='Turvallinen ajo kiertoliittymässä' || !feedback[1].includes('sisäkaistalta ulkokaistalle')))throw Error(feedback.join(' '))
      if(early && !/Ulkokaistalla ajava joutui jarruttamaan|Autot osuivat toisiinsa/.test(feedback[2]))throw Error(feedback.join(' '))
      await page.locator('#review').evaluate(n=>n.click())
      const select=page.locator('#observations'),change=select.locator('option').filter({hasText:'Kaistanvaihto alkoi'})
      const tick=await change.getAttribute('value')
      await select.selectOption(tick)
      if(Number(tick)<=0 || await page.locator('#timeline').inputValue()!==tick)throw Error('Missing lane-change replay frame')
      if(!early && !(await select.innerText()).includes('Auto ulkokaistalla'))throw Error('Missing completed move')
      result.push({early,feedback,tick})
    }
    return result
  }finally{await ctx.close()}
}
