async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('ruralLanguage') || 'fi')
  const cues = {
    fi:{left:'Ohjaa vasemmalle', right:'Ohjaa oikealle', initial:'Katso molempiin suuntiin', turning:'Käänny rauhallisesti', remaining:'Reittiä jäljellä'},
    sv:{left:'Styr åt vänster', right:'Styr åt höger', initial:'Se åt båda hållen', turning:'Sväng lugnt', remaining:'m kvar'},
    en:{left:'Steer left', right:'Steer right', initial:'Look both ways', turning:'Turn smoothly', remaining:'m remaining'},
  }[language]
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(language => {
      if (language !== 'fi') localStorage.setItem('ajovuoro.key-bindings',JSON.stringify({version:1,keys:{steerRight:'KeyY'}}))
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    },language)
    const page = await context.newPage()
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const guided = async () => {
      await page.waitForFunction(() => !document.getElementById('guided-mode').disabled,null,{polling:25})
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
    async function drive(side,wait) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({side,wait,language,cues}) => {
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
        if (wait && (!get('description').textContent.includes(cues.initial) || get('instructor-remark').lang !== language)) throw Error('Wrong rural entry opening')
        for (let t=0;t<2700 && get('review').hidden;t++) {
          const cue = get('description').textContent, speed = Number(get('speed').textContent)
          peak = Math.max(peak,speed)
          hold('ArrowLeft',t===wait+8)
          hold('ArrowRight',t===wait+18)
          hold(side==='right'?'KeyX':'KeyZ',t===0)
          hold('KeyA',cue.startsWith(cues.left))
          hold(language === 'fi' ? 'KeyD' : 'KeyY',cue.startsWith(cues.right))
          if (language !== 'fi' && cue.startsWith(cues.right) && !cue.includes('(Y)')) throw Error('Lost remapped steering key')
          hold('ArrowUp',t>=wait && speed<(cue.includes(cues.remaining)?79:16))
          turning ||= cue.includes(cues.turning)
          remaining ||= cue.includes(cues.remaining)
          window.advanceFrame()
        }
        for (const code of held) hold(code,false)
        if (get('review').hidden || (wait && !(turning && remaining))) throw Error('Missing rural entry stages: '+side)
        return {result:get('feedback-title').textContent,peak}
      },{side,wait,language,cues})
    }
    const peaks = []
    for (const side of ['right','left']) {
      const {result,peak} = await drive(side,510)
      if (result!=={fi:'Turvallinen liittyminen maantielle',sv:'Säker infart på landsvägen',en:'Safe entry onto the main road'}[language] || peak<75) throw Error(side+' '+result+' '+peak+' '+await page.locator('#feedback').textContent())
      peaks.push(peak)
      await click('review')
      await click('primary')
      if (side==='right') await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="13"]').textContent()).includes('Suoritettu')) throw Error('Missing saved lesson')
    if (language !== 'fi') return {lesson:13,language,peakKmh:peaks,saved:true}
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-rural-right')
    await drive('right',0)
    await click('review')
    await page.getByRole('button',{name:/Maantiellä ajava joutui jarruttamaan/}).first().evaluate(node=>node.click())
    if (Number(await page.locator('#timeline').inputValue())<=0) throw Error('Missing yield event on replay')
    return {lesson:13,right:true,left:true,peakKmh:peaks,saved:true,replayedMissedYield:true}
  } finally {await context.close()}
}
