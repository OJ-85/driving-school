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
            hold('ArrowUp',(!brake || i>550) && (late || Number(el('speed').textContent)<28))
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
        await page.evaluate(()=>window.advanceDrive())
        if (await page.locator('#junction-paths').isHidden()) throw Error('Expected the overhead surface view')
        if (await page.locator('#timeline').inputValue()!==String(entry) || !(await page.locator('#timestamp').textContent()).includes('2/4'))
          throw Error('Replay lost the first axle')
        async function jump(key,tick,tyres) {
          const button=page.locator('#junction-moments [data-moment="'+key+'"]')
          await button.evaluate(node=>{node.click();window.advanceDrive()})
          if (await page.locator('#timeline').inputValue()!==String(tick) || await button.getAttribute('aria-current')!=='time')
            throw Error('Timeline and observation menu differ at '+key)
          const shown=await page.locator('#crossing-tyres').getAttribute('d')
          if ((shown.match(/M/g)??[]).length!==tyres || !(await page.locator('#timestamp').textContent()).includes(tyres+'/4'))
            throw Error('Incorrect tyre count at '+key)
        }
        await jump('frontOn',entry,2)
        if (!(await page.locator('#shared-reading').textContent()).includes(late?'s jälkeen':'s ennen'))
          throw Error('Incorrect braking time at the slippery patch')
        if (!(await page.locator('#crossing-patch').getAttribute('d'))) throw Error('Missing patch outline')
        const full=Number(await find('Kaikki renkaat liukkaalla'))
        await jump('allOn',full,4)
        if (!late) {
          const rear=Number(await find('Vain takarenkaat liukkaalla'))
          const exit=await find('Kaikki renkaat jälleen märällä asfaltilla')
          if (!(entry<full && full<rear && rear<Number(exit))) throw Error('Unexpected axle order')
          await jump('rearOn',rear,2)
          await jump('allOff',exit,0)
          await jump('frontOn',entry,2)
          await page.screenshot({path:'test-results/seasonal-entry-'+season+'.png',clip:await page.locator('.viewport').boundingBox()})
        } else {
          await page.locator('#timeline').evaluate(node=>{node.value='65';node.dispatchEvent(new Event('input'));window.advanceDrive()})
          await page.screenshot({path:'test-results/seasonal-'+season+'.png',clip:await page.locator('.viewport').boundingBox()})
        }
        seen.push({season,late,brakeTick,entry})
        if (season==='leaves' && late) {
          const click=id=>page.locator('#'+id).evaluate(node=>node.click())
          await click('primary')
          await page.waitForFunction(()=>document.getElementById('history-save-status').hidden)
          for(const [language,label,decimal] of [['en','first tyres on the slippery patch',/\d+\.\d km\/h/],
            ['sv','första däcken på halt underlag',/\d+,\d km\/h/]]) {
            await click('open-settings')
            await page.locator('#settings-language').selectOption(language)
            await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
            await page.reload()
            await page.locator('#startup').waitFor({state:'hidden'})
            await click('open-history')
            await page.locator('#history-replay').waitFor()
            await click('history-replay')
            await page.locator('#replay-tools').waitFor()
            const option=choices.locator('option').filter({hasText:label})
            if (Number(await option.getAttribute('value'))!==entry || !decimal.test(await option.textContent()))
              throw Error('Saved surface marker changed in '+language)
            await jump('frontOn',entry,2)
            if (!decimal.test(await page.locator('#timestamp').textContent())) throw Error('Wrong speed format in '+language)
            await page.reload()
            await page.locator('#startup').waitFor({state:'hidden'})
          }
        }
      }
    }
    return seen
  } finally {await ctx.close()}
}
