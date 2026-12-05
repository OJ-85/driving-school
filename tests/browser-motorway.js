async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const cues = {
    fi:{left:'Ohjaa vasemmalle', right:'Ohjaa oikealle', merge:'Sovita nopeus liittymisväliin', main:'seuraa Koivulan opasteita', board:'Koivula oikealle', ramp:'Hidasta Koivulan rampille'},
    sv:{left:'Styr åt vänster', right:'Styr åt höger', merge:'Anpassa farten till luckan', main:'följ skyltarna mot Koivula', board:'Koivula till höger', ramp:'Sakta in på avfartsrampen'},
    en:{left:'Steer left', right:'Steer right', merge:'Adjust your speed to the gap', main:'follow the signs to Koivula', board:'Koivula to the right', ramp:'Slow down for the Koivula exit ramp'},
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
    for (let n=1; n<=15; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(takeExit,cruiseKmh=83) {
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
        for(let t=0;t<4000 && get('review').hidden;t++) {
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
          const ramp=cue.includes(cues.ramp)
          exitRamp ||= ramp && cue.includes('60 km/h')
          const limit=Number(get('speed-limit').textContent)
          const lowerAhead=cue.includes('Vaihtuva merkki näyttää 80')
          if(lowerAhead && limit===100) previewedReduction=true
          const reduced=lowerAhead || limit===80
          hold('ArrowUp',t>300 && speed<(ramp?56:reduced?76:cruiseKmh))
          hold('ArrowDown',ramp ? speed>57 : reduced && speed>77)
          hold('KeyA',cue.startsWith(cues.left))
          hold('KeyD',cue.startsWith(cues.right))
          window.advanceFrame()
        }
        for(const code of held) hold(code,false)
        if(get('review').hidden || !mainRoad || signAt === null || (takeExit && !exitRamp)) throw Error('Missing motorway guidance: '+[mainRoad,signAt,exitRamp])
        return {title:get('feedback-title').textContent,peak,limits:[...limits],previewedReduction}
      },{takeExit,cruiseKmh,cues,language})
    }
    const missedExit = {fi:'Koivulan liittymä jäi väliin',sv:'Du missade avfarten till Koivula',en:'You missed the Koivula exit'}
    const missed = await drive(false)
    if (missed.title !== missedExit[language]) throw Error('Wrong missed exit result in '+language)
    let recordedTick, grades
    for (const locale of ['fi','sv','en']) {
      await page.locator('#lesson-language').selectOption(locale)
      const title = missedExit[locale]
      const section = {fi:'59 ja 60 §',sv:'59 och 60 §',en:'sections 59 and 60'}[locale]
      const entry = page.locator('#rule-events li').filter({hasText:title})
      if (!(await entry.textContent()).includes(section) || await page.locator('#feedback-title').textContent() !== title ||
          await page.locator('#source').getAttribute('hreflang') !== (locale === 'sv' ? 'sv' : 'fi')) throw Error('Wrong exit feedback in '+locale)
      const currentGrades = await page.locator('#area-grades strong').allTextContents()
      if (grades && grades.join() !== currentGrades.join()) throw Error('Grades changed with language')
      grades = currentGrades
      await click('review')
      await entry.getByRole('button',{name:new RegExp(title)}).evaluate(node=>node.click())
      const tick = Number(await page.locator('#timeline').inputValue())
      if (!tick || (recordedTick !== undefined && tick !== recordedTick)) throw Error('Missed exit replay moved in '+locale)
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
    const rampName=await page.locator('#timeline').evaluate(node=>{
      node.value=node.max
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.advanceFrame()
      return document.getElementById('place').textContent
    })
    if(rampName!=={fi:'Koivulan ramppi',sv:'Ramp till Koivula',en:'Koivula exit ramp'}[language]) throw Error('Wrong ramp location: '+rampName)
    await click('primary')
    await page.locator('#lesson-language').selectOption('fi')
    await page.reload()
    await guided()
    if(!(await page.locator('#lesson option[value="16"]').textContent()).includes('Suoritettu')) throw Error('Missing saved motorway lesson')
    if (language !== 'fi') return {lesson:16,language,saved:true,clean}
    await click('solo-mode')
    const picker=page.getByLabel('Valitse harjoitus')
    await picker.selectOption('rantavayla-kesa-120')
    const summer=await drive(true,118)
    if(summer.title!==clean.title || summer.peak<117 || summer.peak>120 || summer.limits.join()!=='120,60') throw Error(JSON.stringify(summer))
    await click('review')
    const limitAt=async end=>page.locator('#timeline').evaluate((node,end)=>{
      node.value=end ? node.max : '0'
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.advanceFrame()
      return document.getElementById('speed-limit').textContent
    },end)
    if(await limitAt(false)!=='120' || await limitAt(true)!=='60') throw Error('Wrong limit in summer replay')
    await click('primary')
    await picker.selectOption('rantavayla-talvi')
    const winter=await drive(true,93)
    if(winter.title!==clean.title || winter.limits.join()!=='100,80,60' || !winter.previewedReduction) throw Error(JSON.stringify(winter))
    await click('review')
    if(await limitAt(false)!=='100' || await limitAt(true)!=='60' || !(await page.locator('#conditions').innerText()).includes('Talvi')) throw Error('Wrong winter replay')
    await click('primary')
    await picker.selectOption('rantavayla-koivula')
    const soloMissed=await drive(false)
    if(soloMissed.title!==missedExit.fi) throw Error('Wrong missed exit result: '+soloMissed.title)
    await click('review')
    await page.getByRole('button',{name:/Koivulan liittymä jäi väliin/}).first().evaluate(node=>node.click())
    const tick=Number(await page.locator('#timeline').inputValue())
    if(tick<=0) throw Error('Missing exit marker')
    return {lesson:16,saved:true,clean,summer,winter,missed,missedExitTick:tick}
  } finally {await context.close()}
}
