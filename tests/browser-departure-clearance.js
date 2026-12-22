// Pull out using the steering cues and replay the closest approach to the passing car.
async root => {
  const language=await root.evaluate(()=>new URL(location.href).searchParams.get('departureLanguage') || 'fi')
  const labels={
    fi:{left:'Ohjaa vasemmalle',right:'Ohjaa oikealle',title:'Liikkeellelähtö tien reunasta',near:'Liian pieni väli takaa tulevaan autoon',clear:'Turvallinen liikkeellelähtö',alongside:'Toinen auto kohdalla',ahead:'Toinen auto kokonaan edellä',braking:'Toinen auto jarruttaa',moved:'Lähdit liikkeelle'},
    sv:{left:'Styr åt vänster',right:'Styr åt höger',title:'Start från vägkanten',near:'För kort avstånd till bilen bakifrån',clear:'Säker start från vägkanten',alongside:'Den andra bilen är i höjd med dig',ahead:'Hela den andra bilen är framför dig',braking:'Den andra bilen bromsar',moved:'Du började köra'},
    en:{left:'Steer left',right:'Steer right',title:'Moving off from the kerb',near:'Too little clearance from the car approaching from behind',clear:'Safe departure from the kerb',alongside:'Other car alongside',ahead:'Other car fully ahead',braking:'Other car braking',moved:'You started moving'},
  }
  const prompts={
    fi:['Tarkista takaa tuleva liikenne','Tarkista vasen katve','Sammuta hätävilkut','Näytä vasenta vilkkua','Arvioi lähestyvän auton nopeus','Odota taskussa','Tarkista vielä, että kaistalla on tilaa'],
    sv:['Kontrollera trafiken bakifrån','Se över vänster axel','Släck varningsblinkersen','Blinka vänster','Bedöm bilens hastighet','Vänta i fickan','Kontrollera en gång till'],
    en:['Check traffic behind you','Look over your left shoulder','Switch off the hazard lights','Signal left before moving off','Judge the approaching car','Wait in the bay','Check once more that there is room'],
  }
  const context=await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(()=>{
      let time=0, callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceDeparture=()=>{
        time+=1000/60+0.000001
        const work=callbacks
        callbacks=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await context.newPage()
    await page.goto(root.url())
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    async function visibleExplanation(){
      const visible=await field('junction-phase').evaluate(node=>{
        const road=document.getElementById('viewport').getBoundingClientRect()
        const rect=node.getBoundingClientRect(),x=(rect.left+rect.right)/2
        return document.activeElement===node && road.top>=-1 && road.bottom<=innerHeight+1 &&
          [rect.top+1,rect.bottom-1].every(y=>document.elementFromPoint(x,y)===node)
      })
      if(!visible) throw Error('The departure explanation must be focused and readable with the road visible')
    }
    async function moment(key) {
      const marker=field('junction-guide').locator('button[data-moment="'+key+'"]')
      await marker.evaluate(node=>{node.click();window.advanceDeparture()})
      if(await marker.getAttribute('aria-current')!=='time') throw Error('Wrong marker selected for '+key)
      return Number(await field('timeline').inputValue())
    }
    async function checkGaze() {
      const problem=await page.evaluate(()=>{
        const gaze=document.getElementById('gaze')
        const box=gaze.getBoundingClientRect()
        if(gaze.hidden || gaze.scrollWidth>gaze.clientWidth+1) return 'Missing or clipped gaze'
        for(const node of document.querySelectorAll('.location,.mirror,.mirror span,.instrument')) {
          const other=node.getBoundingClientRect()
          if(Math.min(box.right,other.right)>Math.max(box.left,other.left) &&
             Math.min(box.bottom,other.bottom)>Math.max(box.top,other.top))
            return gaze.textContent+' overlaps '+(node.id || node.textContent)
        }
      })
      if(problem) throw Error(problem+' at '+page.viewportSize().width+'px')
    }
    async function compare(lang) {
      const read=id=>field(id).textContent()
      const snapshot=()=>Promise.all([field('timeline').inputValue(),read('title'),read('rule-events'),
        read('junction-phase'),read('shared-reading'),read('camera'),field('replay-speed').inputValue()])
      const before=await snapshot()
      await field('compare-junction').press('Enter')
      await page.evaluate(()=>window.advanceDeparture())
      const car={fi:'Keltainen auto',sv:'Den gula bilen',en:'Yellow car'}[lang]
      if(!(await read('comparison-note')).toLowerCase().includes(car.toLowerCase()) || !await field('feedback').isHidden())
        throw Error('Missing departure comparison in '+lang)
      const mirror=await moment('mirror')
      await checkGaze()
      const shoulder=await moment('shoulder')
      await checkGaze()
      const signal=await moment('signal')
      const alongside=await moment('alongside-157')
      const clear=await moment('ahead-228')
      const last=await moment('lastMirror')
      await checkGaze()
      const reading=await read('shared-reading')
      if(!await field('junction-paths').isHidden() || !reading.startsWith(car) ||
        !reading.includes(labels[lang].ahead) || !reading.includes(lang==='en'?'1.65 s':'1,65 s'))
        throw Error('Wrong final mirror check '+reading)
      await visibleExplanation()
      if(process.env.BAY_SCREENSHOTS) await page.screenshot({path:'output/bay-mirror-'+page.viewportSize().width+'.png',scale:'css'})
      const blind=await moment('lastShoulder')
      const move=await moment('moved')
      if(!(await read('shared-reading')).startsWith(car+' · '+(lang==='en'?'0.2':'0,2')+' km/h'))
        throw Error('The rolling car should show a non-zero speed')
      const overlap=await moment('overlap')
      const order=[mirror,shoulder,signal,alongside,clear,last,blind,move,overlap]
      if(!order.every((tick,i)=>!i || tick>order[i-1]) || await field('junction-paths').isHidden())
        throw Error('Unexpected departure sequence '+order)
      await visibleExplanation()
      if(process.env.BAY_SCREENSHOTS) await page.screenshot({path:'output/bay-merge-'+page.viewportSize().width+'.png',scale:'css'})
      await field('timeline').evaluate(node=>{
        node.value=node.max
        node.dispatchEvent(new Event('input',{bubbles:true}))
        window.advanceDeparture()
      })
      if(!/tuloksesi säilyi|resultat ändrades inte|result is unchanged/.test(await read('junction-phase')))
        throw Error('Missing example result in '+lang)
      await click('compare-junction')
      await page.evaluate(()=>window.advanceDeparture())
      if(JSON.stringify(before)!==JSON.stringify(await snapshot()) || await read('comparison-note') ||
        !await field('compare-junction').evaluate(node=>node===document.activeElement))
        throw Error('Did not restore original departure in '+lang)
    }
    async function setLanguage(lang){
      await field('startup').waitFor({state:'hidden'})
      await field('open-settings').click()
      await field('settings-language').selectOption(lang)
      await field('graphics-quality').selectOption('low')
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    }
    async function drive(wait,lang){
      await field('startup').waitFor({state:'hidden'})
      await field('solo-mode').click()
      await field('exercise').selectOption('koivula-departure')
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await field('title').filter({hasText:labels[lang].title}).waitFor()
      await click('primary')
      await page.evaluate(({wait,copy,prompts})=>{
        const field=id=>document.getElementById(id)
        const held=new Set()
        function key(code,down){
          if(held.has(code)===down) return
          if(down) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        }
        window.advanceDeparture()
        const gl=document.querySelector('canvas').getContext('webgl2')
        const seen=new Set()
        let depart=false,warned=false
        for(let tick=0;tick<1500 && field('review').hidden;tick++){
          const cue=field('description').textContent
          for(const prompt of prompts) if(cue.includes(prompt)) seen.add(prompt)
          depart ||= wait==='safe' ? cue.includes(prompts[6]) : tick>=wait
          key('Digit1',tick===5)
          // In the braking case, look left only after pulling out.
          key('KeyQ',tick===(wait===46?70:10))
          key('KeyB',tick===14 || tick===19)
          key('KeyZ',tick===23)
          key('ArrowUp',depart)
          // Deliberately ignore the stop cue and reproduce the original
          // steering inputs for the close pass and forced braking replays.
          const elapsed=tick-wait
          if(elapsed===10) warned=cue.startsWith(copy.stop)
          key('KeyA',wait==='safe' ? cue.startsWith(copy.left) : elapsed>=10 && elapsed<81)
          key('KeyD',wait==='safe' ? cue.startsWith(copy.right) : (elapsed>=111 && elapsed<126) || elapsed>=187)
          window.advanceDeparture()
          // Keep the software renderer from queuing an entire drive before reload.
          if(tick%24===23) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('Curb departure WebGL context lost')
        for(const code of held) key(code,false)
        if(field('review').hidden) throw Error('Curb departure did not finish')
        if(wait!=='safe' && !warned) throw Error('Missing stop cue for an early departure')
        if (wait==='safe' && seen.size!==prompts.length) throw Error('Missing preparation instruction: '+prompts.filter(p=>!seen.has(p)).join(', '))
      },{wait,copy:{...labels[lang],stop:{fi:'Pysähdy taskuun',sv:'Stanna i fickan',en:'Stop in the bay'}[lang]},prompts:prompts[lang]})
    }
    await setLanguage(language)
    await drive(135,language)
    const title=labels[language].near
    await field('feedback').filter({hasText:title}).waitFor()
    await click('review')
    async function jump(label){
      const option=field('observations').locator('option').filter({hasText:label}).first()
      const tick=await option.getAttribute('value')
      await field('observations').selectOption(tick)
      if (await field('timeline').inputValue()!==tick) throw Error('Wrong marker time: '+label)
      return Number(tick)
    }
    async function seekPass(lang){
      const mirror=await moment('mirror')
      const shoulder=await moment('shoulder')
      const signal=await moment('signal')
      if(!(mirror<shoulder && shoulder<signal && signal<145)) throw Error('Incorrect preparation order')
      if(!await field('junction-paths').isHidden()) throw Error('Checks must open in the cockpit')
      if(await moment('closest-245')!==245) throw Error('Wrong closest approach time')
      if(await field('junction-paths').isHidden()) throw Error('Closest approach needs an overhead view')
      for(const path of ['trace-player-future','trace-traffic-past']) {
        if(!/^M.+ L/.test(await field(path).getAttribute('d'))) throw Error('Missing departure path '+path)
      }
      const reading=await field('shared-reading').textContent()
      if(!['32 cm','12 km/h','27 km/h'].every(value=>reading.includes(value))) throw Error('Wrong reading at closest pass '+reading)
      const line=await field('departure-gap').getAttribute('d')
      if(!line || !/^M.+ L/.test(line)) throw Error('Missing clearance line')
      const [x,z,u,v]=line.slice(1).replace('L','').split(' ').map(Number)
      if(Math.round(Math.hypot(u-x,v-z)*100)!==32) throw Error('Line and measurement disagree')
      if(await moment('moved')!==145 || (await field('shared-reading').textContent()).includes('32 cm')) throw Error('Stale close-pass reading')
      if(!/ m$/.test(await field('shared-reading').textContent()) || await field('departure-gap').getAttribute('d')===line)
        throw Error('Missing updated gap at movement')
      await field('rule-events').getByRole('button',{name:new RegExp(labels[lang].near)}).evaluate(node=>node.click())
      if(await field('timeline').inputValue()!=='245') throw Error('Wrong curb departure replay frame')
      await visibleExplanation()
      const feedback=await field('rule-events').textContent()
      if(!['32 cm','12 km/h','27 km/h'].every(value=>feedback.includes(value))) throw Error('Missing clearance or vehicle speed')
    }
    await seekPass(language)
    await compare(language)
    if(process.env.ROUTE_SCREENSHOTS) {
      await page.setViewportSize({width:1280,height:1040})
      await page.evaluate(()=>window.advanceDeparture())
      await page.screenshot({path:'output/departure-guide.png',scale:'css'})
      await page.setViewportSize({width:800,height:620})
    }
    const moved=await jump(labels[language].moved)
    const alongside=await jump(labels[language].alongside)
    const cleared=await jump(labels[language].ahead)
    if (moved!==145 || alongside!==158 || cleared!==253 || !(await field('timestamp').textContent()).includes(labels[language].ahead)) throw Error('Passing car position was incorrect')
    await field('history-save-status').waitFor({state:'hidden'})
    await page.reload()
    const savedLanguage={fi:'sv',sv:'en',en:'fi'}[language]
    await setLanguage(savedLanguage)
    await page.setViewportSize({width:320,height:520})
    await click('open-history')
    await field('saved-events').locator('button').first().press('Enter')
    await field('replay-tools').waitFor()
    await page.evaluate(()=>window.advanceDeparture())
    await visibleExplanation()
    if(await field('timeline').inputValue()!=='245') throw Error('Saved close pass opened at the wrong tick')
    await seekPass(savedLanguage)
    await compare(savedLanguage)
    if (await jump(labels[savedLanguage].moved)!==moved || await jump(labels[savedLanguage].ahead)!==cleared) throw Error('Saved departure markers changed')
    await page.setViewportSize({width:1024,height:600})
    await page.reload()
    await drive(46,savedLanguage)
    await click('review')
    if(await field('junction-checks').locator('span[data-moment="missing-shoulder"]').count()!==1 ||
      await field('junction-checks').locator('button[data-moment="shoulder"]').count()!==0) throw Error('Late shoulder check counted before moving')
    const late=await moment('late-shoulder')
    const delay={fi:'0,25 s liikkeellelähdön jälkeen',sv:'0,25 s efter att bilen började rulla',en:'0.25 s after you started moving'}[savedLanguage]
    if(late!==71 || !await field('junction-paths').isHidden() || !(await field('junction-phase').textContent()).includes(delay))
      throw Error('Wrong late check at '+late+' '+await field('junction-phase').textContent())
    await visibleExplanation()
    for(const viewport of [{width:1024,height:600},{width:320,height:520}]) {
      await page.setViewportSize(viewport)
      await moment('late-shoulder')
      await visibleExplanation()
      const readable=await page.evaluate(()=>{
        const missing=document.querySelector('[data-moment="missing-shoulder"]')
        const gaze=document.getElementById('gaze')
        const gauges=document.querySelector('.instrument')
        return missing.scrollWidth<=missing.clientWidth && !gaze.hidden && !gauges.hidden &&
          gaze.getBoundingClientRect().bottom<=gauges.getBoundingClientRect().top
      })
      if(!readable) throw Error('Missing preparation or gaze overlaps at '+viewport.width)
    }
    await page.setViewportSize({width:1024,height:600})
    await field('jump').press('Enter')
    await page.evaluate(()=>window.advanceDeparture())
    if(await field('timeline').inputValue()!=='170' || await field('junction-paths').isHidden()) throw Error('Jump missed the traffic conflict')
    await visibleExplanation()
    const brake=await jump(labels[savedLanguage].braking)
    if(await moment('braking-'+brake)!==brake) throw Error('Traffic braking markers disagree')
    if (brake!==170 || !(await field('timestamp').textContent()).includes(labels[savedLanguage].braking)) throw Error('Missing approaching car braking')
    await page.reload()
    await setLanguage(language)
    await drive('safe',language)
    await field('feedback-title').filter({hasText:labels[language].clear}).waitFor()
    return {language,savedLanguage,closestTick:245,clearanceCm:32,learnerKmh:12,passingCarKmh:27,moved,alongside,cleared,brake,safeDeparture:true}
  } finally { await context.close() }
}
