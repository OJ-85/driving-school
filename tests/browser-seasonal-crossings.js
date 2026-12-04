async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:840},serviceWorkers:'block'})
  try {
    await ctx.addInitScript(() => {
      let time=0, callbacks=[]
      window.requestAnimationFrame = fn => callbacks.push(fn)
      window.advanceDrive = () => {
        time += 1000/60 + .000001
        const work=callbacks
        callbacks=[]
        work.forEach(fn => fn(time))
      }
    })
    const page = await ctx.newPage()
    const seen = []
    for (const [season,name] of [['slush','Kevät'],['leaves','Syksy']]) {
      for (const late of [false,true]) {
        await page.goto(root.url())
        await page.getByLabel('Valitse harjoitus').selectOption('koivula-pedestrian-'+season)
        await page.locator('#conditions').filter({hasText:name}).waitFor()
        await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
        await page.locator('#primary').evaluate(node => {node.click(); window.advanceDrive()})
        await page.evaluate(late => {
          const el = id => document.getElementById(id)
          const held = new Set()
          function hold(code,on) {
            if (held.has(code)===on) return
            if (on) held.add(code)
            else held.delete(code)
            window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
          }
          let brake=false
          for (let i=0;i<1500 && el('review').hidden;i++) {
            const metres = el('description').textContent.match(/(\d+) m\./)
            if (metres && Number(metres[1]) <= (late?12:21)) brake=true
            hold('ArrowUp',!brake || i>550)
            hold('ArrowDown',brake && i<=550)
            window.advanceDrive()
          }
          for (const code of held) hold(code,false)
          if (el('review').hidden) throw Error('Crossing did not finish')
        },late)
        const title=await page.locator('#feedback-title').innerText()
        if (late ? !(await page.locator('#rule-events').textContent()).includes('Osuma jalankulkijaan') :
          title !== 'Turvallinen suojatien ohitus') throw Error('Unexpected outcome on '+season+': '+title)
        if(late) {
          const impact=page.locator('#rule-events li').filter({hasText:'Osuma jalankulkijaan'})
          if(!(await impact.locator('a').textContent()).includes('27 §, 1 mom.') || !await impact.locator('time').getAttribute('datetime'))
            throw Error('Missing reviewed crossing citation')
        }
        await page.locator('#review').evaluate(node=>node.click())
        const choices=page.locator('#observations')
        const find=label=>choices.locator('option').filter({hasText:label}).getAttribute('value')
        const brakeTick=Number(await find('Ensimmäinen jarrutus'))
        const entry=Number(await find('ensimmäiset renkaat liukkaalla'))
        if (!entry || !brakeTick || (brakeTick>entry)!==late) throw Error('Wrong braking order on '+season)
        await choices.selectOption(String(entry))
        if (await page.locator('#timeline').inputValue()!==String(entry) || !(await page.locator('#timestamp').textContent()).includes('2/4'))
          throw Error('Replay lost the first axle')
        if (!late) {
          const exit=await find('Kaikki renkaat jälleen märällä asfaltilla')
          await choices.selectOption(exit)
          if (!(await page.locator('#timestamp').textContent()).includes('0/4')) throw Error('Wet grip did not return')
        } else {
          await page.locator('#timeline').evaluate(node=>{node.value='65';node.dispatchEvent(new Event('input'));window.advanceDrive()})
          await page.screenshot({path:'test-results/seasonal-'+season+'.png',clip:await page.locator('.viewport').boundingBox()})
        }
        seen.push({season,late,brakeTick,entry})
      }
    }
    return seen
  } finally {await ctx.close()}
}
