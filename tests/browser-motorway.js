async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const guidance = {
    fi:{left:'Ohjaa vasemmalle', right:'Ohjaa oikealle', merge:'Sovita nopeus liittymisväliin', main:'seuraa Koivulan opasteita', board:'Koivula oikealle', ramp:'Hidasta Koivulan rampille'},
    sv:{left:'Styr åt vänster', right:'Styr åt höger', merge:'Anpassa farten till luckan', main:'följ skyltarna mot Koivula', board:'Koivula till höger', ramp:'Sakta in på avfartsrampen'},
    en:{left:'Steer left', right:'Steer right', merge:'Adjust your speed to the gap', main:'follow the signs to Koivula', board:'Koivula to the right', ramp:'Slow down for the Koivula exit ramp'},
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
    const text = id => page.locator('#'+id).textContent()
    const ready = () => page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
    const saved = () => page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    async function setLanguage(locale) {
      await click('open-settings')
      await page.locator('#settings-language').selectOption(locale)
      await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    }
    const path=id=>page.locator('#'+id).getAttribute('d')
    async function jump(key) {
      const row=page.locator('#junction-guide button[data-moment^="'+key+'"]')
      if(await row.count()!==1) throw Error('Expected one marker for '+key)
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      if(await row.getAttribute('aria-current')!=='time') throw Error('Wrong marker '+key)
      return Number(await page.locator('#timeline').inputValue())
    }
    async function shot(key) {
      if(!process.env.MOTORWAY_SCREENSHOTS) return
      await page.locator('#junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/motorway-'+key+'.png'})
    }
    const guided = async () => {
      await ready()
      await page.locator('#guided-mode:enabled:not([aria-busy="true"])').waitFor({state:'attached'})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await ready()
    await click('open-settings')
    await page.locator('#graphics-quality').selectOption('low')
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    await guided()
    for (let n=1; n<=15; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(takeExit,cruiseKmh=83,locale=language) {
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({takeExit,cruiseKmh,cues,language})=>{
        const get=id=>document.getElementById(id), held=new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        let signAt=null, peak=0, mainRoad=false, exitRamp=false
        if (!get('description').textContent.includes(cues.merge) || get('description').lang && get('description').lang !== language) throw Error('Wrong motorway entry guidance')
        const limits=new Set()
        let previewedReduction=false
        const gl=document.querySelector('canvas').getContext('webgl2')
        for(let t=0,frame=0;t<4000 && get('review').hidden;frame++) {
          const cue=get('description').textContent, speed=Number(get('speed').textContent)
          peak=Math.max(peak,speed)
          limits.add(Number(get('speed-limit').textContent))
          if(signAt===null && cue.includes(cues.board)) signAt=t
          mainRoad ||= cue.includes(cues.main)
          hold('Digit1',t===342)
          hold('KeyQ',t===365)
          hold('KeyZ',t===380)
          hold('Digit3',takeExit && signAt!==null && t===signAt+160)
          hold('KeyE',takeExit && signAt!==null && t===signAt+185)
          hold('KeyX',takeExit && signAt!==null && t===signAt+205)
          const ramp=cue.includes(cues.ramp) || cue.includes('60 km/h')
          exitRamp ||= cue.includes(cues.ramp) && cue.includes('60 km/h')
          const limit=Number(get('speed-limit').textContent)
          const lowerAhead=cue.includes({fi:'Vaihtuva merkki näyttää 80',sv:'Det variabla märket visar 80',en:'The variable sign shows 80'}[language])
          if(lowerAhead && limit===100) previewedReduction=true
          const reduced=lowerAhead || limit===80
          hold('ArrowUp',t>300 && speed<(ramp?56:reduced?76:cruiseKmh))
          hold('ArrowDown',ramp ? speed>57 : reduced && speed>77)
          hold('KeyA',cue.startsWith(cues.left))
          hold('KeyD',cue.startsWith(cues.right))
          // Keep single-tick checks and signals, and sample steering more often across the exit taper.
          const actions=[342,365,380]
          if(takeExit && signAt!==null) actions.push(signAt+160,signAt+185,signAt+205)
          const leaving=takeExit && signAt!==null && t>=signAt+205 && !ramp
          const ticks=actions.includes(t)?1:Math.min(leaving?3:8,(actions.find(at=>at>t)??Infinity)-t)
          window.advanceFrame(ticks)
          t+=ticks
          if(frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        for(const code of held) hold(code,false)
        if(gl.isContextLost()) throw Error('Lost WebGL context on the motorway')
        if(get('review').hidden || !mainRoad || signAt === null || (takeExit && !exitRamp)) throw Error('Missing motorway guidance: '+[mainRoad,signAt,exitRamp])
        return {title:get('feedback-title').textContent,peak,limits:[...limits],previewedReduction}
      },{takeExit,cruiseKmh,cues:guidance[locale],language:locale})
    }
    const missedExit = {fi:'Koivulan liittymä jäi väliin',sv:'Du missade avfarten till Koivula',en:'You missed the Koivula exit'}
    async function exitReference(list,locale) {
      const section={fi:'59 ja 60 § sekä harjoituksen reitti',sv:'59 och 60 § samt övningens rutt',
        en:'sections 59 and 60 and the route in this exercise'}[locale]
      const caution={fi:'Älä peruuta.',sv:'Backa inte.',en:'Do not reverse.'}[locale]
      const link=page.locator('#'+list+' a').filter({hasText:section})
      const article=locale==='sv' ? 'sv/lagstiftning' : 'fi/lainsaadanto'
      if(await link.getAttribute('href')!=='https://www.finlex.fi/'+article+'/2018/729' ||
        !(await link.locator('..').textContent()).includes(caution) ||
        await link.locator('..').locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Wrong exit reference in '+locale)
    }
    const missed = await drive(false)
    if (missed.title !== missedExit[language]) throw Error('Wrong missed exit result in '+language)
    let recordedTick, grades
    for (const locale of ['fi','sv','en']) {
      await page.locator('#lesson-language').selectOption(locale)
      const title = missedExit[locale]
      await exitReference('rule-events',locale)
      const entry = page.locator('#rule-events li').filter({hasText:title})
      if (await page.locator('#feedback-title').textContent() !== title ||
          await page.locator('#source').getAttribute('hreflang') !== (locale === 'sv' ? 'sv' : 'fi')) throw Error('Wrong exit feedback in '+locale)
      const currentGrades = await page.locator('#area-grades strong').allTextContents()
      if (grades && grades.join() !== currentGrades.join()) throw Error('Grades changed with language')
      grades = currentGrades
      await click('review')
      await exitReference('rule-events',locale)
      await entry.getByRole('button',{name:new RegExp(title)}).evaluate(node=>node.click())
      const tick = Number(await page.locator('#timeline').inputValue())
      if (!tick || (recordedTick !== undefined && tick !== recordedTick)) throw Error('Missed exit replay moved in '+locale)
      if(await jump('missedExit')!==tick || await page.locator('#junction-guide [data-moment^="leaving-"]').count()) throw Error('False exit on missed ramp')
      recordedTick = tick
      await click('primary')
    }
    await page.locator('#lesson-language').selectOption(language)
    const clean=await drive(true)
    if(clean.title!=={fi:'Turvallisesti Koivulan rampille',sv:'Säkert till avfartsrampen mot Koivula',en:'Safe exit onto the Koivula ramp'}[language]) throw Error(clean.title)
    await click('review')
    const observations=await page.locator('#observations').textContent()
    const checks = {
      fi:['Vasen sivupeili','Oikea sivupeili','Liittyminen päättyi','Auto hidastuskaistalla'],
      sv:['Vänster sidospegel','Höger sidospegel','Infarten slutförd','Bilen i retardationsfältet'],
      en:['Left side mirror','Right side mirror','Merge completed','Car in the deceleration lane'],
    }
    for(const label of checks[language]) {
      if(!observations.includes(label)) throw Error('Missing replay observation '+label)
    }
    const mirror=await jump('mirror-left-'),shoulder=await jump('shoulder-left-')
    if(!await path('motorway-look') || !await page.locator('#junction-paths').isVisible()) throw Error('Missing glance')
    const joining=await jump('merging-')
    if(!await path('motorway-traffic') || !await path('motorway-gaps') || !await path('trace-player-future')) throw Error('Missing merge paths')
    if(await path('motorway-look')) throw Error('Stale glance')
    await shot('merge')
    const joined=await jump('merged'),board=await jump('board')
    const right=await jump('mirror-right-'),blind=await jump('shoulder-right-')
    const leaving=await jump('leaving-'),exited=await jump('exit')
    if(!(mirror<shoulder && shoulder<joining && joining<joined && joined<board && board<right && right<blind && blind<leaving && leaving<exited))
      throw Error('Wrong motorway replay order')
    if(await path('motorway-gaps') || !await path('motorway-sign')) throw Error('Wrong exit overlay')
    const rampName=await page.locator('#timeline').evaluate(node=>{
      node.value=node.max
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.advanceFrame()
      return document.getElementById('place').textContent
    })
    if(rampName!=={fi:'Koivulan ramppi',sv:'Ramp till Koivula',en:'Koivula exit ramp'}[language]) throw Error('Wrong ramp location: '+rampName)
    await click('primary')
    await page.locator('#lesson-language').selectOption('fi')
    await saved()
    await page.reload()
    await guided()
    if(!(await page.locator('#lesson option[value="16"]').textContent()).includes('Suoritettu')) throw Error('Missing saved motorway lesson')
    if (language !== 'fi') return {lesson:16,language,saved:true,clean}
    await click('solo-mode')
    async function seek(label,limit) {
      const option=page.locator('#observations option').filter({hasText:label})
      const tick=await option.getAttribute('value')
      await page.locator('#observations').selectOption(tick)
      await page.evaluate(()=>window.advanceFrame())
      if(await page.locator('#timeline').inputValue()!==tick || await text('speed-limit')!==String(limit)) {
        throw Error('Wrong replay position for '+label+' at '+tick+' · '+await text('timestamp'))
      }
      return Number(tick)
    }
    const picker=page.locator('#exercise')
    await setLanguage('sv')
    await picker.selectOption('rantavayla-kesa-120')
    const summer=await drive(true,118,'sv')
    if(summer.title!=='Säkert till avfartsrampen mot Koivula' || summer.peak<117 || summer.peak>120 || summer.limits.join()!=='120,60') throw Error(JSON.stringify(summer))
    if(await text('conditions')!=='Sommar · torr väg' || await text('other-label')!=='Motorvägstrafik') throw Error('Wrong Swedish motorway labels')
    await click('review')
    const limitAt=async end=>page.locator('#timeline').evaluate((node,end)=>{
      node.value=end ? node.max : '0'
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.advanceFrame()
      return document.getElementById('speed-limit').textContent
    },end)
    if(await limitAt(false)!=='120' || await limitAt(true)!=='60') throw Error('Wrong limit in summer replay')
    await seek('Gällande hastighetsgräns 60 km/h',60)
    if((await text('observations')).includes('80 km/h')) throw Error('Unexpected winter sign on summer route')
    await click('primary')
    await setLanguage('en')
    await picker.selectOption('rantavayla-talvi')
    const winter=await drive(true,93,'en')
    if(winter.title!=='Safe exit onto the Koivula ramp' || winter.limits.join()!=='100,80,60' || !winter.previewedReduction) throw Error(JSON.stringify(winter))
    await click('review')
    if(await limitAt(false)!=='100' || await limitAt(true)!=='60' || await text('conditions')!=='Winter · ploughed, dry road') throw Error('Wrong winter replay')
    const preview=await jump('ahead-80')
    if(!(await text('shared-reading')).includes('Current limit 100 km/h\nVariable sign shows 80 km/h') || !await path('motorway-sign')) throw Error('Missing winter sign')
    await shot('winter')
    const brakes=page.locator('#junction-guide button[data-moment^="brake-"]')
    if(await brakes.count()<2) throw Error('Expected winter and ramp braking')
    for(const button of [brakes.first(),brakes.last()]) {
      await button.evaluate(node=>{node.click();window.advanceFrame()})
      if(!await path('motorway-pedal')) throw Error('Brake input missing at '+await button.textContent())
    }
    const post=await jump('limit-80')
    if((await text('shared-reading')).includes('Variable sign shows') || !(await text('shared-reading')).includes('Current limit 80 km/h')) throw Error('Incorrect winter sign timing')
    const merge=await seek('Merge completed',100)
    const changed=await seek('Variable sign shows 80 km/h',100)
    if(!(await text('timestamp')).includes('Current limit 100 km/h · Variable sign shows 80 km/h')) throw Error('Early winter limit')
    const active=await seek('Current limit 80 km/h',80)
    const exit=await seek('Car in the deceleration lane',80)
    const ramp=await seek('Current limit 60 km/h',60)
    if(preview!==changed || post!==active || !await page.locator('#junction-paths').isHidden()) throw Error('Menu and guide disagree')
    if(!(merge<changed && changed<active && active<exit && exit<ramp)) throw Error('Wrong motorway event order')
    await click('primary')
    await setLanguage('fi')
    if(await text('feedback-title')!==clean.title || !(await text('conditions')).includes('Talvi')) throw Error('Missing Finnish winter result')
    await setLanguage('sv')
    await saved()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#saved-grades').getByText('Du valde en säker lucka när du körde in på vintermotorvägen.').waitFor({state:'attached'})
    await click('history-replay')
    await page.locator('#replay-tools').waitFor()
    if(await jump('ahead-80')!==changed || !(await text('shared-reading')).includes('Det variabla märket visar 80 km/h')) throw Error('Missing saved preview')
    await jump('mirror-right-')
    if(!await path('motorway-look') || !(await text('junction-checks')).includes('Godkänd')) throw Error('Missing saved right mirror')
    await page.setViewportSize({width:390,height:844})
    await page.evaluate(()=>window.advanceFrame())
    if(!await page.locator('#junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth)) throw Error('Motorway guide overflow')
    await shot('mobile')
    await page.setViewportSize({width:800,height:620})
    if(await text('conditions')!=='Vinter · plogad, torr väg' ||
      await seek('Infarten slutförd',100)!==merge ||
      await seek('Det variabla märket visar 80 km/h',100)!==changed ||
      await seek('Gällande hastighetsgräns 80 km/h',80)!==active ||
      await seek('Bilen i retardationsfältet',80)!==exit ||
      await seek('Gällande hastighetsgräns 60 km/h',60)!==ramp) throw Error('Saved motorway events changed after switching languages')
    await page.reload()
    await ready()
    await setLanguage('en')
    await picker.selectOption('rantavayla-koivula')
    const soloMissed=await drive(false,83,'en')
    if(soloMissed.title!==missedExit.en) throw Error('Wrong missed exit result: '+soloMissed.title)
    await click('review')
    if((await text('observations')).includes('60 km/h')) throw Error('Ramp limit shown after missing exit')
    await page.getByRole('button',{name:/You missed the Koivula exit/}).first().evaluate(node=>node.click())
    const tick=Number(await page.locator('#timeline').inputValue())
    if(tick<=0) throw Error('Missing exit marker')
    await saved()
    await page.reload()
    await ready()
    await click('open-history')
    await exitReference('saved-events','en')
    return {lesson:16,saved:true,clean,summer,winter,missed,missedExitTick:tick}
  } finally {await context.close()}
}
