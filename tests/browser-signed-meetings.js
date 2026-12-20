// Repeat the priority drive's steering and pedal decisions against B4, then seek the resulting rule event.
async root => {
  const language=await root.evaluate(()=>new URL(location.href).searchParams.get('streetLanguage') || 'fi')
  const labels={
    fi:{left:'Ohjaa vasemmalle',right:'Ohjaa oikealle',wait:'B4: anna',unsigned:'Pysy omalla puolellasi',mirror:'Tarkista oikea peili',shoulder:'oikean olan yli',clear:'Autorivi ohitettu',success:'Turvallinen kohtaaminen',violation:'B4-merkin väistämisvelvollisuus',held:'Vastaantuleva odottaa B4-merkillä',braking:'Vastaantuleva väistää jarruttamalla'},
    sv:{left:'Styr åt vänster',right:'Styr åt höger',wait:'B4: låt',unsigned:'Håll dig på din sida',mirror:'Kontrollera höger spegel',shoulder:'höger axel',clear:'Du har passerat bilraden',success:'Säkert möte',violation:'Du väjde inte vid B4',held:'Den mötande bilen väntar vid B4',braking:'Den mötande bilen bromsar för att undvika dig'},
    en:{left:'Steer left',right:'Steer right',wait:'B4: let',unsigned:'Stay on your side',mirror:'Check your right mirror',shoulder:'right shoulder',clear:'You have cleared the parked cars',success:'Safe meeting on the narrow street',violation:'You did not give way at B4',held:'Oncoming car waiting at B4',braking:'Oncoming car braking to avoid you'},
  }
  async function checkB4(page,lang) {
    const row=page.locator('#rule-events li').filter({hasText:labels[lang].violation})
    const link=row.locator('a').filter({hasText:'3.2, B4'})
    const act=lang==='sv'?'sv/lagstiftning':'fi/lainsaadanto'
    if(await link.getAttribute('href')!=='https://www.finlex.fi/'+act+'/2018/729' ||
      await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing B4 source in '+lang)
  }
  async function setLanguage(page,lang) {
    await page.locator('#startup').waitFor({state:'hidden'})
    await page.locator('#open-settings').click()
    await page.locator('#settings-language').selectOption(lang)
    await page.locator('#graphics-quality').selectOption('low')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
  }
  const context = await root.context().browser().newContext({viewport:{width:800,height:620},deviceScaleFactor:0.5})
  try {
    await context.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60+0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    let prioritySteering
    const results = []
    for (const [scenario,rush] of [['street',false],['priority',false],['yield',false],['yield',true]]) {
      const page = await context.newPage()
      await page.goto(root.url().split('?')[0]+'?debug=1')
      await page.locator('#developer-view').waitFor()
      if (!results.length) await setLanguage(page,language)
      await page.locator('#solo-mode').click()
      await page.locator('#exercise').selectOption('koivula-narrow-'+scenario)
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      const run = await page.evaluate(({scenario,rush,prioritySteering,copy}) => {
        const el = id => document.getElementById(id)
        const key = (code,down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        const tap = code => {key(code,true); key(code,false)}
        const frame = window.advanceFrame
        el('primary').click(); frame()
        const initial = el('description').textContent
        if (!initial.includes(scenario === 'street' ? copy.unsigned : scenario === 'priority' ? 'B3' : 'B4')) throw Error('Wrong approach cue: '+initial)
        const steering = []
        const gl=document.querySelector('canvas').getContext('webgl2')
        let released = false, rightSignal = false, checkedReturn = false, held = false
        for (let i=0;i<1800 && el('review').hidden;i++) {
          const cue = el('description').textContent
          const wait = !rush && (cue.startsWith(copy.wait) || cue.startsWith(copy.unsigned))
          const turn = rush ? prioritySteering[i] : cue.startsWith(copy.left) ? -1 : cue.startsWith(copy.right) ? 1 : 0
          steering.push(turn)
          key('ArrowDown',wait); key('ArrowUp',!wait && Number(el('speed').textContent)<28)
          key('KeyA',turn===-1); key('KeyD',turn===1)
          key('Digit1',i===0); key('KeyQ',i===1)
          if (!wait && !released) {tap('KeyZ'); released=true}
          key('Digit3',!checkedReturn && cue.includes(copy.mirror))
          key('KeyE',checkedReturn && cue.includes(copy.shoulder))
          if (cue.includes(copy.mirror)) checkedReturn=true
          if (!rightSignal && cue.includes(copy.clear)) {tap('KeyX'); rightSignal=true}
          frame()
          if (i%24===23) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
          held ||= el('developer-traffic').textContent.includes('Odottaa B4')
        }
        if (gl.isContextLost()) throw Error('Meeting WebGL context lost')
        if (el('review').hidden) throw Error('Drive failed to finish')
        const feedback = el('feedback-body').textContent
        if (!rush && (scenario!=='street' && !feedback.includes(scenario === 'priority' ? 'B3' : 'B4') || el('feedback-title').textContent !== copy.success))
          throw Error('Expected clean, sign-specific feedback: '+feedback+' '+el('developer-events').textContent)
        return {steering,held}
      },{scenario,rush,prioritySteering,copy:labels[language]})
      if (scenario === 'priority') {
        if (!run.held) throw Error('Oncoming car did not wait at the sign')
        prioritySteering = run.steering
        await page.locator('#review').evaluate(b=>b.click())
        const obs=page.locator('#observations'), wait=await obs.locator('option').filter({hasText:labels[language].held}).getAttribute('value')
        await obs.selectOption(wait)
        if (!(await page.locator('#timestamp').textContent()).includes(labels[language].held)) throw Error('Missing stop at B4')
      }
      let tick
      if (rush) {
        await page.locator('#review').evaluate(b => b.click())
        await checkB4(page,language)
        await page.locator('#rule-events').getByRole('button',{name:new RegExp(labels[language].violation)}).evaluate(b => b.click())
        tick = Number(await page.locator('#timeline').inputValue())
        const firstBrake=await page.locator('#observations option').filter({hasText:labels[language].braking}).first().getAttribute('value')
        const liveCaption=await page.locator('#timestamp').textContent()
        if (tick<=0 || tick!==Number(firstBrake) || !liveCaption.includes(labels[language].braking)) throw Error('Wrong B4 conflict at '+tick+' (first brake '+firstBrake+'): '+liveCaption)
        await page.reload()
        const savedLanguage=language==='sv' ? 'en' : 'sv'
        await setLanguage(page,savedLanguage)
        await page.locator('#open-history').evaluate(b=>b.click())
        await page.locator('#history-replay').waitFor()
        await page.locator('#history-replay').evaluate(b=>b.click())
        await page.locator('#replay-tools').waitFor()
        await checkB4(page,savedLanguage)
        await page.locator('#rule-events').getByRole('button',{name:new RegExp(labels[savedLanguage].violation)}).evaluate(b=>b.click())
        const savedTick=Number(await page.locator('#timeline').inputValue()), caption=await page.locator('#timestamp').textContent()
        if (savedTick!==tick || !caption.includes(labels[savedLanguage].braking)) throw Error('Wrong saved B4 conflict at '+savedTick+' in '+savedLanguage+': '+caption)
      }
      results.push({scenario,language,rush,held:run.held,tick})
      await page.close()
    }
    return results
  } finally {await context.close()}
}
