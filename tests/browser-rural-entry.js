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
    async function drive(side,wait,locale=language) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({side,wait,locale,remapped,cues}) => {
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
      },{side,wait,locale,remapped:language!=='fi',cues:guidance[locale]})
    }
    const peaks = []
    for (const side of ['right','left']) {
      const {result,peak} = await drive(side,510)
      if (result!=={fi:'Turvallinen liittyminen maantielle',sv:'Säker infart på landsvägen',en:'Safe entry onto the main road'}[language] || peak<75) throw Error(side+' '+result+' '+peak+' '+await page.locator('#feedback').textContent())
      peaks.push(peak)
      if(await page.locator('#instructor-remark').getAttribute('lang')!==language) throw Error('Wrong instructor language')
      await click('review')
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
    await page.reload()
    await ready()
    await page.locator('#exercise').selectOption('koivula-rural-right')
    await drive('right',0,'sv')
    if(!(await text('feedback-tip')).includes('började bromsa') || await text('other-label')!=='Trafik på landsvägen') throw Error('Missing braking feedback')
    await setLanguage('fi')
    if(!(await text('feedback-tip')).includes('alkoi jarruttaa')) throw Error('Missing Finnish replay tip')
    await click('review')
    const entry=await seek('Auto siirtyi Harjuntielle','Vaihda ohjaamoon')
    const brake=await seek('Vasemmalta tullut auto alkoi jarruttaa','Vaihda ohjaamoon')
    if(!(entry<brake)) throw Error('Braking occurred before entry')
    await seek('Käännös päättyi','Vaihda ohjaamoon')
    await page.getByRole('button',{name:/Maantiellä ajava joutui jarruttamaan/}).first().evaluate(node=>node.click())
    if (Number(await page.locator('#timeline').inputValue())!==brake) throw Error('Wrong yield event on replay')
    return {lesson:13,right:true,left:true,peakKmh:peaks,saved:true,entered,turned,earlyEntry:entry,brake}
  } finally {await context.close()}
}
