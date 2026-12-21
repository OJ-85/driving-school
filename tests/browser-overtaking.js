async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const cues = {
    fi:{left:'Ohjaa vasemmalle', right:'Ohjaa oikealle', meet:'sulkuviivan oikealla', assess:'Arvioi vastaantulijat', pass:'ohitettuun peilistä', returned:'Jatka omalla kaistalla'},
    sv:{left:'Styr åt vänster', right:'Styr åt höger', meet:'höger om spärrlinjen', assess:'Bedöm den mötande', pass:'omkörda bilen i spegeln', returned:'Fortsätt i ditt körfält'},
    en:{left:'Steer left', right:'Steer right', meet:'right of the solid line', assess:'Assess the oncoming', pass:'passed in your mirror', returned:'Continue in your lane'},
  }[language]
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
    const text = id => page.locator('#'+id).textContent()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const saved = () => page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    async function setLanguage(locale) {
      await click('open-settings')
      await page.locator('#settings-language').selectOption(locale)
      await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    }
    const guided = async () => {
      await ready()
      await page.locator('#guided-mode:enabled:not([aria-busy="true"])').waitFor({state:'attached'})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    for (let n=1; n<=13; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(wait, stayBehind=false) {
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({wait,stayBehind,cues,language})=>{
        const get=id=>document.getElementById(id), held=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        if (wait && get('instructor-remark').lang !== language) throw Error('Wrong instructor language')
        const required = stayBehind ? [cues.assess] : wait === 9999 ? [cues.meet] : [cues.assess,cues.pass,cues.returned]
        const seen = new Set()
        const gl=document.querySelector('canvas').getContext('webgl2')
        const actions=[wait+8,wait+20,wait+35,wait+1150,wait+1165]
        for (let t=0,frame=0;t<3400 && get('review').hidden;frame++) {
          const cue=get('description').textContent, speed=Number(get('speed').textContent)
          for (const stage of required) if (cue.includes(stage)) seen.add(stage)
          hold('Digit1',t===wait+8)
          hold('KeyQ',t===wait+20)
          hold('KeyZ',t===wait+35)
          hold('Digit3',t===wait+1150)
          hold('KeyX',t===wait+1165)
          hold('ArrowUp',speed<(t<wait?46:78))
          // Deliberately ignore the instruction to wait in the collision exercise.
          const forceLeft=wait===0 && t>=35 && t<62
          hold('KeyA',forceLeft || cue.startsWith(cues.left))
          hold('KeyD',!forceLeft && cue.startsWith(cues.right))
          // Sample every tick while steering back at road speed.
          const next=[wait,...actions].find(at=>at>t)??Infinity
          const ticks=actions.includes(t)||t>=wait+1150 ? 1 : Math.min(wait===0?6:8,next-t)
          window.advanceFrame(ticks)
          t+=ticks
          if(frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        for(const code of held) hold(code,false)
        if(gl.isContextLost()) throw Error('WebGL context lost on Peltotie')
        if(get('review').hidden || (wait && seen.size !== required.length)) throw Error('Incomplete overtaking guidance: '+[...seen].join(', '))
        return get('feedback-title').textContent
      },{wait,stayBehind,cues,language})
    }
    const titles = {fi:['Turvallinen kohtaaminen','Turvallinen ohitus'],sv:['Säkert möte','Säker omkörning'],en:['Oncoming traffic passed safely','Safe overtake']}[language]
    for (const [wait,title] of [[9999,titles[0]],[280,titles[1]]]) {
      if (wait === 280) {
        await drive(9999,true)
        const advice = {fi:'Turvallinen päätös voi olla jäädä perään',sv:'Det kan vara säkert att stanna bakom',en:'That can be the safe choice'}[language]
        if (!(await page.locator('#feedback-body').textContent()).includes(advice) || await page.locator('#rule-events li').count()) {
          throw Error('A safe decision to stay behind was reported incorrectly')
        }
      }
      const result=await drive(wait)
      if(result!==title) throw Error(result+' '+await page.locator('#feedback').textContent())
      await click('review')
      if(wait===280) {
        const observations=await page.locator('#observations').textContent()
        const checks = {
          fi:['Vasen sivupeili','Vasemman olan yli','Oikea sivupeili'],
          sv:['Vänster sidospegel','Över vänster axel','Höger sidospegel'],
          en:['Left side mirror','Over the left shoulder','Right side mirror'],
        }
        for(const label of checks[language]) if(!observations.includes(label) || !(await text('junction-checks')).includes(label))
          throw Error('Replay lacks '+label)
      } else {
        const meetings=page.locator('#junction-guide button[data-moment^="alongside-"]')
        if(await meetings.count()!==2 || await page.locator('#junction-checks').isVisible()) throw Error('Wrong meeting guide')
      }
      await click('primary')
      if(wait===9999) await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await saved()
    await page.reload()
    await guided()
    if(!(await page.locator('#lesson option[value="14"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    if (language !== 'fi') return {lesson:14,language,metOncoming:true,passed:true,saved:true}
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-overtaking-pass')
    await drive(0)
    if((await page.locator('#rule-events li').count())<3)throw Error('Missing collision sequence '+await text('rule-events')+' '+await text('feedback-title'))
    await click('review')
    for (const section of ['32 § 2 mom. 2 ja 3 kohta','30 ja 32 §','20 ja 30–33 §']) {
      const source=page.locator('#rule-events a').filter({hasText:section})
      await source.locator('..').locator('time[datetime="2026-12-19"]').waitFor()
    }
    const eventTicks=[]
    for (const title of ['Ohitusväli ei riittänyt','Vastaantuleva auto joutui jarruttamaan','Törmäys maantien liikenteeseen']) {
      await page.locator('#rule-events').getByRole('button',{name:new RegExp(title)}).evaluate(node=>node.click())
      const tick=Number(await page.locator('#timeline').inputValue())
      if(tick <= (eventTicks.at(-1) ?? 0)) throw Error('Replay events out of order at '+title)
      eventTicks.push(tick)
    }
    for(const [index,key] of ['gap','meeting','contact'].entries()) {
      const row=page.locator('#junction-guide button[data-moment="'+key+'"]')
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      if(Number(await page.locator('#timeline').inputValue())!==eventTicks[index]) throw Error('Wrong guide event '+key)
      if(key==='gap' && !(await text('shared-reading')).includes('Ohitukseen tarvittava aika')) throw Error('Missing gap estimate')
      if(key==='meeting' && !await page.locator('#pass-brake').getAttribute('d')) throw Error('No oncoming brake marker')
      if(key==='contact' && await page.locator('#trace-player-future').getAttribute('d')) throw Error('Path past impact')
    }
    await page.reload()
    await ready()
    await setLanguage('en')
    await page.locator('#exercise').selectOption('peltotie-sudden-stop')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    const result = await page.evaluate(() => {
      const byId = id => document.getElementById(id)
      const held = new Set()
      function hold(code,on) {
        if (held.has(code)===on) return
        if (on) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
      }
      byId('primary').click()
      let sawLights = false
      const gl=document.querySelector('canvas').getContext('webgl2')
      for (let t=0;t<475 && byId('review').hidden;t++) {
        const brake = byId('description').textContent.includes('brake lights ahead are on')
        if (brake) sawLights = true
        // Tap and release before the lead car brakes. The second press
        // is the response to the lights, even while pedal pressure decays.
        const tap=t===22
        hold('ArrowDown',brake || tap)
        hold('ArrowUp',!brake && !tap && Number(byId('speed').textContent)<(sawLights ? 35 : 49))
        window.advanceFrame(8)
        if(t%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      }
      for(const code of held) hold(code,false)
      return [sawLights,byId('feedback-title').textContent,byId('feedback-tip').textContent]
    })
    if (!result[0] || result[1]!=='You kept a safe distance under braking' || !result[2].includes('gap between bumpers')) throw Error('Sudden stop: '+result)
    if (await text('conditions')!=='Summer · dry road' || await text('other-label')!=='Traffic on Peltotie') throw Error('Wrong Peltotie labels')
    await click('review')
    const jump = async label => {
      const option = page.locator('#observations option').filter({hasText:label}).last()
      const tick = await option.getAttribute('value')
      await page.locator('#observations').selectOption(tick)
      if (await page.locator('#timeline').inputValue()!==tick) throw Error('Missed replay cue: '+label)
      return Number(tick)
    }
    const marker=async key=>{
      const row=page.locator('#junction-guide button[data-moment="'+key+'"]')
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      return Number(await page.locator('#timeline').inputValue())
    }
    async function checkPresses() {
      const keys=await page.locator('#junction-guide button[data-moment^="brake-"]').evaluateAll(rows=>rows.map(row=>row.dataset.moment))
      if(keys.length!==2) throw Error('Expected two distinct brake presses, got '+keys)
      const tap=await marker(keys[0])
      if(!await page.locator('#pass-pedal').getAttribute('d')) throw Error('Missing first press')
      const lead=await marker('lead-brake')
      if(await page.locator('#pass-pedal').getAttribute('d') || (await text('shared-reading')).includes('already braking')) throw Error('Brake did not release')
      const response=await marker(keys[1])
      if(!await page.locator('#pass-pedal').getAttribute('d') || !(tap<lead && lead<response)) throw Error('Wrong second press')
      return {tap,lead,response}
    }
    const presses=await checkPresses()
    const leadTick=await marker('lead-brake')
    if(!await page.locator('#pass-lead-brake').getAttribute('d') || !(await text('shared-reading')).includes('Car ahead')) throw Error('Missing brake lights')
    const closest=await marker('closest')
    if(closest<leadTick || !await page.locator('#pass-gap').getAttribute('d')) throw Error('Missing smallest gap')
    const leadBrakeTick = await jump('Brake lights ahead came on')
    const playerBrakeTick = await jump('You started braking')
    if(await marker('brake-'+playerBrakeTick)!==playerBrakeTick || leadTick!==leadBrakeTick ||
      !(await text('shared-reading')).includes(((playerBrakeTick-leadTick)/60).toFixed(2)+'\u00a0s')) throw Error('Wrong brake delay')
    if (playerBrakeTick!==presses.response || playerBrakeTick <= leadBrakeTick) throw Error('Wrong response order')
    await click('primary')
    await setLanguage('fi')
    if(await text('feedback-title')!=='Turvaväli säilyi jarrutuksessa' || !(await text('feedback-tip')).includes('Puskurien väli')) throw Error('Finnish sudden stop feedback')
    await click('review')
    if(await jump('Edellä ajavan jarruvalot syttyivät')!==leadBrakeTick || await jump('Oma jarrutus alkoi')!==playerBrakeTick) throw Error('Brake times changed with language')
    await click('primary')
    await setLanguage('sv')
    await saved()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#saved-grades').getByText('Du höll dig i ditt körfält när farten ändrades.').waitFor({state:'attached'})
    await click('history-replay')
    await page.locator('#replay-tools').waitFor()
    if(JSON.stringify(await checkPresses())!==JSON.stringify(presses)) throw Error('Saved pedal inputs changed')
    if(await marker('closest')!==closest || !(await text('junction-guide')).includes('Minsta avstånd')) throw Error('Saved braking guide changed')
    if(await jump('Bromsljusen på bilen framför tändes')!==leadBrakeTick || await jump('Du började bromsa')!==playerBrakeTick) throw Error('Saved braking times changed')
    return {lesson:14,metOncoming:true,passed:true,saved:true,replayedChecks:true,eventTicks,leadBrakeTick,playerBrakeTick,firstTap:presses.tap}
  } finally {await context.close()}
}
