// Follow the learner-visible cues and complete the closed-course lessons in order.
async page => {
  const language = await page.evaluate(() => new URL(location.href).searchParams.get('handlingLanguage')) || 'fi'
  const expected = {
    fi: {door:'Sulje ovi', closed:'Ovi suljettu', belt:'Kiinnitä vyö', fastened:'Vyö kiinnitetty', high:'Korkea', finish:'Päätä tarkastus',
      mirrors:['Vasen sivupeili','Taustapeili','Oikea sivupeili'], complete:'Kaikki kolme peiliä tarkistettu.', shoulder:'Oikean olan yli',
      seatCue:'Tarkista peilit istuimen säädön jälkeen', opening:'Opettaja · Tunti 1', space:'Välilyönti',
      stop:/keskelle [01] m/, park:'siniseen ruutuun ja valitse'},
    sv: {door:'Stäng dörren', closed:'Dörren stängd', belt:'Spänn fast bältet', fastened:'Bältet fastspänt', high:'Hög', finish:'Avsluta kontrollen',
      mirrors:['Vänster sidospegel','Innerbackspegel','Höger sidospegel'], complete:'Alla tre speglar kontrollerade.', shoulder:'Över höger axel',
      seatCue:'Kontrollera sedan speglarna', opening:'Lärare · Lektion 1', space:'Mellanslag',
      stop:/\b[01] m till rutans mitt/, park:'blå rutan och välj P'},
    en: {door:'Close the door', closed:'Door closed', belt:'Fasten seat belt', fastened:'Seat belt fastened', high:'High', finish:'Finish inspection',
      mirrors:['Left side mirror','Interior mirror','Right side mirror'], complete:'All three mirrors checked.', shoulder:'Over the right shoulder',
      seatCue:'Then check the mirrors', opening:'Instructor · Lesson 1', space:'Space',
      stop:/\b[01] m to the centre/, park:'blue bay and hold the brake'},
  }[language]
  const context = await page.context().browser().newContext()
  const learner = await context.newPage()
  learner.setDefaultTimeout(20000)
  try {
    if (language !== 'fi') await context.addInitScript(() => {
      localStorage.setItem('ajovuoro.key-bindings', JSON.stringify({version:1, keys:{'mirror-left':'Space'}}))
    })
    await learner.goto(page.url())
    const button = name => learner.getByRole('button', { name, exact: true })
    const cue = learner.locator('#description')
    const gear = learner.locator('#gear')
    const keyboard = learner.keyboard
    const start = () => learner.locator('#primary').click()
    const next = async n => {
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
    await button('Opetuspolku').click()
    await learner.locator('#lesson-language').selectOption(language)
    await start()
    await cue.filter({hasText:expected.seatCue}).waitFor()
    await learner.locator('#instructor-remark').filter({hasText:expected.opening}).waitFor()
    await button(expected.finish).click()
    await learner.locator('#feedback-body').filter({ hasText: 'ovi, istuin, turvavyö, peilit' }).waitFor()
    await learner.locator('#primary').click()
    await button(expected.door).click()
    await learner.getByRole('button', {name:expected.closed, pressed:true}).waitFor()
    await button(expected.high).click()
    await button(expected.belt).click()
    await learner.getByRole('button', {name:expected.fastened, pressed:true}).waitFor()
    if (language !== 'fi') await learner.locator('#cabin-mirrors').filter({hasText:expected.space}).waitFor()
    await look(language === 'fi' ? '1' : 'Space', expected.mirrors[0])
    await look('2', expected.mirrors[1])
    await look('3', expected.mirrors[2])
    await learner.locator('#cabin-mirrors').filter({hasText:expected.complete}).waitFor()
    await button(expected.finish).click()
    await learner.locator('#review').click()
    await learner.getByLabel('Katsehavainnot').selectOption({ index: 1 })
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
    await cue.filter({ hasText: expected.park }).waitFor()
    await keyboard.up('ArrowUp')
    await keyboard.down('ArrowDown')
    await learner.waitForFunction(() => document.getElementById('speed').textContent === '0')
    await learner.waitForTimeout(150)
    await keyboard.press('5')
    await keyboard.up('ArrowDown')
    await next(5)
    await learner.reload()
    await button('Opetuspolku').click()
    if (await learner.locator('#lesson').inputValue() !== '5') throw new Error('Resume did not reach lesson 5')
    return { language, completed: [1, 2, 3, 4], resumedLesson: 5, inspectionReplay: true }
  } catch (error) {
    throw new Error(String(error) + '\n' + await learner.locator('#drive-panel').innerText())
  } finally { await context.close() }
}
