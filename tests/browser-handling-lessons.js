// Follow the learner-visible cues and complete the closed-course lessons in order.
async (page, {profile,language:requested} = {}) => {
  const language = requested ?? await page.evaluate(() => new URL(location.href).searchParams.get('handlingLanguage') || 'fi')
  const remapMirror = !profile && language !== 'fi'
  const expected = {
    fi: {door:'Sulje ovi', closed:'Ovi suljettu', belt:'Kiinnitä vyö', fastened:'Vyö kiinnitetty', high:'Korkea', finish:'Päätä tarkastus',
      mirrors:['Vasen sivupeili','Taustapeili','Oikea sivupeili'], complete:'Kaikki kolme peiliä tarkistettu.', shoulder:'Oikean olan yli',
      seatCue:'Tarkista peilit istuimen säädön jälkeen', opening:'Opettaja · Tunti 1', space:'Välilyönti',
      stop:/keskelle [01] m/, brakeNow:'Jarruta nyt'},
    sv: {door:'Stäng dörren', closed:'Dörren stängd', belt:'Spänn fast bältet', fastened:'Bältet fastspänt', high:'Hög', finish:'Avsluta kontrollen',
      mirrors:['Vänster sidospegel','Innerbackspegel','Höger sidospegel'], complete:'Alla tre speglar kontrollerade.', shoulder:'Över höger axel',
      seatCue:'Kontrollera sedan speglarna', opening:'Lärare · Lektion 1', space:'Mellanslag',
      stop:/\b[01] m till rutans mitt/, brakeNow:'Bromsa nu'},
    en: {door:'Close the door', closed:'Door closed', belt:'Fasten seat belt', fastened:'Seat belt fastened', high:'High', finish:'Finish inspection',
      mirrors:['Left side mirror','Interior mirror','Right side mirror'], complete:'All three mirrors checked.', shoulder:'Over the right shoulder',
      seatCue:'Then check the mirrors', opening:'Instructor · Lesson 1', space:'Space',
      stop:/\b[01] m to the centre/, brakeNow:'Brake now'},
  }[language]
  const results = {
    fi:{missing:'ovi, istuin, turvavyö, peilit',fault:'Lähtötarkastus jäi kesken',area:'Oman toiminnan hallinta',tip:'Tarkista ennen lähtöä vielä',retry:'Harjoittele ennen virhettä',success:'Tavoite saavutettu',strength:'Vahvuus'},
    sv:{missing:'dörr, säte, bilbälte, speglar',fault:'Kontrollen före start blev ofullständig',area:'Kontroll över det egna agerandet',tip:'Kontrollera även följande före start',retry:'Öva från tiden före felet',success:'Målet uppnått',strength:'Styrka'},
    en:{missing:'door, seat, seat belt, mirrors',fault:'Pre-drive inspection incomplete',area:'Managing your own actions',tip:'Before moving off, check',retry:'Practise from before the error',success:'Objective achieved',strength:'Strength'},
  }
  const context = profile ?? await page.context().browser().newContext()
  const learner = await context.newPage()
  learner.setDefaultTimeout(20000)
  try {
    if (remapMirror) await context.addInitScript(() => {
      if (location.protocol === 'about:') return
      localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1, keys:{'mirror-left':'Space'}}))
    })
    await learner.goto(page.url())
    const button = name => learner.getByRole('button', { name, exact: true })
    const cue = learner.locator('#description')
    const gear = learner.locator('#gear')
    const keyboard = learner.keyboard
    const start = () => learner.locator('#primary').click()
    const next = async n => {
      await learner.locator('#feedback-title').filter({hasText:results[language].success}).waitFor()
      await learner.locator('#area-grades').filter({hasText:results[language].strength}).waitFor()
      await learner.locator('#continue-lesson').click()
      if (await learner.locator('#lesson').inputValue() !== String(n)) throw Error('Wrong lesson after completing ' + (n-1))
    }
    const selectGear = async (key, value) => {
      await keyboard.down('ArrowDown')
      await keyboard.press(key)
      await gear.filter({ hasText: value }).waitFor()
      await keyboard.up('ArrowDown')
    }
    const look = async (key, label) => {
      await keyboard.down(key)
      await learner.locator('#gaze').filter({ hasText: label }).waitFor()
      await keyboard.up(key)
    }
    if (profile) await button('Aloita tehtävä').waitFor()
    else await button('Opetuspolku').click()
    await learner.locator('#lesson-language').selectOption(language)
    await start()
    await cue.filter({hasText:expected.seatCue}).waitFor()
    await learner.locator('#instructor-remark').filter({hasText:expected.opening}).waitFor()
    await button(expected.finish).click()
    for (const locale of ['fi','sv','en',language]) {
      const copy = results[locale]
      await learner.locator('#lesson-language').selectOption(locale)
      await learner.locator('#feedback[lang="'+locale+'"] #feedback-body').filter({hasText:copy.missing}).waitFor()
      await learner.locator('#area-grades dt').filter({hasText:copy.area}).filter({hasText:'3/5'}).waitFor()
      await learner.locator('#rule-events').filter({hasText:copy.fault}).waitFor()
      await learner.locator('#improvement').filter({hasText:copy.tip}).waitFor()
      // The retry action already covers the current exercise.
      await learner.locator('#suggested-practice').waitFor({state:'hidden'})
      await learner.locator('#rule-events button').filter({hasText:copy.retry}).waitFor()
    }
    await learner.locator('#review').click()
    await learner.locator('#rule-events button').filter({hasText:results[language].fault}).click()
    if (Number(await learner.locator('#timeline').inputValue()) <= 0) throw Error('Replay lost the inspection event')
    await button(results[language].retry).click()
    await learner.locator('#description').filter({hasText:results[language].fault}).waitFor()
    await learner.locator('#primary').click()
    const inspect = async () => {
      await button(expected.door).click()
      await learner.getByRole('button', {name:expected.closed, pressed:true}).waitFor()
      await button(expected.high).click()
      await button(expected.belt).click()
      await learner.getByRole('button', {name:expected.fastened, pressed:true}).waitFor()
      if (remapMirror) await learner.locator('#cabin-mirrors').filter({hasText:expected.space}).waitFor()
      await look(remapMirror ? 'Space' : '1', expected.mirrors[0])
      await look('2', expected.mirrors[1])
      await look('3', expected.mirrors[2])
      await learner.locator('#cabin-mirrors').filter({hasText:expected.complete}).waitFor()
      await button(expected.finish).click()
    }
    // A checkpoint retry is practice only. Complete a fresh attempt for lesson credit.
    await inspect()
    await learner.locator('#feedback-title').filter({hasText:results[language].success}).waitFor()
    if (await learner.locator('#continue-lesson').isVisible()) throw Error('A checkpoint retry advanced the lesson')
    await start()
    await inspect()
    await learner.locator('#review').click()
    const observations=learner.locator('#observations')
    await observations.selectOption(await observations.locator('option').filter({hasText:expected.complete}).getAttribute('value'))
    await learner.getByRole('button', { name: expected.high, pressed: true }).waitFor()
    await learner.locator('#primary').click()
    await next(2)
    await start()
    await selectGear('8', 'D')
    // Read the same speedometer and distance cues as the learner. Sample every frame
    // so browser automation latency cannot carry the car past the stopping point.
    const forwardDrive = () => learner.evaluate(async stopPattern => {
      const stopAtBay = new RegExp(stopPattern)
      const held = new Set()
      const hold = (code, down) => {
        if (held.has(code) === down) return
        if (down) held.add(code)
        else held.delete(code)
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles:true}))
      }
      const deadline = performance.now() + 45000
      try {
        while (document.getElementById('review').hidden && performance.now() < deadline) {
          const guide = document.getElementById('description').textContent
          const brake = stopAtBay.test(guide)
          const speed = Number(document.getElementById('speed').textContent)
          hold('KeyA',guide.includes('(A)'))
          hold('KeyD',guide.includes('(D)'))
          hold('ArrowUp',!brake && speed < 9)
          hold('ArrowDown',brake)
          await new Promise(resolve => requestAnimationFrame(resolve))
        }
      } finally { for (const code of held) hold(code,false) }
      if (document.getElementById('continue-lesson').hidden) throw Error('Could not complete the forward drive: '+document.getElementById('description').textContent)
    }, expected.stop.source)
    await forwardDrive()
    await next(3)
    await start()
    await selectGear('8', 'D')
    await forwardDrive()
    await next(4)
    await start()
    await look('2', expected.mirrors[1])
    await look('e', expected.shoulder)
    await selectGear('6', 'R')
    await keyboard.down('ArrowUp')
    await cue.filter({ hasText: expected.brakeNow }).waitFor()
    await keyboard.up('ArrowUp')
    await keyboard.down('ArrowDown')
    await learner.waitForFunction(() => document.getElementById('speed').textContent === '0')
    await learner.waitForTimeout(150)
    await keyboard.press('5')
    await keyboard.up('ArrowDown')
    await next(5)
    await learner.waitForFunction(()=>document.getElementById('history-save-status').hidden)
    await learner.reload()
    await learner.waitForFunction(()=>!document.documentElement.dataset.startup && !document.getElementById('guided-mode').hasAttribute('aria-busy'))
    if (!await learner.locator('#lesson-picker').isVisible()) throw Error('Lesson path did not reopen automatically')
    if (await learner.locator('#lesson').inputValue() !== '5') throw new Error('Resume did not reach lesson 5')
    if (await learner.locator('#lesson-language').inputValue() !== language) throw Error('Lesson language changed on reload')
    return { language, completed: [1, 2, 3, 4], resumedLesson: 5, inspectionReplay: true }
  } catch (error) {
    throw new Error(String(error) + '\n' + await learner.locator('#drive-panel').innerText())
  } finally { if (profile) await learner.close(); else await context.close() }
}
