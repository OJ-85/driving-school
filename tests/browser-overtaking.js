async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const cues = {
    fi:{left:'Ohjaa vasemmalle', right:'Ohjaa oikealle', meet:'sulkuviivan oikealla', assess:'Arvioi vastaantulijat', pass:'ohitettuun peilistä', returned:'Jatka omalla kaistalla'},
    sv:{left:'Styr åt vänster', right:'Styr åt höger', meet:'höger om spärrlinjen', assess:'Bedöm den mötande', pass:'omkörda bilen i spegeln', returned:'Fortsätt i ditt körfält'},
    en:{left:'Steer left', right:'Steer right', meet:'right of the solid line', assess:'Assess the oncoming', pass:'passed in your mirror', returned:'Continue in your lane'},
  }[language]
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = await context.newPage()
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const guided = async () => {
      await page.waitForFunction(() => !document.getElementById('guided-mode').disabled,null,{polling:25})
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
        for (let t=0;t<3400 && get('review').hidden;t++) {
          const cue=get('description').textContent, speed=Number(get('speed').textContent)
          for (const stage of required) if (cue.includes(stage)) seen.add(stage)
          hold('Digit1',t===wait+8)
          hold('KeyQ',t===wait+20)
          hold('KeyZ',t===wait+35)
          hold('Digit3',t===wait+1150)
          hold('KeyX',t===wait+1165)
          hold('ArrowUp',speed<(t<wait?46:78))
          hold('KeyA',cue.startsWith(cues.left))
          hold('KeyD',cue.startsWith(cues.right))
          window.advanceFrame()
        }
        for(const code of held) hold(code,false)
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
        for(const label of checks[language]) if(!observations.includes(label)) throw Error('Replay lacks '+label)
      }
      await click('primary')
      if(wait===9999) await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if(!(await page.locator('#lesson option[value="14"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    if (language !== 'fi') return {lesson:14,language,metOncoming:true,passed:true,saved:true}
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-overtaking-pass')
    await drive(0)
    await click('review')
    const eventTicks=[]
    for (const title of ['Ohitusväli ei riittänyt','Vastaantuleva auto joutui jarruttamaan','Törmäys maantien liikenteeseen']) {
      await page.getByRole('button',{name:new RegExp(title)}).first().evaluate(node=>node.click())
      const tick=Number(await page.locator('#timeline').inputValue())
      if(tick <= (eventTicks.at(-1) ?? 0)) throw Error('Replay events out of order at '+title)
      eventTicks.push(tick)
    }
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('peltotie-sudden-stop')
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
      for (let t=0;t<3800 && byId('review').hidden;t++) {
        const brake = byId('description').textContent.includes('jarruvalot palavat')
        if (brake) sawLights = true
        hold('ArrowDown',brake)
        hold('ArrowUp',!brake && Number(byId('speed').textContent)<(sawLights ? 35 : 49))
        window.advanceFrame()
      }
      for(const code of held) hold(code,false)
      return [sawLights,byId('feedback-title').textContent,byId('feedback-tip').textContent]
    })
    if (!result[0] || result[1]!=='Turvaväli säilyi jarrutuksessa' || !result[2].includes('Puskurien väli')) throw Error('Sudden stop: '+result)
    await click('review')
    const jump = async label => {
      const option = page.locator('#observations option').filter({hasText:label}).first()
      const tick = await option.getAttribute('value')
      await page.locator('#observations').selectOption(tick)
      if (await page.locator('#timeline').inputValue()!==tick) throw Error('Missed replay cue: '+label)
      return Number(tick)
    }
    const leadBrakeTick = await jump('Edellä ajavan jarruvalot syttyivät')
    const playerBrakeTick = await jump('Oma jarrutus alkoi')
    if (playerBrakeTick <= leadBrakeTick) throw Error('Wrong response order')
    return {lesson:14,metOncoming:true,passed:true,saved:true,replayedChecks:true,eventTicks,leadBrakeTick,playerBrakeTick}
  } finally {await context.close()}
}
