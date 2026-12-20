// Playwright CLI. Advance only the animation clock; the normal UI, inputs,
// simulation, renderer, assessment and replay all run in the production page.
async (page, {prepare, completeLessons, language='fi'} = {}) => {
  const copy = {
    fi:{bay:'Varikon pysäytysruutu',reflect:'Arvioi oma ajosi',passed:'Koeajo hyväksytty',history:'Edistyminen',close:'Sulje',
      area:'Oman toiminnan hallinta',practice:'Harjoittele · Ajoasento ja lähtötarkastus',reached:'Tavoite saavutettu',
      failed:'Koeajo hylätty',contact:'Osuma jalankulkijaan'},
    sv:{bay:'Stopprutan vid depån',reflect:'Bedöm din egen körning',passed:'Godkänt körprov',history:'Framsteg',close:'Stäng',
      area:'Kontroll över det egna agerandet',practice:'Öva · Körställning och kontroll före start',reached:'Målet uppnått',
      failed:'Underkänt körprov',contact:'Kollision med fotgängaren'},
    en:{bay:'Depot stopping bay',reflect:'Assess your driving',passed:'Driving test passed',history:'Progress',close:'Close',
      area:'Managing your own actions',practice:'Practise · Driving position and pre-drive checks',reached:'Target reached',
      failed:'Driving test failed',contact:'Collision with the pedestrian'},
  }[language]
  const context = await page.context().browser().newContext({viewport:{width:1280,height:720}})
  try {
    await prepare?.(context)
    await context.addInitScript(() => {
      const getRandomValues=crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1 ? array.fill(0) : getRandomValues(array)
      window.checkTyres=()=>{
        for(const action of ['inspect-component','approve-component']) {
          document.querySelector('[data-cabin="'+action+'"]').click();window.examFrame()
        }
      }
      let pending = [], time = 100
      window.requestAnimationFrame = fn => { pending.push(fn); return pending.length }
      window.waitForCourse = async () => {
        const deadline = Date.now() + 15000
        while (document.getElementById('primary').disabled) {
          if (Date.now() > deadline) throw new Error('Course collision engine failed to load')
          await new Promise(resolve => setTimeout(resolve, 10))
        }
      }
      window.examFrame = (milliseconds = 145) => {
        time += milliseconds
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const learner = await context.newPage()
    const clips = []
    learner.on('response', response => {
      const match = response.url().match(/\/assets\/([a-z]+)-[\w-]+\.mp3$/)
      if (match && response.ok()) clips.push(match[1])
    })
    await learner.goto(page.url())
    await completeLessons?.(learner)
    const drive = (omitMirror=false) => learner.evaluate(async ({omitMirror,language,copy}) => {
      const byId = id => document.getElementById(id)
      const frame = () => window.examFrame()
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
      const tap = code => { key(code,true); frame(); key(code,false) }
      const click = id => { byId(id).click(); frame() }
      frame()
      if (byId('exam-briefing').hidden) click('exam-mode')
      const itinerary = byId('exam-itinerary')
      itinerary.querySelector('summary').click()
      const stops = [...itinerary.querySelectorAll('li')].map(row => row.textContent)
      const streetsOnRoute=['Koivukatu','Lehmustie','Koulukatu','Puistotie','Rantatie','Varikkokatu',copy.bay]
      const route=[0,1.31,2.74,4.02,5.32,6.76,7.68].map((km,i)=>streetsOnRoute[i]+' · '+km.toLocaleString(language)+' km')
      if (!itinerary.open || itinerary.hidden || itinerary.lang!==language || stops.join('|') !== route.join('|'))
        throw new Error('Exam itinerary: ' + stops.join(', '))
      click('primary')
      if (!itinerary.hidden) throw new Error('Route preview still visible during inspection')
      for (const action of ['door','seat-middle','belt']) {
        document.querySelector('[data-cabin="'+action+'"]').click(); frame()
      }
      for (const code of omitMirror ? ['Digit1','Digit2'] : ['Digit1','Digit2','Digit3']) tap(code)
      window.checkTyres()
      document.querySelector('[data-cabin="finish"]').click(); frame()
      await window.waitForCourse()
      click('primary')
      const streets = new Set()
      const crosswalks = [35,1850,4890], lines = [2410,6460]
      const activated = new Map(), waited = new Map()
      let parkingFrames = 0, gas = false, brake = false
      function pedals(up,down) {
        if (up !== gas) {key('ArrowUp',up); gas = up}
        if (down !== brake) {key('ArrowDown',down); brake = down}
      }
      for (let i=0; i<8800 && byId('self-assessment').hidden; i++) {
        const d = Number(byId('trip').textContent.replace(/\D/g,''))
        const speed = Number(byId('speed').textContent)/3.6
        streets.add(byId('place').textContent)
        if(!byId('vehicle-exit').hidden){
          pedals(false,false)
          const cabin=action=>{document.querySelector('[data-cabin="'+action+'"]').click();frame()}
          cabin('parking-brake');cabin('stop-engine')
          key('Digit1',true)
          for(let wait=0;wait<45;wait++) frame()
          key('Digit1',false);tap('KeyQ')
          cabin('open-driver-door');cabin('leave-vehicle')
        } else if (!byId('gear').hidden) {
          if (parkingFrames === 0) { gas = brake = false; tap('Digit2'); tap('KeyE') }
          parkingFrames++
          if (byId('gear').textContent === 'D') {
            pedals(false,true); tap('Digit6')
          } else if (d <= 7664 && speed === 0) {
            pedals(false,true); tap('Digit5')
          } else pedals(d > 7664 && speed < 1.8, d <= 7664)
        } else {
          const limit = Number(byId('speed-limit').textContent)
          let target = (limit-2)/3.6
          if ((d > 2690 && d < 2740) || (d > 6710 && d < 6760)) target = 7.7
          if (Math.abs(d-3140) < 50) target = 4.8
          const stops = [7680]
          for (const at of crosswalks) {
            if (d >= at-31 && !activated.has(at)) activated.set(at,i)
            if (!activated.has(at) || i-activated.get(at) < 47) stops.push(at-8)
          }
          for (const at of lines) {
            if (d >= at-4 && speed === 0) waited.set(at,(waited.get(at) || 0)+1)
            if ((waited.get(at) || 0)<12) stops.push(at-3)
          }
          for (const stop of stops) if (stop >= d-3) {
            target = Math.min(target, stop <= d ? 0 : Math.sqrt(3*(stop-d)))
          }
          pedals(speed < target, target === 0 || speed > target+0.12)
        }
        frame()
        if (i%80 === 0) await new Promise(resolve => setTimeout(resolve,0))
      }
      if (byId('title').textContent !== copy.reflect || !byId('exam-report').hidden)
        throw new Error('Expected '+copy.reflect+' before the result, got '+byId('title').textContent)
      for (const select of byId('self-assessment').querySelectorAll('select')) select.value = '1'
      byId('self-assessment').requestSubmit()
      const grades = Array.from(byId('exam-grades').rows, row => [row.cells[1].textContent, row.cells[2].textContent])
      return { title: byId('title').textContent, duration: byId('description').textContent,
        grades, report: byId('exam-runs').textContent,
        streets: [...streets], parkingFrames, distance: byId('trip').textContent }
    },{omitMirror,language,copy})
    const clickButton = name => learner.getByRole('button', { name, exact: true }).evaluate(button => button.click())
    if (await page.evaluate(() => new URL(location.href).searchParams.has('recommendation'))) {
      await learner.locator('#startup').waitFor({state:'hidden'})
      if (language !== 'fi') {
        await learner.locator('#open-settings').evaluate(button=>button.click())
        await learner.locator('#settings-language').selectOption(language)
        await learner.locator('#settings form[method=dialog] button').evaluate(button=>button.click())
      }
      const run = await drive(true)
      if (run.title !== copy.passed || run.grades[3][1] !== '3') throw Error(JSON.stringify(run.grades))
      for (const origin of ['exam-next-practice','history-exam-next-practice']) {
        if (origin.startsWith('history')) {
          await learner.reload()
          await learner.locator('#startup').waitFor({state:'hidden'})
          await clickButton(copy.history)
        }
        const next = learner.locator('#'+origin)
        await next.filter({hasText:copy.area+' · 3/5'}).waitFor()
        await next.getByRole('button',{name:copy.practice,exact:true}).evaluate(node=>node.click())
        if (await learner.locator('#exercise').inputValue() !== 'course-inspection') throw Error('Wrong practice after a missed mirror check')
        if (await learner.locator('#exam-mode').getAttribute('aria-pressed') === 'true') throw Error('Still in exam mode')
      }
      return {passed:true,grade:3,practice:'course-inspection',live:true,history:true}
    }
    let run
    for (let count = 1; count <= 3; count++) {
      await learner.locator('#startup').waitFor({ state: 'hidden' })
      run = await drive()
      if (run.title !== copy.passed ||
          run.streets.join() !== 'Koivukatu,Lehmustie,Koulukatu,Puistotie,Rantatie,Varikkokatu' ||
          !run.parkingFrames || run.grades.length !== 4 ||
          run.grades.some(([own, game]) => own !== '1' || game !== '5')) throw Error(JSON.stringify(run))
      await clickButton(copy.history)
      await learner.locator('#exam-readiness').filter({ hasText: count + '/3' }).waitFor()
      if (await learner.locator('#history-exam option').count() !== count) throw new Error('Exam history count mismatch')
      await clickButton(copy.close)
      if (completeLessons) {
        const {ticks,replay} = await replayEnd('#exam-runs > li:last-child > button')
        return {result:run.title,streets:run.streets,ticks,replay}
      }
      if (count < 3) await learner.reload()
    }
    async function replayEnd(button) {
      await learner.locator(button).evaluate(el=>el.click())
      await learner.locator('#timeline').waitFor()
      return learner.evaluate(language => {
        const timeline = document.getElementById('timeline')
        const ticks = Number(timeline.max)
        if (!(ticks >= 15*60*60)) throw Error('Expected at least 15 minutes of driving at 60 ticks/s')
        timeline.value = timeline.max
        timeline.dispatchEvent(new Event('input'))
        window.examFrame()
        const replay = document.getElementById('timestamp').textContent
        const decimal = value => value.toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})
        const tenths = Math.round(ticks/6)
        const end = Math.floor(tenths/600)+':'+decimal(tenths%600/10).padStart(4,'0')
        if (timeline.value !== timeline.max || replay !== end+' / '+end+' · '+decimal(0)+' km/h')
          throw Error('Unexpected replay end at tick '+ticks+': '+replay)
        return {ticks,replay}
      },language)
    }
    const {ticks,replay} = await replayEnd('#exam-runs > li:last-child > button')
    const expected = ['start','lehmustie','koulukatu','puistotie','rantatie','varikkokatu','arrival','parking']
    if (clips.join() !== [...expected, ...expected, ...expected].join()) throw new Error('Route audio responses: ' + clips.join())
    await learner.reload()
    await learner.locator('#startup').waitFor({ state: 'hidden' })
    await clickButton(copy.history)
    await learner.locator('#exam-readiness').filter({ hasText: '3/3 · '+copy.reached }).waitFor()
    const saved = await replayEnd('#saved-exam-run-1')
    if (saved.ticks !== ticks || saved.replay !== replay) throw Error('Saved replay changed after reload')
    await learner.locator('#primary').evaluate(el=>el.click())
    await learner.locator('#exam-readiness').waitFor()
    await clickButton(copy.close)
    await learner.evaluate(async () => {
      const byId = id => document.getElementById(id)
      window.examFrame()
      byId('exam-mode').click(); byId('primary').click(); window.examFrame()
      window.checkTyres()
      document.querySelector('[data-cabin="finish"]').click(); window.examFrame()
      await window.waitForCourse()
      byId('primary').click(); window.examFrame()
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }))
      for (let i = 0; i < 200 && byId('self-assessment').hidden; i++) window.examFrame()
      if (byId('self-assessment').hidden) throw new Error('Expected interrupted exam')
      for (const select of byId('self-assessment').querySelectorAll('select')) select.value = '5'
      byId('self-assessment').requestSubmit()
    })
    if (await learner.locator('#title').textContent() !== copy.failed)
      throw Error('Expected failed exam after pedestrian collision')
    const contact = learner.locator('#exam-runs button').filter({hasText:copy.contact})
    const incident = await contact.innerText()
    const summary = await learner.locator('#description').innerText()
    await clickButton(copy.history)
    await learner.locator('#exam-readiness').filter({ hasText: '0/3' }).waitFor()
    // Reopen the interrupted attempt from storage, without relying on the live report.
    await learner.locator('#exam-save-status').waitFor({state:'hidden'})
    await learner.reload()
    await learner.locator('#startup').waitFor({state:'hidden'})
    await clickButton(copy.history)
    await learner.locator('#exam-readiness').filter({ hasText: '0/3' }).waitFor()
    if (await learner.locator('#history-exam option').count() !== 4) throw new Error('Failed exam not recorded')
    const savedContact = learner.locator('#history-exam-runs button').filter({hasText:copy.contact})
    if (await savedContact.innerText() !== incident || await learner.locator('#history-exam-summary').innerText() !== summary)
      throw Error('The saved interruption differs from the original report')
    await savedContact.evaluate(button=>button.click())
    const timeline = learner.locator('#timeline')
    await timeline.waitFor()
    const collisionTick = Number(await timeline.inputValue())
    const seconds = (collisionTick/60).toLocaleString(language,{minimumFractionDigits:1,maximumFractionDigits:1})
    if (collisionTick <= 0 || collisionTick !== Number(await timeline.getAttribute('max')) || !incident.startsWith(seconds+' s · '))
      throw Error('Interrupted replay opened at the wrong time: '+collisionTick+' '+incident)
    return { ...run, replay, savedTicks:ticks, persistedStreak: 3, afterInterruption: 0, incident, collisionTick }
  } finally { await context.close() }
}
