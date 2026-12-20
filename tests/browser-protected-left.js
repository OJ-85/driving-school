async root => {
  const language = await root.evaluate(() => new URL(location.href).searchParams.get('cityLanguage') || 'fi')
  const labels = {
    fi:{left:'Ohjaa vasemmalle',right:'Ohjaa oikealle',arrow:'Vasen nuolivalo',light:'Oma opastin',red:'Punainen',green:'Vihreä',amber:'Keltainen',line:'Pysäytysviivaan',past:'Pysäytysviiva ohitettu',done:'suoritettu'},
    sv:{left:'Styr åt vänster',right:'Styr åt höger',arrow:'Vänster pilsignal',light:'Din trafiksignal',red:'Rött',green:'Grönt',amber:'Gult',line:'till stopplinjen',past:'passerat stopplinjen',done:'genomförd'},
    en:{left:'Steer left',right:'Steer right',arrow:'Left-turn arrow',light:'Your traffic light',red:'Red',green:'Green',amber:'Amber',line:'to the stop line',past:'passed the stop line',done:'completed'},
  }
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
    const ready = () => page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
    const guided = async () => {
      await page.waitForFunction(()=>!document.documentElement.dataset.startup &&
        !document.getElementById('guided-mode').hasAttribute('aria-busy'),null,{polling:25})
      await click('guided-mode')
    }
    await page.goto(root.url())
    await guided()
    await page.locator('#lesson-language').waitFor()
    for (let n=1; n<=8; n++) {
      await page.locator('#lesson-skip summary').evaluate(node => node.click())
      await click('skip-lesson')
      await page.waitForFunction(number => document.getElementById('lesson').value === String(number+1),n,{polling:25,timeout:5000}).catch(()=>{throw Error('Did not advance from lesson '+n)})
    }
    await page.locator('#lesson-language').selectOption(language)
    async function drive(kind, clean = true, locale = language) {
      await ready()
      return page.evaluate(({kind,clean,copy,locale}) => {
        const get = id => document.getElementById(id)
        const keys = new Set()
        const hold = (code,on) => {
          if (keys.has(code) === on) return
          if (on) keys.add(code)
          else keys.delete(code)
          window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
        }
        get('primary').click()
        window.advanceFrame()
        const wait = !clean ? 0 : kind === 'red' ? 14*60 : kind === 'amber' ? 22*60 : 9*60
        if (clean && get('instructor-remark').lang !== locale) throw Error('Wrong opening language')
        let red = false, green = false, amber = false, line = false, passed = false
        for (let tick=0; tick<2000 && get('review').hidden; tick++) {
          const cue = get('description').textContent
          const signal = kind === 'turn' ? copy.arrow : copy.light
          red ||= cue.includes(signal+' · '+copy.red)
          green ||= cue.includes(signal+' · '+copy.green)
          amber ||= cue.includes(signal+' · '+copy.amber)
          line ||= cue.includes(copy.line)
          passed ||= cue.includes(copy.past)
          hold('ArrowDown',tick<wait)
          hold('ArrowUp',tick>=wait && (!clean || Number(get('speed').textContent)<(kind==='turn'?14:28)))
          if (kind === 'turn') {
            hold('KeyZ', tick === 2)
            hold('Digit1', tick === 5)
            hold('KeyQ', tick === 10)
            hold('KeyA', cue.startsWith(copy.left))
            hold('KeyD', cue.startsWith(copy.right))
          }
          window.advanceFrame()
        }
        for (const code of keys) hold(code,false)
        if (get('review').hidden || !line || (clean && (!green || (kind !== 'turn' && !passed))) || (kind === 'amber' ? !amber : !red)) throw Error('Missing stop line or signal state for '+kind)
        return get('title').textContent
      },{kind,clean,copy:labels[locale],locale})
    }
    await drive('red',false)
    let faultTick, grades
    for (const locale of ['fi','sv','en']) {
      const expected = {
        fi: ['Pysäytysviiva ylittyi punaisella','74 § ja liite 2, kohta 1','fi'],
        sv: ['Stopplinjen passerades vid rött ljus','74 § och bilaga 2, punkt 1','sv'],
        en: ['Stop line crossed on red','section 74 and Annex 2, point 1','fi'],
      }[locale]
      await page.locator('#lesson-language').selectOption(locale)
      const event = page.locator('#rule-events li').filter({hasText:expected[0]})
      const link = event.locator('a')
      if (!(await link.textContent()).includes(expected[1]) || await link.getAttribute('hreflang') !== expected[2]) throw Error('Wrong red-light reference in '+locale)
      const next = await page.locator('#area-grades strong').allTextContents()
      if (grades && grades.join() !== next.join()) throw Error('Red-light grades changed with language')
      grades = next
      await click('review')
      await event.getByRole('button',{name:new RegExp(expected[0])}).evaluate(node => node.click())
      const tick = Number(await page.locator('#timeline').inputValue())
      if (!tick || (faultTick !== undefined && tick !== faultTick) ||
          !(await page.locator('#timestamp').textContent()).includes(labels[locale].light+' · '+labels[locale].red)) throw Error('Wrong replay signal at '+tick)
      faultTick = tick
      await click('primary')
    }
    await page.locator('#lesson-language').selectOption(language)
    for (const task of ['red','amber','turn']) {
      const result = await drive(task)
      const expected = task === 'turn'
        ? {fi:'Noudatit vasemman käännöksen',sv:'Du följde vänsterpilsignalen',en:'You followed the left-turn arrow'}
        : {fi:'Noudatit oman ajosuuntasi',sv:'Du följde signalen',en:'You followed the signal'}
      if (!result.includes(labels[language].done) || !(await page.locator('#feedback-body').textContent()).includes(expected[language])) throw Error(result)
      if (task !== 'turn') await click('continue-lesson')
    }
    await page.locator('#lesson-language').selectOption('fi')
    await page.locator('#lesson-progress').filter({hasText:'3/3 suoritettu'}).waitFor()
    await page.reload()
    await guided()
    if (!(await page.locator('#lesson option[value="9"]').textContent()).includes('Suoritettu')) throw Error('Lesson completion lost')
    await click('solo-mode')
    await page.getByLabel('Valitse harjoitus').selectOption('koivula-protected-left')
    await drive('turn',false,'fi')
    await click('review')
    await page.locator('#rule-events').getByRole('button',{name:/Pysäytysviiva ylittyi punaisella/}).evaluate(node => node.click())
    if (!(await page.locator('#timestamp').textContent()).includes('Vasen nuolivalo · Punainen')) throw Error('Wrong replay light')
    return {lesson:9, language, cleanDrives:3, completionPersisted:true, redArrowReplay:true}
  } finally { await context.close() }
}
