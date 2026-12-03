// Complete a mixed theory round, drive a recommended exercise, and retry each missed card.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:980,height:760}})
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    await page.locator('#exercise-filters summary').click()
    await page.locator('#exercise-topic').selectOption('Kaarreharjoitus')
    const cornerExercises = await page.locator('#exercise option').allTextContents()
    await page.locator('#open-theory').click()
    const visualAnswers = {'Pitääkö sinun':0,'Saatko tässä':1,'Onko jalankulkijalle':0,
      'Miksi pidät väliä bussiin':1,'Mitä pysäkillä seisovan bussin':0,'Vaunun etuosa on juuri':2,
      'Mihin muutokseen':1,'Mikä aiheuttaa':0,'Kuka voi':2,'Miksi kuljettaja aloittaa':0,'Mikä näkyvyyttä rajoittava':1,
      'Kenen kulku vaarantuisi':2,'Mitä on tarkistettava ensimmäisen':0,'Miksi nopeutta kannattaa sovittaa':0,'Miksi edellä ajavan jarruvalojen':1,'Miten toimit, kun vastaantulija':1}
    const assert = (ok,msg) => { if (!ok) throw Error(msg) }
    const seen = new Set(), kinds = {}, prompt = page.locator('#theory-question')
    const missed = new Map()
    const textPrompts = [], readingTitles = new Set()
    let tookDrive = false
    async function answer(correctLabel) {
      const text = await prompt.textContent()
      const key = Object.keys(visualAnswers).find(prefix => text.startsWith(prefix))
      const index = key ? (tookDrive ? visualAnswers[key] : (visualAnswers[key]+1)%2) : 0
      const radio = correctLabel ? page.getByRole('radio',{name:correctLabel,exact:true})
        : page.locator('#theory-answers input[value="'+index+'"]')
      assert(await page.locator('#theory-submit').isDisabled(),'Premature submit')
      await radio.check()
      await page.locator('#theory-submit').click()
      assert(await radio.isDisabled(),'Answer can change')
      const verdict = await page.locator('#theory-verdict').innerText()
      const wrong = verdict.startsWith('Oikea vastaus on: ')
      const solution = verdict.replace(/^(Oikein\. |Oikea vastaus on: )/,'')
      const selected = await radio.evaluate(node => node.parentElement.textContent)
      assert(wrong === (selected !== solution),'Verdict disagrees with selection')
      assert(await page.locator('#theory-drive').isVisible() === wrong,'Unexpected exercise recommendation')
      assert(/§|liite/.test(await page.locator('#theory-law').textContent()),'Missing legal feedback')
      assert((await page.locator('#theory-reason').textContent()).length > 20,'Missing explanation')
      const reading = page.locator('#theory-reading a')
      if (await reading.isVisible()) {
        assert((await reading.innerText()).length > 0,'Missing reading title')
        assert((await reading.getAttribute('href')).startsWith('https://'),'Reading link is unavailable')
        readingTitles.add(await reading.innerText())
      }
      if (correctLabel) assert(!wrong,'Retry rejected the displayed solution')
      return wrong ? solution : null
    }
    for (let i=0; i<6; i++) {
      await page.locator('#theory-form').waitFor()
      const text = await prompt.textContent()

      assert(!seen.has(text),'Repeated card')
      seen.add(text)
      const kind = (await page.locator('#theory-counter').textContent()).split(' · ')[0]
      kinds[kind] = (kinds[kind] || 0)+1
      if (kind === 'Monivalinta') {
        textPrompts.push(text)
        assert(await page.locator('.viewport').isHidden(),'Unexpected road scene')
      }
      else {
        if (kind === 'Liikennetilannekuva') {
          const image = page.locator('#theory-picture img')
          await image.waitFor()
          assert(await image.evaluate(node => node.naturalWidth === 800 && node.naturalHeight === 600 && node.alt.length > 20),'Missing road image')
        } else await page.locator('canvas[aria-label="Teoriakysymyksen liikennetilanne"]').first().waitFor()
        await page.locator('#theory-description summary').click()
        assert((await page.locator('#theory-description p').innerText()).length > 20,'Missing scene description')
        if (kind === 'Riskientunnistus') {
          const play = page.locator('#theory-play')
          await play.click()
          assert(await play.innerText() === 'Tauko','Playback failed')
          await play.click()
          assert(await play.innerText() === 'Jatka toistoa','Pause failed')
        } else {
          assert(await page.locator('#theory-play').isHidden(),'Still has a play button')
          assert((await page.locator('#theory-answers label').allTextContents()).join('/') === 'Kyllä/Ei','Binary answers')
        }
      }
      const solution = await answer()
      if (solution) missed.set(text,solution)
      if (solution && !tookDrive) {
        tookDrive = true
        const recommendation = await page.locator('#theory-drive').innerText()
        await page.locator('#theory-drive').click()
        const name = await page.locator('#title').innerText()
        assert(recommendation === 'Avaa ajoharjoitus · ' + name,'Wrong recommended exercise')
        const expectedTopic = cornerExercises.includes(name) ? 'Kaarreharjoitus' : ''
        assert(await page.locator('#exercise-topic').inputValue() === expectedTopic,'Incorrect recommended exercise filter')
        await page.locator('#primary').click()
        await page.locator('#stage').filter({hasText:'Harjoitus käynnissä'}).waitFor()
        await page.keyboard.press('Escape')
        await page.locator('#leave').click()
        await page.getByRole('button',{name:'Jatka teoriaharjoitusta'}).click()
        assert(await prompt.innerText() === text && await page.locator('#theory-drive').isVisible(),'Lost feedback after driving')
        assert(await page.locator('#theory-answers input:checked').isDisabled(),'Resumed answer was editable')
      }
      await page.locator('#theory-next').click()
    }
    assert(Object.keys(kinds).length === 3 && Object.values(kinds).every(count => count === 2),'Unbalanced round')
    assert(tookDrive,'Missed question did not lead to driving practice')
    const score = (6-missed.size)+'/6'
    assert((await prompt.innerText()) === score+' oikein' && await page.locator('#theory-scores li').count() === 3,'Incorrect report')
    await page.setViewportSize({width:390,height:844})
    await page.locator('#theory-repeat').click()
    const retried = new Set()
    for (let i=0; i<missed.size; i++) {
      const text = await prompt.innerText()
      assert(missed.has(text) && !retried.has(text),'Retry card changed')
      retried.add(text)
      await answer(missed.get(text))
      await page.locator('#theory-next').click()
    }
    const retry = missed.size+'/'+missed.size
    assert(await prompt.innerText() === retry+' oikein' && await page.locator('#theory-repeat').isHidden(),'Retry result')
    await page.locator('#theory-new').click()
    await page.locator('#theory-form').waitFor()
    await page.locator('#theory-leave').click()
    assert(await page.locator('#drive-panel').isVisible() && await page.locator('#open-theory').evaluate(node => node === document.activeElement),'Drive picker not restored')
    await page.reload()
    const saved = await page.evaluate(() => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const request = db.transaction('passed-tasks').objectStore('passed-tasks').getAllKeys()
        request.onsuccess = () => { db.close(); resolve(request.result.filter(key => String(key).startsWith('teoria/')).length) }
        request.onerror = () => { db.close(); reject(request.error) }
      }
    }))
    assert(saved === 6,'Mastery lost on reload')

    // On devices without WebGL the same round remains answerable via its scene descriptions.
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type.startsWith('webgl') ? null : get.call(this,type,...args)
      }
    })
    await page.reload()
    await page.locator('#open-theory').click()
    await page.locator('#theory-form').waitFor()
    let sawPicture = false, sawRisk = false
    for (let i=0; i<6 && !(sawPicture && sawRisk); i++) {
      const format = (await page.locator('#theory-counter').textContent()).split(' · ')[0]
      if (format === 'Liikennetilannekuva') {
        await page.locator('#theory-picture img').waitFor()
        sawPicture = true
      }
      if (format === 'Riskientunnistus') {
        await page.locator('#theory-description[open]').waitFor()
        assert((await page.locator('#theory-media-status').innerText()).includes('sanallisen kuvauksen'),'Missing fallback')
        sawRisk = true
      }
      await answer()
      await page.locator('#theory-next').click()
    }
    assert(sawPicture && sawRisk,'Missing no-WebGL coverage')
    return {kinds,textPrompts,readingTitles:[...readingTitles],score,retry,saved,accessibleFallback:true}
  } finally { await context.close() }
}
