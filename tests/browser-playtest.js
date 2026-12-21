// Rehearse the Finnish facilitator protocol, using a fresh profile for each outcome.
async (root,base=root.url(),otherActivities=[]) => {
  const url = new URL(base)
  url.searchParams.set('seed','fixed')
  const results = []
  for (const [wait,check,expected,example,fullThrottle=false] of [
    [0,false,'Väistä oikealta tulevaa',false],
    [21,true,'Risteävä auto sivuutettiin läheltä',true],
    [400,false,'Sivukatujen tarkistus jäi kesken',true],
    [400,true,'',true],
    [400,true,'Nopeusrajoitus ylittyi',true,true],
  ]) {
    const context = await root.context().browser().newContext()
    try {
      // Keep the normal landing page and advance the driving clock in fixed steps.
      await context.addInitScript(() => {
        Object.defineProperty(navigator,'webdriver',{get:() => false})
        let pending=[], time=0
        window.requestAnimationFrame=fn=>pending.push(fn)
        window.advance=(ticks=1)=>{
          time+=ticks*(1000/60+0.000001)
          const work=pending
          pending=[]
          work.forEach(fn=>fn(time))
        }
      })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror',error=>errors.push(error.message))
      const button = name => page.getByRole('button',{name,exact:true})
      await page.goto(url.href)
      await button('Aloita tehtävä').waitFor()
      await button('Skenaariot').click()
      await page.getByLabel('Valitse harjoitus').selectOption({label:'Tasa-arvoinen risteys'})
      const density=page.locator('#traffic-density')
      await density.waitFor()
      if (await density.inputValue()!=='' || await density.locator('option:checked').innerText()!=='Harjoituksen oletus')
        throw Error('Unexpected traffic setting at the start of the playtest')
      await button('Aloita harjoitus').click()
      const warned=await page.evaluate(({wait,check,fullThrottle})=>{
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        window.advance()
        key('ArrowDown',true)
        if(check) {
          key('ArrowLeft',true)
          window.advance(6)
          key('ArrowLeft',false)
          key('ArrowRight',true)
          window.advance(6)
          key('ArrowRight',false)
        }
        for(let i=check?12:0;i<wait;i+=8) window.advance(Math.min(8,wait-i))
        key('ArrowDown',false)
        const speed=document.getElementById('speed')
        const limit=Number(document.getElementById('speed-limit').textContent)
        let warning=false,gas=false
        for(let i=0;i<150 && document.getElementById('review').hidden;i++) {
          const press=wait<400 || fullThrottle || Number(speed.textContent)<limit-3
          if(press!==gas) key('ArrowUp',gas=press)
          window.advance(8)
          if(speed.classList.contains('over-limit')) warning=true
        }
        key('ArrowUp',false)
        return warning
      },{wait,check,fullThrottle})
      if(warned!==(wait<400 || fullThrottle)) throw Error('Wrong speed warning for '+wait)
      await button('Katso uusinta').waitFor()
      const ownEvents = page.locator('#rule-events')
      const original = await ownEvents.innerText()
      if (expected ? !original.includes(expected) : original.trim())
        throw Error('Unexpected learner events after '+wait+' ticks: '+original)
      const sample=button('Katso esimerkkivirhe')
      if (await sample.isVisible()!==example) throw Error('Wrong example availability for '+original)
      if (fullThrottle) {
        if(await page.locator('#feedback-title').innerText()!==expected) throw Error('Missing speed feedback')
        await button('Katso uusinta').click()
        await button('Näytä virhehetki').click()
        const position=await page.locator('#timeline').inputValue()
        const reading=await page.locator('#junction-phase').innerText()
        if(position!=='654' || !reading.includes('Rajoitus oli 30 km/h')) throw Error(position+' '+reading)
        await button('Palaa palautteeseen').click()
      } else if (wait===400) await page.getByRole('heading',{name:'Tilaa oikealta tulevalle'}).waitFor()
      await (example ? sample : button('Katso uusinta')).click()
      if (example) await page.getByRole('heading',{name:'Esimerkkiajo'}).waitFor()
      await button('Näytä virhehetki').click()
      const tick = Number(await page.locator('#timeline').inputValue())
      const reason=await page.locator('#junction-phase').innerText()
      if (tick!==217 || !reason.includes('oikealta') || !reason.includes('joutui jarruttamaan'))
        throw Error('Missing explanation for the first conflict at tick '+tick+' '+reason)
      await button('Vertaa toiseen ajoon').click()
      await button(example ? 'Takaisin esimerkkivirheeseen' : 'Takaisin omaan uusintaan').click()
      if (Number(await page.locator('#timeline').inputValue())!==tick || await page.locator('#junction-phase').innerText()!==reason)
        throw Error('Comparison lost the selected incident')
      await button('Palaa palautteeseen').click()
      if (await ownEvents.innerText()!==original) throw Error('Replay replaced the learner’s assessment')
      await button('Edistyminen').click()
      await page.locator('#history-replay').waitFor()
      if (await page.locator('#history-drive option').count()!==1) throw Error('Incorrect learner attempt count')
      const history=await page.locator('#saved-events').textContent()
      if ((expected && !history.includes(expected)) || (example && history.includes('Väistä oikealta tulevaa')))
        throw Error('Saved events differ from the learner’s drive: '+history)
      // Reuse the same browser profile. None of the other nine tasks should
      // contain learner A's junction attempt, even after reloading the game.
      if (!example && otherActivities.length) {
        const drive=await page.locator('#history-drive').inputValue()
        for(const address of otherActivities) {
          await page.goto(address)
          await button('Aloita tehtävä').waitFor()
          await button('Edistyminen').click()
          await page.locator('#history-status').filter({hasText:'Ajohistoria on tyhjä'}).waitFor()
        }
        await page.goto(url.href)
        // A returning learner may resume in the scenario picker.
        await page.locator('#startup').waitFor({state:'hidden'})
        await button('Edistyminen').click()
        await page.locator('#history-replay').waitFor()
        if(!drive || await page.locator('#history-drive').inputValue()!==drive ||
          await page.locator('#saved-events').textContent()!==history) throw Error('Returning to learner A lost the original drive')
      }
      if(errors.length) throw Error(errors.join(', '))
      results.push({wait,check,replay:example?'example':'own',tick,learnerAttempts:1})
    } finally { await context.close() }
  }
  return results
}
