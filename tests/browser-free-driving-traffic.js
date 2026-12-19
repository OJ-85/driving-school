async root => {
  async function encounter(pedestrian,busy=false) {
    const ctx=await root.context().browser().newContext()
    try {
      await ctx.addInitScript(()=>{
        let time=0, pending=[]
        window.requestAnimationFrame=fn=>pending.push(fn)
        window.advanceTraffic=()=>{
          time+=1000/60+0.000001
          const work=pending; pending=[]
          work.forEach(fn=>fn(time))
        }
      })
      const page=await ctx.newPage()
      const field=id=>page.locator('#'+id)
      const click=id=>field(id).evaluate(node=>node.click())
      await page.goto(root.url().split('?')[0]+'?debug=1')
      // Keep the map scale identical when history and live feedback take different amounts of space.
      const sizeMap=()=>field('developer-map').evaluate(canvas=>{canvas.style.flex='0 0 300px'})
      await field('developer-view').waitFor()
      await sizeMap()
      await click('open-settings')
      await field('settings-language').selectOption('en')
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      await click('free-mode')
      const density=field('free-traffic-density')
      if (await density.inputValue()!=='quiet' || !await density.getByRole('option',{name:'Heavy',exact:true}).count()) throw Error('Free driving density choices')
      if (busy) await density.selectOption('busy')
      await field('developer-extent').selectOption('network')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      const turn=await page.evaluate(({pedestrian,busy})=>{
        let captured, signallingFrames=0
        for (let t=1;t<=(pedestrian ? 1400 : 550);t++) {
          const gas=!pedestrian || t>240 && (t<445 || t%100<18)
          window.dispatchEvent(new KeyboardEvent(gas?'keydown':'keyup',{code:'ArrowUp',bubbles:true}))
          window.advanceTraffic()
          if (busy && !captured) {
            const intents=document.getElementById('developer-traffic').textContent
            signallingFrames=/Eteläkadun auto[^\n]*Vilkuttaa vasemmalle/.test(intents) ? signallingFrames+1 : 0
            if (signallingFrames===100) {
              const tick=Number(document.getElementById('developer-frame').textContent.split(' ').at(-1))
              captured={tick,intents,image:document.getElementById('developer-map').toDataURL()}
            }
          }
        }
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
        return captured
      },{pedestrian,busy})
      if (busy && !turn) throw Error('Missing indicated district turn on the live map')
      const picture=()=>field('developer-map').evaluate(canvas=>canvas.toDataURL())
      const finalPicture=await picture()
      const districtLabels=['Eteläkadun auto','Kirjastokadun auto']
      const assertDistricts=async()=>{
        const list=await field('developer-traffic').innerText()
        for (const label of districtLabels) if (list.includes(label)!==busy) throw Error('Unexpected traffic for '+label+' in '+list)
      }
      await assertDistricts()
      const impact=pedestrian ? 'Collision with the pedestrian' : 'Collision with another car'
      const actor=pedestrian ? 'Keskuskadun jalankulkija' : 'Torikatua kiertävä auto'
      await field('developer-traffic').filter({hasText:actor}).waitFor()
      await field('feedback-title').filter({hasText:impact}).waitFor()
      await click('review')
      const eventTick=async title=>{
        const event=field('rule-events').getByRole('button',{name:new RegExp(title)})
        if (await event.count()!==1) throw Error('Expected one '+title+' event')
        if(!pedestrian && title===impact) {
          const row=event.locator('..')
          if(!(await row.locator('a').innerText()).endsWith('section 4') ||
            await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing car impact reference')
        }
        await event.evaluate(node=>node.click())
        await page.evaluate(()=>window.advanceTraffic())
        return Number(await field('timeline').inputValue())
      }
      const yieldTick=pedestrian ? 0 : await eventTick('Crossing traffic had to brake')
      const contact=await eventTick(impact)
      if (yieldTick>=contact || contact!==Number(await field('timeline').getAttribute('max')) || await picture()!==finalPicture) throw Error('Live and replay traffic differ')
      await page.reload()
      await field('startup').waitFor({state:'hidden'})
      await sizeMap()
      await field('developer-extent').selectOption('network')
      await click('open-history')
      await field('history-replay').waitFor()
      await click('history-replay')
      await field('timeline').waitFor()
      if (!pedestrian && await eventTick('Crossing traffic had to brake')!==yieldTick || await eventTick(impact)!==contact || await picture()!==finalPicture) throw Error('Saved replay changed the encounter')
      await assertDistricts()
      if (turn) {
        await field('timeline').evaluate((slider,tick)=>{
          slider.value=String(tick)
          slider.dispatchEvent(new Event('input'))
          window.advanceTraffic()
        },turn.tick)
        if (await picture()!==turn.image || await field('developer-traffic').textContent()!==turn.intents) throw Error('Saved turn differs from the live map')
      }
      return {yieldTick,contact,matchingTrafficMap:true,...(turn && {turnTick:turn.tick})}
    } finally { await ctx.close() }
  }
  return {car:await encounter(false),pedestrian:await encounter(true),busy:await encounter(true,true)}
}
