async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('cityLanguage') || 'fi')
  const labels = {
    fi:{right:'oikeaa vilkkua',left:'vasenta vilkkua',leaving:'siirtyy ajokaistalle',route:'jatkaa Torikatua',boarding:'on pysäkillä'},
    sv:{right:'blinkar höger',left:'blinkar vänster',leaving:'kör ut i körfältet',route:'fortsätter längs Torikatu',boarding:'står vid hållplatsen'},
    en:{right:'signalling right',left:'signalling left',leaving:'pulling into the lane',route:'continues along Torikatu',boarding:'is at the stop'},
  }
  const context = await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*(1000/60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const guided = async () => {
      await page.locator('#guided-mode:not([aria-busy="true"]):enabled').waitFor()
      await click('guided-mode')
    }
    const field=id=>page.locator('#'+id)
    const reload=async ()=>{
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
      await page.reload()
      await field('startup').waitFor({state:'hidden'})
    }
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    await click('open-settings')
    await field('graphics-quality').selectOption('low')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await guided()
    for (let n=1; n<=10; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(respond, gasAt = 0) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({respond,locale,gasAt}) => {
        const get = id => document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (held.has(code) === on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        if (respond && get('instructor-remark').lang !== locale) throw Error('Wrong opening language')
        const cues = new Set()
        const gl=document.querySelector('canvas').getContext('webgl2')
        const accelerate={fi:'Lisää kaasua rauhallisesti',sv:'Gasa försiktigt',en:'Accelerate gently'}[locale]
        const prompts=[]
        let frames=0
        for (let tick=0;tick<2800 && get('review').hidden;) {
          const cue = get('description').textContent
          cues.add(cue)
          // Follow the displayed pedals with a 32-tick reaction delay. Keep
          // the intentional mistakes on their exact original input frames.
          prompts.push(cue)
          const prompt=prompts.length>4 ? prompts.shift() : ''
          hold('ArrowUp',respond ? prompt.startsWith(accelerate+' (↑') : tick>=gasAt)
          hold('ArrowDown',respond && prompt.includes('(↓'))
          const step=tick<gasAt ? Math.min(8,gasAt-tick) : 8
          window.advanceFrame(step)
          tick+=step
          if(++frames%24===0) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('Bus stop WebGL context lost')
        for (const code of held) hold(code,false)
        if (get('review').hidden) throw Error('Bus drive did not finish')
        return {result:get('feedback-title').textContent,cues:[...cues].join(' ')}
      },{respond,locale:language,gasAt})
    }
    const setLanguage=async lang=>{
      await field('startup').waitFor({state:'hidden'})
      await field('open-settings').click()
      await field('settings-language').selectOption(lang)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    }
    const replayCopy={
      fi:{line:'Linja 11',distance:'Etäisyys bussiin jäi lyhyeksi',contact:'Osuma linja-autoon',yield:'Et antanut pysäkiltä lähtevälle bussille tilaa',waiting:'Bussi odottaa tilaa',signal:'Vasen vilkku',near:'Bussi sivuutettiin liian läheltä',boarding:'Bussi pysäkillä'},
      sv:{line:'Linje 11',distance:'Avståndet till bussen blev för kort',contact:'Kollision med bussen',yield:'Bussen fick inte utrymme att lämna hållplatsen',waiting:'Bussen väntar på utrymme',signal:'Vänster blinkers',near:'Nära kollision med bussen',boarding:'Bussen står vid hållplatsen'},
      en:{line:'Route 11',distance:'Following distance behind the bus was too short',contact:'Collision with the bus',yield:'You did not give the departing bus room',waiting:'Bus waiting for space',signal:'Left indicator',near:'Near miss with the bus',boarding:'Bus at the stop'},
    }
    async function eventAt(label,expected) {
      const button=field('rule-events').getByRole('button',{name:new RegExp(label)})
      await button.evaluate(node=>node.click())
      const tick=Number(await field('timeline').inputValue())
      if(tick!==expected) throw Error(label+' at '+tick+', expected '+expected)
      return {tick,details:await button.locator('..').textContent()}
    }
    async function reference(list,title,label,lang) {
      const row=field(list).locator('li').filter({hasText:title})
      const link=row.locator('a').filter({hasText:label})
      const act=lang==='sv'?'sv/lagstiftning':'fi/lainsaadanto'
      if(await link.getAttribute('href')!=='https://www.finlex.fi/'+act+'/2018/729' ||
        await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Wrong bus reference for '+title)
      return row.textContent()
    }
    async function moment(key,driver=false) {
      const marker=field('junction-guide').locator('button[data-moment^="'+key+'"]').first()
      await marker.evaluate(node=>{node.click();window.advanceFrame()})
      if(await marker.getAttribute('aria-current')!=='time') throw Error('Wrong marker at '+key)
      if(await field('junction-paths').isHidden()!==driver) throw Error('Wrong bus camera at '+key)
      return Number(await field('timeline').inputValue())
    }
    async function checkPass(copy) {
      await eventAt(copy.distance,227)
      const {details}=await eventAt(copy.near,309)
      if(await field('rule-events').locator('li').filter({hasText:copy.near}).locator('a,time').count())
        throw Error('A measured side clearance received a legal citation')
      if(!details.includes('28 cm') || !details.includes('43 km/h')) throw Error('Incorrect pass details '+details)
      if(await moment('closest')!==309) throw Error('Wrong turning bus clearance time')
      const reading=await field('shared-reading').textContent()
      if(!reading.includes('28 cm') || !reading.includes('43 km/h')) throw Error('Incorrect bus measurement '+reading)
      for(const path of ['trace-player-past','trace-traffic-past','bus-gap']) {
        if(!/^M.+ L/.test(await field(path).getAttribute('d'))) throw Error('Missing bus replay line '+path)
      }
    }
    async function jump(label) {
      const option=field('observations').locator('option').filter({hasText:label})
      const tick=await option.getAttribute('value')
      await field('observations').selectOption(tick)
      if (await field('timeline').inputValue()!==tick || !(await field('timestamp').textContent()).includes(label)) throw Error('Wrong replay marker: '+label)
      return tick
    }
    const copy=replayCopy[language]
    for (const arrival of [true,false]) {
      const {result,cues} = await drive(true)
      const copy = labels[language]
      const stages = arrival ? [copy.right, copy.boarding] : [copy.left, copy.leaving, copy.route]
      if (result !== {fi:'Turvallisesti pysäkin ohi',sv:'Säker passage vid hållplatsen',en:'Bus stop passed safely'}[language] || !stages.every(stage => cues.includes(stage))) throw Error(result+' '+cues)
      await click('review')
      if (!arrival) {
        const signal=await moment('signal',true)
        const brake=await moment('brake-')
        if(brake<=signal || !(await field('bus-brake').getAttribute('d'))) throw Error('Missing reaction to the left indicator')
        const delay=((brake-signal)/60).toLocaleString(language,{maximumFractionDigits:2})+' s'
        if(!(await field('shared-reading').textContent()).includes(delay)) throw Error('Wrong braking delay '+delay)
        if(await moment('indicating-')!==signal || await field('bus-brake').getAttribute('d')) throw Error('Stale brake indication')
        if(await moment('stop-')<=brake) throw Error('Stopped before braking')
        const [leaving,route]={fi:['Bussi siirtyy kaistalle','Bussi ajokaistalla'],sv:['Bussen kör ut i körfältet','Bussen är i körfältet'],en:['Bus pulling into the lane','Bus in the lane']}[language]
        if (Number(await jump(leaving))>=Number(await jump(route))) throw Error('Bus should finish merging after it starts pulling out')
      }
      await click('primary')
      if (arrival) await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await reload()
    await guided()
    if (!(await page.locator('#lesson option[value="11"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    await click('solo-mode')
    await setLanguage(language)
    await field('exercise').selectOption('koivula-bus-departure')
    if (await field('other-label').textContent()!==copy.line) throw Error('Wrong bus label')
    const departure=await drive(false)
    if (!departure.cues.includes(labels[language].left)) throw Error('Missing departure signal cue')
    const yieldSection={fi:'26 §, 1 mom.',sv:'26 § 1 mom.',en:'section 26, subsection 1'}[language]
    const tip=await reference('rule-events',copy.yield,yieldSection,language)
    if(!tip.includes('40 km/h') || !tip.includes('60 km/h')) throw Error('Missing speed context for the bus stop')
    await click('review')
    await reference('rule-events',copy.yield,yieldSection,language)
    const {tick:yieldTick}=await eventAt(copy.yield,208)
    const signalTick=await jump(copy.signal), waitTick=await jump(copy.waiting)
    if (signalTick!=='94' || waitTick!=='95') throw Error('Wrong signal or wait time '+signalTick+' / '+waitTick)
    if(await moment('waiting-')!==Number(waitTick) || await moment('signal',true)!==Number(signalTick)) throw Error('Bus waited before signalling')
    if(await field('junction-moments').locator('[data-moment^="brake-"]').count()) throw Error('Braking without pedal input')
    await click('primary')
    await page.locator('#exercise').selectOption('koivula-bus-arrival')
    await drive(false)
    await click('review')
    await eventAt(copy.distance,168)
    const {tick:contactTick}=await eventAt(copy.contact,266)
    await page.evaluate(()=>window.advanceFrame())
    if(await field('bus-gap').getAttribute('d') || await field('junction-moments').locator('[data-moment="closest"]').count())
      throw Error('Contact shown as a near miss')
    if(Number(await field('timeline').getAttribute('max'))!==contactTick) throw Error('Contact should end the drive')
    await click('primary')
    await drive(false,63)
    await click('review')
    await checkPass(copy)
    if(process.env.ROUTE_SCREENSHOTS) {
      await page.setViewportSize({width:1280,height:1040})
      await page.evaluate(()=>window.advanceFrame())
      await page.screenshot({path:'output/bus-stop.png',scale:'css'})
      await page.setViewportSize({width:800,height:620})
    }
    const closePassTick=Number(await field('timeline').inputValue())
    const boardingTick=await jump(copy.boarding)
    await reload()
    const savedLanguage=language==='sv' ? 'en' : 'sv'
    await setLanguage(savedLanguage)
    await click('open-history')
    await field('history-replay').waitFor()
    const distanceSection=savedLanguage==='sv'?'20 § och övningens mål':'section 20 and the following-distance'
    const saved=await reference('saved-events',replayCopy[savedLanguage].distance,distanceSection,savedLanguage)
    if(!saved.includes(savedLanguage==='sv'?'0,8 s':'0.8 s')) throw Error('Saved bus gap threshold missing')
    await click('history-replay')
    await field('replay-tools').waitFor()
    if (await jump(replayCopy[savedLanguage].boarding)!==boardingTick) throw Error('Saved bus arrival time changed')
    await checkPass(replayCopy[savedLanguage])
    return {lesson:11,language,savedLanguage,signalTick,waitTick,yieldTick,contactTick,boardingTick,closePassTick}
  } finally { await context.close() }
}
