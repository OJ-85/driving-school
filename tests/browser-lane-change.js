async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('cityLanguage') || 'fi')
  const labels = {
    fi:{left:'Ohjaa vasemmalle',right:'Ohjaa oikealle',mirror:['vasen sivupeili','oikea sivupeili'],indicator:['Vasen','Oikea'],settled:'Pysy tavoitekaistalla'},
    sv:{left:'Styr åt vänster',right:'Styr åt höger',mirror:['vänster sidospegel','höger sidospegel'],indicator:['Vänster','Höger'],settled:'Stanna i det nya körfältet'},
    en:{left:'Steer left',right:'Steer right',mirror:['left mirror','right mirror'],indicator:['Left','Right'],settled:'Stay in the target lane'},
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
    async function moment(key,driver=false) {
      const marker=page.locator('#junction-guide button[data-moment^="'+key+'"]').first()
      await marker.evaluate(node=>{node.click();window.advanceFrame()})
      if(await marker.getAttribute('aria-current')!=='time') throw Error('Wrong lane-change marker '+key)
      if(await page.locator('#junction-paths').isHidden()!==driver) throw Error('Wrong camera at '+key)
      return Number(await page.locator('#timeline').inputValue())
    }
    async function compare(route,locale=language) {
      const field=id=>page.locator('#'+id)
      const read=id=>field(id).textContent()
      const snapshot=()=>Promise.all([field('timeline').inputValue(),read('title'),read('rule-events'),read('moment-status'),
        read('junction-phase'),read('shared-reading'),read('camera'),field('replay-speed').inputValue()])
      const before=await snapshot()
      await field('compare-junction').press('Enter')
      await page.evaluate(()=>window.advanceFrame())
      const car={fi:'Keltainen auto',sv:'Den gula bilen',en:'Yellow car'}[locale]
      if(!(await read('title')).includes(locale==='fi'?'Asemakadulla':'Asemakatu') || !await field('feedback').isHidden() ||
          !(await read('comparison-note')).toLowerCase().includes(car.toLowerCase())) throw Error('Missing comparison for '+route)
      const inside=route==='ambulance' ? await moment('interior-1',true) : 0
      const first=await moment('firstMirror-1',true)
      if(!(await read('shared-reading')).startsWith(car)) throw Error('Missing example car in '+locale)
      const ahead=await moment('adjacent-ahead-')
      if(!(await read('shared-reading')).includes('cm ')) throw Error('Missing small gap at clearance')
      const mirror=await moment('mirror-1',true)
      const signal=await moment('signal-1',true)
      const shoulder=await moment('shoulder-1',true)
      const start=await moment('start-')
      const visible=await field('junction-phase').evaluate(phase=>{
        const bounds=phase.getBoundingClientRect()
        const road=document.getElementById('viewport').getBoundingClientRect()
        const x=(bounds.left+bounds.right)/2
        return document.activeElement===phase && road.top>=-1 && road.bottom<=innerHeight+1 &&
          [bounds.top+1,bounds.bottom-1].every(y=>document.elementFromPoint(x,y)===phase)
      })
      if(!visible) throw Error('Lane change explanation or road hidden for '+route+' in '+locale)
      const order=[inside,first,ahead,mirror,signal,shoulder,start]
      if(!order.every((tick,i)=>!i || tick>order[i-1])) throw Error('Wrong check order for '+route+' '+order)
      if(route==='zipper' || route==='ambulance') {
        if((await read('shared-reading')).split('\n').length!==3 || !(await field('trace-extra-future').getAttribute('d')))
          throw Error('Missing second vehicle in '+route)
      }
      if(process.env.LANE_SCREENSHOTS) await page.screenshot({path:'output/lane-demo-'+route+'-'+locale+'.png',scale:'css'})
      const settled=await moment('settled-')
      if(settled<=start) throw Error('Example did not complete the lane change')
      if(route==='bus' && settled>=await moment('bus-active-')) throw Error('Example entered the bus lane section too early')
      if(route==='ambulance' && settled>=await moment('passed-')) throw Error('Example did not move over before the pass')
      await field('timeline').evaluate(node=>{
        node.value=node.max
        node.dispatchEvent(new Event('input',{bubbles:true}))
        window.advanceFrame()
      })
      if(!/tuloksesi säilyi|resultat ändrades inte|result is unchanged/.test(await read('junction-phase')))
        throw Error('Missing lane change example result')
      await click('compare-junction')
      await page.evaluate(()=>window.advanceFrame())
      if(JSON.stringify(before)!==JSON.stringify(await snapshot()) || await read('comparison-note') ||
        !await field('compare-junction').evaluate(node=>node===document.activeElement))
        throw Error('Failed to restore '+route+' replay in '+locale)
    }
    const guided = async () => {
      await page.locator('#guided-mode:not([aria-busy="true"]):enabled').waitFor()
      await click('guided-mode')
    }
    await page.goto(root.url())
    await page.locator('#startup').waitFor({state:'hidden'})
    await click('open-settings')
    await page.locator('#graphics-quality').selectOption('low')
    await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    await guided()
    for (let n=1; n<=9; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1),n,{polling:25})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(left, clean, straight = false, zipper = false, ambulance = false, guidedLesson = false, waitTicks) {
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      return page.evaluate(({left,clean,straight,zipper,ambulance,guidedLesson,copy,locale,waitTicks}) => {
        const get = id => document.getElementById(id)
        const held = new Set()
        const hold = (code,on) => {
          if (held.has(code) === on) return
          if (on) held.add(code)
          else held.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const wait = waitTicks ?? (ambulance && clean ? 195 : clean ? 300 : 2)
        let mirror = false, indicator = false, settled = false
        // The near miss and collision deliberately depart despite the warning.
        let forceLeft = left && !straight && (!clean || waitTicks===93)
        if (guidedLesson && get('instructor-remark').lang !== locale) throw Error('Wrong opening language')
        const gl=document.querySelector('canvas').getContext('webgl2')
        const actions=[110,wait-30,wait-15,Math.max(0,wait-42),wait,90]
        let frames=0
        for (let t=0; t<1800 && get('review').hidden;) {
          const cue = get('description').textContent
          if (guidedLesson) {
            const mirrorKey = left ? '(1)' : '(3)', shoulderKey = left ? '(Q)' : '(E)'
            if (t===wait-41 && (!cue.includes(mirrorKey) || cue.startsWith(left ? copy.left : copy.right)))
              throw Error('Signalling hid the missing mirror check: '+cue)
            if (t===wait-29 && (!cue.includes(shoulderKey) || cue.includes(mirrorKey)))
              throw Error('Mirror check did not advance to the blind spot: '+cue)
            if (t===wait-14 && (cue.includes(shoulderKey) || cue.startsWith(left ? copy.left : copy.right)))
              throw Error('Steering cue before the signal lead time: '+cue)
            if (t===wait && !cue.startsWith(left ? copy.left : copy.right))
              throw Error('Missing steering cue after preparation: '+cue)
          }
          mirror ||= cue.includes(copy.mirror[left ? 0 : 1])
          indicator ||= !get('indicator').hidden && get('indicator').textContent.includes(copy.indicator[left ? 0 : 1])
          settled ||= cue.includes(copy.settled)
          hold('Digit2',ambulance && t===110)
          hold(left?'Digit1':'Digit3',clean && t===wait-30)
          hold(left?'KeyQ':'KeyE',clean && t===wait-15)
          hold(left?'KeyZ':'KeyX',!straight && t===Math.max(0,wait-42))
          hold('ArrowUp',t>=wait && (!zipper || Number(get('speed').textContent) < 24))
          if (t===wait && forceLeft && cue.startsWith(copy.left)) throw Error('Told to steer into adjacent traffic')
          if (cue.startsWith(copy.left) || cue.startsWith(copy.right)) forceLeft=false
          hold('KeyA',!straight && t>=wait && (forceLeft || cue.startsWith(copy.left)))
          const unsafeRight = ambulance && !clean && !straight && t<90
          hold('KeyD',!straight && t>=wait && (unsafeRight || cue.startsWith(copy.right)))
          // Land on each input change. Keep single-tick steering for the
          // measured 8 cm pass and single-tick presses for mirror and signal keys.
          const measuring=waitTicks!==undefined && t>=wait && t<=200
          let step=measuring || actions.includes(t) ? 1 : 8
          for(const next of actions) if(next>t) step=Math.min(step,next-t)
          window.advanceFrame(step)
          t+=step
          if(++frames%24===0) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        }
        if(gl.isContextLost()) throw Error('Lane change WebGL context lost')
        for (const code of held) hold(code,false)
        if (get('review').hidden || (guidedLesson && !(mirror && indicator && settled))) throw Error('Missing lane-change guidance or result')
        return get('feedback-title').textContent
      },{left,clean,straight,zipper,ambulance,guidedLesson,copy:labels[language],locale:language,waitTicks})
    }
    for (const left of [true,false]) {
      const result = await drive(left,true,false,false,false,true)
      if (result !== {fi:'Turvallinen kaistanvaihto',sv:'Säkert körfältsbyte',en:'Safe lane change'}[language]) throw Error(result)
      await click('review')
      const observations = await page.locator('#observations').textContent()
      const expected = {
        fi: left ? ['Vasen sivupeili','Vasemman olan yli'] : ['Oikea sivupeili','Oikean olan yli'],
        sv: left ? ['Vänster sidospegel','Över vänster axel'] : ['Höger sidospegel','Över höger axel'],
        en: left ? ['Left side mirror','Over the left shoulder'] : ['Right side mirror','Over the right shoulder'],
      }[language]
      if (!expected.every(check => observations.includes(check))) throw Error('Missing side-specific replay checks')
      const signal=await moment('signal-1',true)
      const mirror=await moment('mirror-1',true)
      const shoulder=await moment('shoulder-1',true)
      const started=await moment('start-')
      if(!(signal<mirror && mirror<shoulder && shoulder<started)) throw Error('Incorrect preparation timing')
      if(!(await page.locator('#trace-player-future').getAttribute('d')) ||
         !(await page.locator('#trace-traffic-past').getAttribute('d'))) throw Error('Missing lane-change traces')
      if((await page.locator('#shared-reading').textContent()).split('\n').length!==2) throw Error('Unexpected adjacent traffic')
      if(process.env.ROUTE_SCREENSHOTS && left) {
        await page.setViewportSize({width:1280,height:1040})
        await page.evaluate(()=>window.advanceFrame())
        await page.screenshot({path:'output/lane-change.png',scale:'css'})
        await page.setViewportSize({width:800,height:620})
      }
      if(await moment('settled-')<=started) throw Error('Lane change ended before starting')
      await compare(left?'left':'right')
      await click('primary')
      if (left) await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'2/2 suoritettu'}).waitFor()
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="10"]').textContent()).includes('Suoritettu')) throw Error('Completion did not persist')
    if (language !== 'fi') {
      const field=id=>page.locator('#'+id)
      const setLanguage=async lang=>{
        await field('startup').waitFor({state:'hidden'})
        await field('open-settings').click()
        await field('settings-language').selectOption(lang)
        await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
      }
      await click('solo-mode')
      await setLanguage(language)
      const copy=language==='sv' ? {
        car:'Bil i körfältet bredvid', reserved:'Du fortsatte rakt fram i busskörfältet', sign:'Höger körfält reserverat',
        zipper:'Du körde in när det var din tur', between:'Mellan bilarna i kön', rear:'Ambulansens bakre del passerade bilen',
        ambulance:'Du gav ambulansen plats', passed:'Ambulansen har passerat',
      } : {
        car:'Car in the adjacent lane', reserved:'You continued straight in the bus lane', sign:'Right lane reserved',
        zipper:'You merged in turn', between:'Between the two cars in the queue', rear:'Rear of the ambulance passed your car',
        ambulance:'You made room for the ambulance', passed:'Ambulance has passed',
      }
      await field('exercise').selectOption('koivula-bus-lane')
      if(await field('other-label').textContent()!==copy.car) throw Error('Wrong adjacent vehicle label')
      await drive(true,false,true)
      await click('review')
      await field('rule-events').getByRole('button',{name:new RegExp(copy.reserved)}).evaluate(node=>node.click())
      if(!(await field('timestamp').textContent()).includes(copy.sign)) throw Error('Missing bus-lane replay status')
      if(await moment('bus-active-')>=await moment('bus-after-')) throw Error('Incorrect bus lane boundaries')
      await compare('bus')
      await page.reload()
      await field('exercise').selectOption('koivula-zipper')
      if(await drive(true,true,false,true)!==copy.zipper) throw Error('Missing clean zipper result')
      await click('review')
      await field('timeline').evaluate(node=>{node.value=node.max;node.dispatchEvent(new Event('input'))})
      if(!(await field('timestamp').textContent()).includes(copy.between)) throw Error('Missing zipper replay position')
      await moment('zipper-')
      if(!(await field('trace-extra-future').getAttribute('d')) || (await field('shared-reading').textContent()).split('\n').length!==3)
        throw Error('Missing second zipper car')
      await compare('zipper')
      await page.reload()
      await field('exercise').selectOption('koivula-emergency-behind')
      if(await drive(false,true,false,false,true)!==copy.ambulance) throw Error('Missing clean ambulance result')
      await click('review')
      const at=await field('observations').locator('option').filter({hasText:copy.rear}).getAttribute('value')
      await field('observations').selectOption(at)
      if(!(await field('timestamp').textContent()).includes(copy.passed)) throw Error('Missing ambulance pass')
      await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
      await page.reload()
      await setLanguage(language==='sv' ? 'en' : 'sv')
      await click('open-history')
      await field('history-replay').waitFor()
      await click('history-replay')
      await field('replay-tools').waitFor()
      const marker=language==='sv' ? 'Rear of the ambulance passed your car' : 'Ambulansens bakre del passerade bilen'
      const saved=await field('observations').locator('option').filter({hasText:marker}).getAttribute('value')
      await field('observations').selectOption(saved)
      if(saved!==at || await field('timeline').inputValue()!==at) throw Error('Archived ambulance pass time changed')
      if(await moment('passed-')!==Number(saved) || !(await field('trace-extra-past').getAttribute('d'))) throw Error('Missing archived ambulance path')
      await page.setViewportSize({width:360,height:740})
      await compare('ambulance',language==='sv'?'en':'sv')
      return {lesson:10,language,busLane:true,zipper:true,ambulancePassTick:at,savedPassTick:saved}
    }
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-lane-change-left')
    await drive(true,true,false,false,false,false,93)
    await click('review')
    const near=page.locator('#rule-events').getByRole('button',{name:/Viereisen kaistan auto sivuutettiin läheltä/})
    await near.evaluate(node=>node.click())
    const detail=await near.locator('..').textContent()
    // Keyboard steering ramps up and limits lock at speed. Raw steering reaches 2 cm one tick earlier.
    const closest=await page.locator('#timeline').inputValue()
    if(closest!=='184' || !detail.includes('Väli oli 8 cm ja ajonopeus 29 km/h')) throw Error('Wrong adjacent-car frame or clearance at '+closest+' · '+detail)
    if(await near.locator('..').locator('time,a').count()) throw Error('Side clearance received a statutory limit')
    if(await moment('closest-')!==184 || !(await page.locator('#junction-phase').textContent()).includes('8 cm')) throw Error('Incorrect clearance marker')
    await compare('near')
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-lane-change-left')
    await drive(true,false)
    await click('review')
    if(await page.locator('#junction-checks span[data-moment^="missing-"]').count()<2) throw Error('Missing observations received timestamps')
    for(const title of ['Sivupeili jäi tarkistamatta','Katve jäi tarkistamatta']) {
      const row=page.locator('#rule-events li').filter({hasText:title})
      if(!(await row.textContent()).includes('5 sekunnin') ||
        !(await row.locator('a').textContent()).includes('35 § ja harjoituksen havainnointitavoite') ||
        await row.locator('time[datetime="2026-12-19"]').count()!==1) throw Error('Missing observation context for '+title)
    }
    await page.getByRole('button',{name:/Viereisen kaistan auto joutui jarruttamaan|Osuma viereisen kaistan autoon/}).first().evaluate(node => node.click())
    if (Number(await page.locator('#timeline').inputValue()) <= 0) throw Error('Missing conflict frame')
    for (const straight of [false,true]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-bus-lane')
      const title = await drive(true,!straight,straight)
      const expected = straight ? 'Asemakadun linja-autokaistan palaute' : 'Linja-autokaista huomioitu'
      if (title !== expected) throw Error(title+' '+await page.locator('#rule-events').textContent())
      await click('review')
      if (straight) {
        await page.getByRole('button',{name:/Ajoit suoraan linja-autokaistalla/}).first().evaluate(node => node.click())
        if (!(await page.locator('#timestamp').innerText()).includes('Oikea kaista varattu')) throw Error('Wrong restriction at replay event')
      }
      await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
      if (!(await page.locator('#timestamp').innerText()).includes('E10.1 ohitettu')) throw Error('Missing end sign on timeline')
    }
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-zipper')
    const result = await drive(true,true,false,true)
    if (result !== 'Liityit vuorollasi') throw Error(result+' '+await page.locator('#rule-events').textContent())
    await click('review')
    await page.locator('#timeline').evaluate(node => {node.value=node.max;node.dispatchEvent(new Event('input'))})
    if (!(await page.locator('#timestamp').innerText()).includes('Jonon autojen välissä')) throw Error('Missing zipper order on timeline')
    for (const straight of [false,true]) {
      await page.reload()
      await page.getByLabel('Valitse harjoitus').selectOption('koivula-emergency-behind')
      const title = await drive(false,!straight,straight,false,true)
      if (title !== (straight ? 'Hälytysajoneuvon väistämisen palaute' : 'Annoit ambulanssille tilaa')) throw Error(title+' '+await page.locator('#rule-events').textContent())
      await click('review')
      if (straight) {
        await page.locator('#rule-events').getByRole('button',{name:/Takaa lähestyvä ambulanssi joutui hidastamaan/}).evaluate(el=>el.click())
        if(await page.locator('#rule-events a').filter({hasText:'10 § 1 mom.'}).locator('..').locator('time[datetime="2026-12-19"]').count()<1)
          throw Error('Missing emergency vehicle reference')
        if (!(await page.locator('#timestamp').textContent()).includes('Ambulanssi jarruttaa')) throw Error('Missing ambulance braking frame')
      } else {
        const obs = page.locator('#observations')
        if (!(await obs.textContent()).includes('Taustapeili')) throw Error('Missing rear mirror observation')
        const clear = await obs.locator('option').filter({hasText:'Ambulanssin perä ohitti auton'}).getAttribute('value')
        await obs.selectOption(clear)
        if (await page.locator('#timeline').inputValue()!==clear || !(await page.locator('#timestamp').textContent()).includes('Ambulanssi ohitti')) throw Error('Wrong ambulance pass frame')
      }
    }
    await page.reload()
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-emergency-behind')
    await drive(false,false,false,false,true)
    await click('review')
    await page.locator('#rule-events').getByRole('button',{name:/Osuma viereisen kaistan autoon/}).evaluate(el=>el.click())
    const timeline = page.locator('#timeline')
    if (await timeline.inputValue() !== await timeline.getAttribute('max')) throw Error('Wrong adjacent-car collision frame')
    return {language,closest,clearanceCm:8,rearAmbulance:true,zipper:true,lesson:10,left:true,right:true,saved:true,replayedChecks:true,unsafeMerge:true,busLane:true}
  } finally { await context.close() }
}
