// Complete all eight guided residential drives using the cues visible to the learner.
async (root, {returningLearner,language:requested} = {}) => {
  const language = requested ?? await root.evaluate(() => new URL(location.href).searchParams.get('residentialLanguage') || 'fi')
  const copy = {
    fi: {junction:'Tarkista sivukadut', pedestrian:'suojatiehen', van:'pakettiauton etureunaan', stopped:'Pysähdys kirjattu',
      checked:'Molemmat suunnat tarkistettu', both:'vasemmalta ja oikealta', fromRight:'oikealta tulevaa autoa', last:'Viimeinen auto ohitti ajolinjasi',
      walking:'Jalankulkija lähestyy', onRoad:'Jalankulkija ylittää', pavement:'vastakkaisella jalkakäytävällä', passed:'Suojatie jäi taakse',
      ringLook:'Katso vasemmalle (←)', ringPassing:'Auto ajaa liittymäsi ohi', ringPassed:'Auto ohitti liittymäsi',
      approaching:'Pyöräilijä lähestyy', crossing:'Pyöräilijä ylittää', across:'Pyöräilijä ylitti',
      turn:'Tarkista oikea peili', right:'Ohjaa oikealle', left:'Ohjaa vasemmalle', yield:'molemmista suunnista',
      stop:'Keulasta viivaan', roundabout:'toisesta liittymästä', signal:'Ensimmäinen liittymä ohitettu', exit:'Suorista auto oikealle kaistalle', instructor:'Opettaja · Tunti'},
    sv: {junction:'Kontrollera sidogatorna', pedestrian:'till övergångsstället', van:'skåpbilens framkant', stopped:'Stoppet registrerat',
      checked:'Båda hållen kontrollerade', both:'från vänster och höger', fromRight:'bilen från höger', last:'Den sista bilen har passerat ditt körfält',
      walking:'En gående närmar sig', onRoad:'En gående korsar', pavement:'på gångbanan på andra sidan', passed:'Övergångsstället är bakom dig',
      ringLook:'Titta åt vänster (←)', ringPassing:'Bilen passerar din infart', ringPassed:'Bilen har passerat din infart',
      approaching:'Cyklisten närmar sig', crossing:'Cyklisten korsar', across:'Cyklisten har korsat',
      turn:'Kontrollera höger spegel', right:'Styr åt höger', left:'Styr åt vänster', yield:'från båda hållen',
      stop:'till linjen', roundabout:'den andra avfarten', signal:'passerat den första avfarten', exit:'Räta upp bilen i höger körfält', instructor:'Lärare · Lektion'},
    en: {junction:'Check both side streets', pedestrian:'bumper to the crossing', van:'front of the van', stopped:'Stop recorded',
      checked:'Both sides checked', both:'from the left and right', fromRight:'car from the right', last:'The last car has passed your lane',
      walking:'The pedestrian is approaching', onRoad:'The pedestrian is crossing', pavement:'on the far pavement', passed:'You have passed the crossing',
      ringLook:'Look left (←)', ringPassing:'The car is passing your entrance', ringPassed:'The car has passed your entrance',
      approaching:'The cyclist is approaching', crossing:'The cyclist is crossing', across:'The cyclist has crossed',
      turn:'Check your right mirror', right:'Steer right', left:'Steer left', yield:'from both directions',
      stop:'Your front bumper', roundabout:'the second exit', signal:'passed the first exit', exit:'Straighten up in the right lane', instructor:'Instructor · Lesson'},
  }[language]
  const feedback = {
    fi:{empty:'molemmat sivukadut',right:'Oikealta tullut auto',yield:'sopivassa välissä',stop:'Pysähdyit viivan kohdalle',
      pedestrian:'Jalankulkija pääsi',van:'Pysähdyit pakettiauton rinnalla',turn:'häiritsemättä pyöräilijää',roundabout:'toisesta liittymästä (Puistotie)',
      vanFault:'Pysähtynyt auto ohitettiin pysähtymättä',vanSection:'27 §, 2 mom.',
      stopFault:'Pysäytysviiva ylittyi pysähtymättä',stopSection:'Liite 3.2, B6',edition:'fi'},
    sv:{empty:'båda sidogatorna',right:'Bilen från höger',yield:'säker lucka',stop:'Du stannade vid stopplinjen',
      pedestrian:'Fotgängaren kunde',van:'Du stannade bredvid skåpbilen',turn:'utan att hindra cyklisten',roundabout:'andra avfarten mot Puistotie',
      vanFault:'Du körde förbi den stannade bilen utan att stanna',vanSection:'27 § 2 mom.',
      stopFault:'Stopplinjen passerades utan stopp',stopSection:'Bilaga 3.2, B6',edition:'sv'},
    en:{empty:'both side streets',right:'The car from the right',yield:'in a safe gap',stop:'You stopped at the line',
      pedestrian:'The pedestrian crossed',van:'You stopped beside the van',turn:'without obstructing the cyclist',roundabout:'second exit onto Puistotie',
      vanFault:'You passed the stopped vehicle without stopping',vanSection:'section 27, subsection 2',
      stopFault:'Stop line crossed without stopping',stopSection:'Annex 3.2, B6',edition:'fi'},
  }
  const ctx = returningLearner?.context() ?? await root.context().browser().newContext()
  try {
    if (!returningLearner) await ctx.addInitScript(() => {
      if (location.protocol === 'about:') return
      localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1, keys:{signalRight:'KeyY'}}))
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceFrame = () => {
        time += 1000/60 + 0.000001
        const work = pending
        pending = []
        work.forEach(fn => fn(time))
      }
    })
    const page = returningLearner ?? await ctx.newPage()
    if (!returningLearner) await page.goto(root.url())
    const click = id => page.locator('#'+id).evaluate(node => node.click())
    const ready = id => page.waitForFunction(id => !document.getElementById(id).disabled, id, {polling:25})
    if (returningLearner) {
      await page.locator('#lesson-picker').waitFor()
      if (await page.locator('#lesson').inputValue() !== '5') throw Error('Lesson 5 was not resumed')
      if (await page.locator('#lesson-language').inputValue() !== language) throw Error('New page lost the lesson language')
      await page.evaluate(()=>{window.advanceFrame=()=>window.examFrame(1000/60+0.000001)})
    } else {
      await page.waitForFunction(()=>!document.documentElement.dataset.startup &&
        !document.getElementById('guided-mode').hasAttribute('aria-busy'),null,{polling:25})
      await click('guided-mode')
      await page.locator('#lesson-language').selectOption(language)
      for (let n = 1; n <= 4; n++) {
        await click('skip-lesson')
        await page.waitForFunction(n => document.getElementById('lesson').value === String(n+1), n, {polling:25})
      }
    }
    async function checkMissedStop(task) {
      await page.evaluate(fault => {
        document.getElementById('primary').click()
        window.advanceFrame()
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
        let captioned = false
        for (let t=0;t<2000 && document.getElementById('review').hidden;t++) {
          window.advanceFrame()
          captioned ||= document.getElementById('instructor-remark').textContent.includes(fault)
        }
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
        if (!captioned) throw Error('Missing live correction for '+fault)
      }, feedback[language][task+'Fault'])
      let recordedTick, grades
      for (const locale of ['fi','sv','en']) {
        await page.locator('#lesson-language').selectOption(locale)
        const copy = feedback[locale]
        const fault = copy[task+'Fault']
        const event = page.locator('#rule-events li').filter({hasText:fault})
        const source = event.locator('a')
        const nextGrades = await page.locator('#area-grades strong').allTextContents()
        if (await source.getAttribute('hreflang') !== copy.edition || !(await source.textContent()).includes(copy[task+'Section']) ||
            !await event.locator('time').getAttribute('datetime') || (grades && grades.join() !== nextGrades.join())) throw Error('Wrong '+task+' assessment in '+locale)
        grades = nextGrades
        await click('review')
        await event.getByRole('button',{name:new RegExp(fault)}).evaluate(node => node.click())
        const tick = Number(await page.locator('#timeline').inputValue())
        if (!tick || (recordedTick !== undefined && recordedTick !== tick)) throw Error(task+' replay position changed with language')
        recordedTick = tick
        await click('primary')
      }
      await page.locator('#lesson-language').selectOption(language)
    }
    const tasks = ['empty','right','pedestrian','van','turn','yield','stop','roundabout']
    for (const task of tasks) {
      await ready('primary')
      if (task === 'stop' || task === 'van') await checkMissedStop(task)
      await page.evaluate(({task, copy, language, indicator}) => {
        const get = id => document.getElementById(id)
        const keys = new Set(), seen = new Set()
        const hold = (code, down) => {
          if (keys.has(code) === down) return
          if (down) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        if (!get('instructor-remark').textContent.includes(copy.instructor) || get('control-note').lang !== language) throw Error('Wrong cockpit language for '+task)
        const required = {empty:['junction','checked'],right:['junction','fromRight','last'],
          pedestrian:['pedestrian','walking','onRoad','pavement','passed'],
          van:['van','stopped','onRoad','pavement','passed'],
          turn:['turn','approaching','crossing','across','right'],yield:['yield','junction','both','fromRight','last'],
          stop:['stop','stopped','junction','last'],roundabout:['roundabout','ringLook','ringPassing','ringPassed','signal','exit']}[task]
        const junction = required.includes('junction')
        const resume = {empty:'checked',right:'last',yield:'last',stop:'last',pedestrian:'pavement',van:'pavement',turn:'across',roundabout:'ringPassed'}[task]
        let braking = false, signalled = false
        const tip = get('bend-speed')
        const bend = task === 'turn' || task === 'roundabout'
        if (bend !== !tip.hidden || (bend && (tip.lang !== language || !tip.offsetWidth)))
          throw Error('Wrong initial practice speed display for '+task)
        let cleared = false
        for (let tick = 0; tick < 2000 && get('review').hidden; tick++) {
          const cue = get('description').textContent
          if (get('description').lang !== language) throw Error('Wrong live cue language for '+task)
          for (const name of required) if (cue.includes(copy[name])) seen.add(name)
          if (task === 'turn' && cue.includes(copy.turn) && cue.includes('('+indicator+')')) throw Error('Signal requested before mirror check')
          if (task === 'roundabout' && cue.includes(copy.signal) && !cue.includes('('+indicator+')')) throw Error('Wrong exit signal')
          const waiting = !seen.has(resume)
          if (task === 'stop' && cue.includes(copy.stop) && /\b2 m\b/.test(cue)) braking = true
          if (task === 'van' && cue.includes(copy.van) && /\b5 m\b/.test(cue)) braking = true
          hold('ArrowDown', waiting && (braking || (task !== 'stop' && task !== 'van')))
          // Read the same advice and speedometer as the learner.
          const target = junction || task==='pedestrian' || task==='van' || (task==='roundabout' && tip.hidden) ? Number(get('speed-limit').textContent)-2 :
            tip.hidden ? Infinity : Number(tip.textContent.match(/(\d+) km\/h/)?.[1])
          if (!tip.hidden && !(target > 0)) throw Error('Missing speed in '+tip.textContent)
          if (bend && tip.hidden) cleared = true
          hold('ArrowUp', !waiting && Number(get('speed').textContent) < target)
          const pedestrian = task === 'pedestrian' || task === 'van'
          hold('ArrowLeft', pedestrian ? tick < 15 : cue.includes('←'))
          hold('ArrowRight', pedestrian ? tick >= 20 && tick < 40 : junction && !cue.includes('←') && cue.includes('→'))
          if (task === 'turn' || task === 'roundabout') {
            hold('KeyD', cue.startsWith(copy.right))
            hold('KeyA', cue.startsWith(copy.left))
            const mirror = task === 'turn' && cue.includes(copy.turn)
            const shoulder = task === 'turn' && !mirror && cue.includes('(E)')
            const signal = task === 'turn' ? !mirror && !shoulder && cue.includes('('+indicator+')') : !signalled && cue.includes(copy.signal)
            if (signal && signalled) throw Error('Already signalled right')
            hold('Key'+indicator, signal)
            if (signal) signalled = true
            hold('Digit3', mirror)
            hold('KeyE', shoulder)
          }
          window.advanceFrame()
        }
        for (const code of keys) hold(code,false)
        if (task === 'turn' && !signalled) throw Error('Missing turn signal prompt for '+indicator)
        if (!tip.hidden || bend && !cleared) throw Error('Practice speed did not clear on exit from '+task)
        if (seen.size !== required.length || get('review').hidden || get('continue-lesson').hidden)
          throw Error(task+' '+[...seen].join(',')+' '+get('title').textContent+' '+get('feedback-body').textContent+' '+get('rule-events').textContent)
      }, {task,copy,language,indicator:returningLearner?'X':'Y'})
      const body = await page.locator('#feedback-body').textContent()
      if (!body.includes(feedback[language][task]) || await page.locator('#feedback').getAttribute('lang') !== language ||
          await page.locator('#source').getAttribute('hreflang') !== feedback[language].edition) throw Error('Wrong '+task+' feedback in '+language+' · '+body)
      if (returningLearner && task === 'roundabout') {
        if (!await page.locator('#lesson-exam').isVisible()) throw Error('Missing short exam after lesson 8')
        await click('lesson-exam')
        if (!await page.locator('#exam-briefing').isVisible() || await page.locator('#exam-format').inputValue() !== 'short' ||
            await page.locator('#exam-readiness-hint').isVisible()) throw Error('Incorrect short exam briefing')
        if (await page.locator('#exam-briefing').getAttribute('lang') !== language) throw Error('Exam briefing language changed')
        return {language,completed:tasks,briefing:'short'}
      }
      await click('continue-lesson')
    }
    if (await page.locator('#lesson').inputValue() !== '9') throw Error('Residential lessons did not advance to lesson 9')
    return {language, completed:tasks, missedStopReplay:['van','stop']}
  } finally { if (!returningLearner) await ctx.close() }
}
