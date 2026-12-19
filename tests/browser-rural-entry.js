async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const guidance = {
    fi:{left:'Ohjaa vasemmalle', right:'Ohjaa oikealle', initial:'Katso molempiin suuntiin', turning:'Käänny rauhallisesti', remaining:'Reittiä jäljellä'},
    sv:{left:'Styr åt vänster', right:'Styr åt höger', initial:'Se åt båda hållen', turning:'Sväng lugnt', remaining:'m kvar'},
    en:{left:'Steer left', right:'Steer right', initial:'Look both ways', turning:'Turn smoothly', remaining:'m remaining'},
  }
  const context = await root.context().browser().newContext({viewport:{width:800,height:620}})
  try {
    await context.addInitScript(language => {
      if (language !== 'fi') localStorage.setItem('ajovuoro.key-bindings',JSON.stringify({version:1,keys:{steerRight:'KeyY'}}))
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = (ticks=1) => {
        time += ticks*(1000/60 + 0.000001)
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    },language)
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
    const by=id=>page.locator('#'+id)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    async function jump(key) {
      const row=by('junction-guide').locator('button[data-moment="'+key+'"]')
      if(await row.count()!==1) throw Error(key+' in '+await text('junction-guide'))
      await row.evaluate(node=>{node.click();window.advanceFrame()})
      if(await row.getAttribute('aria-current')!=='time') throw Error('Wrong marker '+key)
      return Number(await by('timeline').inputValue())
    }
    async function shot(key) {
      if(typeof process==='undefined'||!process.env.ENTRY_SCREENSHOTS) return
      await by('junction-guide').evaluate(node=>node.scrollIntoView({block:'start'}))
      await page.screenshot({path:'output/entry-'+key+'.png'})
    }
    const guided = async () => {
      await ready()
      await page.locator('#guided-mode:enabled:not([aria-busy="true"])').waitFor({state:'attached'})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    for (let n=1; n<=12; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(side,wait,locale,lesson=false) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({side,wait,locale,remapped,cues,lesson}) => {
        const get = id=>document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        if(lesson) {
          const remark=get('instructor-remark')
          const heading={fi:'Opettaja · Tunti 13',sv:'Lärare · Lektion 13',en:'Instructor · Lesson 13'}[locale]
          if(remark.lang!==locale || !remark.textContent.startsWith(heading) || !remark.lastChild?.textContent)
            throw Error('Wrong opening for '+locale+' · '+remark.textContent)
        }
        let peak = 0, turning = false, remaining = false
        if (!get('description').textContent.includes(cues.initial) || get('description').lang!==locale) throw Error('Wrong rural entry opening: '+get('description').textContent)
        const gl=document.querySelector('canvas').getContext('webgl2')
        const presses=[0,wait+8,wait+18]
        for (let t=0,frame=0;t<2700 && get('review').hidden;frame++) {
          const cue = get('description').textContent, speed = Number(get('speed').textContent)
          peak = Math.max(peak,speed)
          hold('ArrowLeft',t===wait+8)
          hold('ArrowRight',t===wait+18)
          hold(side==='right'?'KeyX':'KeyZ',t===0)
          hold('KeyA',cue.startsWith(cues.left))
          hold(remapped ? 'KeyY' : 'KeyD',cue.startsWith(cues.right))
          if (remapped && cue.startsWith(cues.right) && !cue.includes('(Y)')) throw Error('Lost remapped steering key')
          hold('ArrowUp',t>=wait && speed<(cue.includes(cues.remaining)?79:16))
          turning ||= cue.includes(cues.turning)
          remaining ||= cue.includes(cues.remaining)
          // Keep the indicator and both glances at their exact ticks.
          const next=[wait,...presses].filter(at=>at>t)
          const ticks=presses.includes(t)?1:Math.min(t<wait?8:6,...next.map(at=>at-t))
          window.advanceFrame(ticks)
          t+=ticks
          if(frame%25===24) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        for (const code of held) hold(code,false)
        if(gl.isContextLost()) throw Error('WebGL context lost on Harjuntie')
        if (get('review').hidden || (wait && !(turning && remaining))) throw Error('Missing rural entry stages: '+side)
        return {result:get('feedback-title').textContent,peak}
      },{side,wait,locale,lesson,remapped:language!=='fi',cues:guidance[locale]})
    }
    const peaks = []
    for (const side of ['right','left']) {
      const {result,peak} = await drive(side,510,language,true)
      if (result!=={fi:'Turvallinen liittyminen maantielle',sv:'Säker infart på landsvägen',en:'Safe entry onto the main road'}[language] || peak<75) throw Error(side+' '+result+' '+peak+' '+await page.locator('#feedback').textContent())
      peaks.push(peak)
      await click('review')
      if(await by('junction-guide').getAttribute('lang')!==language || !await by('junction-guide').isVisible())
        throw Error('Missing guide for '+side)
      const glances=[await jump('check-left'),await jump('check-right')]
      if(!await by('entry-gaze').getAttribute('d') || Math.max(...glances)>=await jump('entry'))
        throw Error('Invalid glance timing')
      if(!await by('trace-player-future').getAttribute('d') || !await by('entry-edge').getAttribute('d'))
        throw Error('Missing path at entry')
      await click('primary')
      if (side==='right') await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await saved()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="13"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    if (language !== 'fi') return {lesson:13,language,peakKmh:peaks,saved:true}
    await click('solo-mode')
    async function seek(label,camera) {
      const option=page.locator('#observations option').filter({hasText:label})
      const tick=await option.getAttribute('value')
      await page.locator('#observations').selectOption(tick)
      await page.evaluate(()=>window.advanceFrame())
      if(await page.locator('#timeline').inputValue()!==tick || !(await text('timestamp')).includes(label) ||
        await text('camera')!==camera) throw Error('Wrong replay for '+label+' · '+await text('timestamp'))
      return Number(tick)
    }
    await setLanguage('en')
    await page.locator('#exercise').selectOption('koivula-rural-left')
    const clean=await drive('left',510,'en')
    if(clean.result!=='Safe entry onto the main road' || await text('conditions')!=='Summer · dry road' ||
      await text('other-label')!=='Main road traffic' || !(await text('source')).includes('sign B5')) throw Error('Wrong main road feedback: '+clean.result)
    await click('review')
    const above='Switch to driver view'
    const left=await seek('Car from the left cleared the junction',above)
    const right=await seek('Car from the right cleared the junction',above)
    const look=await seek('Looking right','Switch to overhead view')
    const entered=await seek('Entered Harjuntie',above)
    const turned=await seek('Turn completed',above)
    if(!(left<right && right<look && look<entered && entered<turned)) throw Error('Wrong gap in replay')
    if(await jump('cleared-left')!==left || await jump('cleared-right')!==right ||
      await jump('entry')!==entered || await jump('established')!==turned) throw Error('Timeline disagrees with menu')
    if(!(await text('shared-reading')).includes('80 km/h'))throw Error('Missing main road limit')
    await jump('cleared-left')
    if(!await by('trace-traffic-future').getAttribute('d') || !await by('entry-right-future').getAttribute('d') ||
      !(await text('shared-reading')).includes('From left · Past')) throw Error('Missing main road traffic')
    await shot('passing')
    if(await jump('check-right')!==look || !(await text('junction-checks')).includes('Counted') ||
      !(await text('shared-reading')).includes('5 seconds')) throw Error('Missing observation window')
    await shot('checks')
    await click('primary')
    await setLanguage('sv')
    if(await text('feedback-title')!=='Säker infart på landsvägen') throw Error('Missing Swedish result')
    await saved()
    await page.reload()
    await ready()
    await click('open-history')
    await page.locator('#saved-grades').getByText('Du blinkade och lämnade utrymme för landsvägstrafiken.').waitFor({state:'attached'})
    await click('history-replay')
    await page.locator('#replay-tools').waitFor()
    const overhead='Visa från förarplatsen'
    if(await seek('Bilen från vänster passerade korsningen',overhead)!==left ||
      await seek('Bilen från höger passerade korsningen',overhead)!==right ||
      await seek('Åt höger','Visa ovanifrån')!==look ||
      await seek('Bilen körde ut på Harjuntie',overhead)!==entered ||
      await seek('Svängen avslutades',overhead)!==turned) throw Error('Saved entry events moved')
    if(await jump('check-right')!==look || !(await text('junction-checks')).includes('Godkänd') ||
      await text('junction-guide-title')!=='Infart på Harjuntie')throw Error('Incorrect saved checks')
    await page.setViewportSize({width:390,height:844})
    if(!await by('junction-guide').evaluate(node=>node.scrollWidth<=node.clientWidth)) throw Error('Mobile overflow')
    await shot('mobile')
    await page.setViewportSize({width:800,height:620})
    await page.reload()
    await ready()
    await page.locator('#exercise').selectOption('koivula-rural-right')
    await drive('right',0,'sv')
    async function yieldReference(list,locale) {
      const label={sv:'25 § samt bilagorna 3.2 och 4.2, B5 och L2',fi:'25 § sekä liitteet 3.2 ja 4.2, B5 ja L2',
        en:'section 25 and Annexes 3.2 and 4.2, B5 and L2'}[locale]
      const link=by(list).locator('a').filter({hasText:label})
      await link.waitFor()
      const article=locale==='sv' ? 'sv/lagstiftning' : 'fi/lainsaadanto'
      if(await link.getAttribute('href')!=='https://www.finlex.fi/'+article+'/2018/729') throw Error('Wrong yield source')
      const date=link.locator('..').locator('time[datetime="2026-12-19"]')
      await date.waitFor()
      if(!(await date.innerText()).includes(locale==='en'?'19/12/2026':'19.12.2026')) throw Error('Wrong yield review date')
    }
    await yieldReference('rule-events','sv')
    if(!(await text('feedback-tip')).includes('började bromsa') || await text('other-label')!=='Trafik på landsvägen') throw Error('Missing braking feedback')
    await setLanguage('fi')
    if(!(await text('feedback-tip')).includes('alkoi jarruttaa')) throw Error('Missing Finnish replay tip')
    await click('review')
    await yieldReference('rule-events','fi')
    const entry=await seek('Auto siirtyi Harjuntielle','Vaihda ohjaamoon')
    const brake=await seek('Vasemmalta tullut auto alkoi jarruttaa','Vaihda ohjaamoon')
    if(!(entry<brake)) throw Error('Braking occurred before entry')
    if(await jump('braked-left')!==brake || await jump('yield')!==brake || !await by('entry-left-brake').getAttribute('d') ||
      await by('entry-right-brake').getAttribute('d')) throw Error('Wrong braking car')
    await shot('brake')
    if(await jump('entry')!==entry || await by('entry-left-brake').getAttribute('d')) throw Error('Stale brake marker')
    if(errors.length) throw Error(errors.join(' | '))
    await seek('Käännös päättyi','Vaihda ohjaamoon')
    await page.getByRole('button',{name:/Maantiellä ajava joutui jarruttamaan/}).first().evaluate(node=>node.click())
    if (Number(await page.locator('#timeline').inputValue())!==brake) throw Error('Wrong yield event on replay')
    await click('primary')
    await setLanguage('en')
    await saved()
    await page.reload()
    await ready()
    await click('open-history')
    await yieldReference('saved-events','en')
    await click('history-replay')
    await page.locator('#replay-tools').waitFor()
    await yieldReference('rule-events','en')
    if(await jump('yield')!==brake) throw Error('Saved yield event moved')
    return {lesson:13,right:true,left:true,peakKmh:peaks,saved:true,entered,turned,earlyEntry:entry,brake}
  } finally {await context.close()}
}
