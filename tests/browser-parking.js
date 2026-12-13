async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('cityLanguage') || 'fi')
  const labels = {
    fi:{bay:'siniseen ruutuun',parallel:'Peruuta taskuun',centre:'Ruudun keskelle',park:'valitse P (5)',reverse:'valitse R (6)'},
    sv:{bay:'den blå rutan',parallel:'Backa långsamt',centre:'till rutans mitt',park:'välj P (Y)',reverse:'välj R (6)'},
    en:{bay:'blue bay',parallel:'Reverse slowly',centre:'to the centre of the bay',park:'select P (Y)',reverse:'select R (6)'},
  }
  const context = await root.context().browser().newContext({viewport:{width:800,height:620}})
  try {
    await context.addInitScript(language => {
      if (language !== 'fi') localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1,keys:{park:'KeyY'}}))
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
    const guided = async () => {
      await page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
      await page.locator('#guided-mode:enabled:not([aria-busy="true"])').waitFor({state:'attached'})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    for (let n=1; n<=11; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(key, unsafe = false, signedStop, discTime, guidedLesson = false) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      const title = await page.evaluate(({key,unsafe,signedStop,discTime,guidedLesson,locale,copy}) => {
        const get = id => document.getElementById(id)
        const held = new Set()
        function hold(code,on) {
          if (held.has(code)===on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        const reverse = key==='parallel'
        const signed = signedStop !== undefined
        const curb = key === 'crosswalk' || signed
        const [turn,straighten,stop,counterEnd] = signed ? (signedStop===215 ? [60,76,215,96] :
          signedStop<=305 ? [60,75,signedStop,100] : [60,72,signedStop,98]) :
          {square:[179,381,393],angled:[185,291,430],parallel:[7,230,391],crosswalk:unsafe ? [60,72,410,96] : [60,76,290,99]}[key]
        get('primary').click()
        window.advanceFrame()
        let space = false, park = false, reverseGear = false
        if (guidedLesson && get('instructor-remark').lang !== locale) throw Error('Wrong opening language')
        const codes=['KeyX','Digit2','ArrowDown','Digit6','ArrowUp','KeyD','KeyA',locale==='fi'?'Digit5':'KeyY']
        function inputs(t) {
          return [(curb || !unsafe) && t===0,!unsafe && t===2,t>=stop || reverse && t===3,reverse && t===3,
            curb ? t>=8 && t<(signed ? 185 : 145) : t>=10 && t<stop && (t<75 || t%60<(reverse?23:12)),
            t>=turn && t<straighten,
            curb ? t>=92 && t<counterEnd : reverse && t>=straighten && t<stop,
            t===stop+(signed ? 90 : 50)]
        }
        for (let t=0;t<stop+100 && get('review').hidden;) {
          const cue = get('description').textContent
          space ||= cue.includes(reverse ? copy.parallel : copy.bay) && cue.includes(copy.centre)
          park ||= cue.includes(copy.park)
          reverseGear ||= cue.includes(copy.reverse)
          const input=inputs(t)
          codes.forEach((code,i)=>hold(code,input[i]))
          let ticks=1
          while (ticks<8 && inputs(t+ticks).every((v,i)=>v===input[i])) ticks++
          window.advanceFrame(ticks)
          t+=ticks
          if (discTime !== undefined && !get('disc-panel').hidden) break
        }
        for (const code of held) hold(code,false)
        if (guidedLesson && !(space && park && (!reverse || reverseGear))) throw Error('Missing parking cues for '+key+' '+[space,park,reverseGear])
        if (discTime !== undefined && !get('disc-panel').hidden) return
        if (get('review').hidden) throw Error(key+' drive did not finish: '+get('description').textContent)
        return get('feedback-title').textContent
      },{key,unsafe,signedStop,discTime,guidedLesson,locale:language,copy:labels[language]})
      if (discTime === undefined) return title
      if (!(await page.locator('#disc-arrival').innerText()).includes('10.17')) throw Error('Missing arrival clock')
      await page.getByLabel('Kiekon aika').fill(discTime)
      await page.getByRole('button',{name:'Jätä auto',exact:true}).press('Enter')
      await page.evaluate(() => window.advanceFrame())
      return page.locator('#feedback-title').innerText()
    }
    for (const key of ['square','angled','parallel']) {
      const result = await drive(key,false,undefined,undefined,true)
      if (result !== {fi:'Pysäköinti onnistui',sv:'Parkeringen lyckades',en:'Parking completed'}[language]) throw Error(key+' '+result+' '+await page.locator('#feedback').textContent())
      await click('review')
      await click('primary')
      if (key !== 'parallel') await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'3/3 suoritettu'}).waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await guided()
    const saved=await page.locator('#lesson option[value="12"]').textContent()
    if (!saved.includes('Suoritettu')) throw Error('Missing saved parking lesson: '+saved+' · '+await page.locator('#lesson-access').textContent())
    if (language !== 'fi') return {lesson:12,language,perpendicular:true,angled:true,parallel:true,saved:true}
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-parking-parallel')
    await drive('parallel',true)
    await click('review')
    await page.getByRole('button',{name:/Tila takana jäi tarkistamatta/}).first().evaluate(node => node.click())
    if (Number(await page.locator('#timeline').inputValue())<=0) throw Error('Missing observation event on replay')
    for (const unsafe of [false,true]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-parking-crosswalk')
      const title = await drive('crosswalk',unsafe)
      const expected = unsafe ? 'Pysäköinnin palaute' : 'Pysäköinti onnistui'
      if (title !== expected) throw Error(title+' '+await page.locator('#rule-events').textContent())
      const body = await page.locator('#feedback-body').innerText()
      if (!body.includes('m ennen suojatietä')) throw Error('Crossing measurement missing: '+body)
      if (unsafe) {
        await click('review')
        await page.getByRole('button',{name:/Suojatien eteen jäi alle viisi metriä/}).first().evaluate(node => node.click())
        if (Number(await page.locator('#timeline').inputValue())<=0) throw Error('Missing clearance event in replay')
        const caption = (await page.locator('#timestamp').innerText()).split(' · ').at(-1)
        if (!caption.includes('m ennen suojatietä') || !body.includes(caption)) throw Error('Replay measurement differs from parking feedback')
      }
    }
    for (const [id,stop,sign,expected] of [
      ['koivula-stop-passenger',250,'C37','Matkustajan jättämisen palaute'],
      ['koivula-stop-passenger',305,'C38','Matkustaja jätettiin turvallisesti'],
      ['koivula-park-shopping',305,'C38','Pysäköinnin palaute'],
      ['koivula-park-shopping',420,'E2','Pysäköinti onnistui'],
    ]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption(id)
      const title = await drive(id,false,stop)
      if (title !== expected || !(await page.locator('#feedback-body').innerText()).includes(sign)) throw Error(id+' '+title+' '+sign)
      await click('review')
      await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
      if (!(await page.locator('#timestamp').innerText()).includes(sign)) throw Error('Replay lost the applicable sign')
    }
    for (const [stop,side,expected] of [[215,'ennen risteystä','Pysäköinti onnistui'],[430,'risteyksen jälkeen','Pysäköinnin palaute'],[500,'risteyksen jälkeen','Pysäköinti onnistui']]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-parking-junction')
      const title = await drive('junction',false,stop)
      const body = await page.locator('#feedback-body').innerText()
      if (title !== expected || !body.includes(side)) throw Error(title+' '+body)
      await click('review')
      if (stop === 430) await page.getByRole('button',{name:/Etäisyys risteykseen jäi alle viiteen metriin/}).first().evaluate(node => node.click())
      else await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
      const caption = (await page.locator('#timestamp').innerText()).split(' · ').at(-1)
      if (!caption.includes(side) || !body.includes(caption)) throw Error('Junction replay measurement differs from parking feedback')
    }
    for (const [time,expected] of [['10:30','Pysäköinti onnistui'],['10:17','Pysäköinti onnistui'],['11:00','Pysäköinnin palaute'],['','Pysäköinnin palaute']]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-parking-disc')
      if (await drive('disc',false,420,time) !== expected) throw Error('Incorrect parking-disc outcome at '+time)
      const body = await page.locator('#feedback-body').innerText()
      if (!body.includes('10.17') || !body.includes(time ? time.replace(':','.') : 'ei ilmoitettu')) throw Error(body)
      await click('review')
      if (time === '11:00') await page.getByRole('button',{name:/Kiekon aika ei vastannut/}).first().evaluate(node => node.click())
      else await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
      const stamp = await page.locator('#timestamp').innerText()
      if (!stamp.includes(time ? 'Kiekko '+time.replace(':','.') : 'Ei kiekkoa')) throw Error(stamp)
    }
    return {lesson:12,perpendicular:true,angled:true,parallel:true,saved:true,replayedMissedCheck:true,curbsideClearance:true,signedStops:true,junctionClearance:true,parkingDisc:true}
  } finally {await context.close()}
}
