// Complete a mixed theory round, exercise replay and still modes, and retry the missed card.
async root => {
  const context = await root.context().browser().newContext({viewport:{width:980,height:760}})
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    await page.locator('#exercise-filters summary').click()
    await page.locator('#exercise-topic').selectOption('Kaarreharjoitus')
    await page.locator('#open-theory').click()
    const answers = {'Miten valitset':0,'Sumu tihenee':1,'Jalankulkija on astumassa':2,
      'Pitääkö sinun':0,'Saatko tässä':1,'Onko jalankulkijalle':0,
      'Mihin muutokseen':1,'Mikä aiheuttaa':0,'Kuka voi':2}
    const assert = (ok,msg) => { if (!ok) throw Error(msg) }
    const seen = new Set(), kinds = {}, prompt = page.locator('#theory-question')
    let first
    async function answer(wrong = false) {
      const text = await prompt.textContent()
      const key = Object.keys(answers).find(prefix => text.startsWith(prefix))
      assert(key,'Unexpected prompt: '+text)
      const radio = page.locator('#theory-answers input[value="'+(wrong ? (answers[key]+1)%2 : answers[key])+'"]')
      assert(await page.locator('#theory-submit').isDisabled(),'Premature submit')
      await radio.check()
      await page.locator('#theory-submit').click()
      assert(await radio.isDisabled(),'Answer can change')
      assert(await page.locator('#theory-drive').isVisible() === wrong,'Unexpected exercise recommendation')
      assert((await page.locator('#theory-law').textContent()).includes('§'),'Missing legal feedback')
      assert((await page.locator('#theory-reason').textContent()).length > 20,'Missing explanation')
    }
    for (let i=0; i<6; i++) {
      await page.locator('#theory-form').waitFor()
      const text = await prompt.textContent()
      if (!i) first = text
      assert(!seen.has(text),'Repeated card')
      seen.add(text)
      const kind = (await page.locator('#theory-counter').textContent()).split(' · ')[0]
      kinds[kind] = (kinds[kind] || 0)+1
      if (kind === 'Monivalinta') assert(await page.locator('.viewport').isHidden(),'Unexpected road scene')
      else {
        await page.locator('canvas[aria-label="Teoriakysymyksen liikennetilanne"]').first().waitFor()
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
      await answer(i === 0)
      if (!i) {
        const name = (await page.locator('#theory-drive').innerText()).split(' · ')[1]
        await page.locator('#theory-drive').click()
        assert(await page.locator('#title').innerText() === name,'Wrong recommended exercise')
        assert(await page.locator('#exercise-topic').inputValue() === '','Filter hid the recommended exercise')
        await page.locator('#primary').click()
        await page.locator('#stage').filter({hasText:'Harjoitus käynnissä'}).waitFor()
        await page.keyboard.press('Escape')
        await page.locator('#leave').click()
        await page.getByRole('button',{name:'Jatka teoriaharjoitusta'}).click()
        assert(await prompt.innerText() === first && await page.locator('#theory-drive').isVisible(),'Lost feedback after driving')
        assert(await page.locator('#theory-answers input:checked').isDisabled(),'Resumed answer was editable')
      }
      await page.locator('#theory-next').click()
    }
    assert(Object.keys(kinds).length === 3 && Object.values(kinds).every(count => count === 2),'Unbalanced round')
    assert((await prompt.innerText()) === '5/6 oikein' && await page.locator('#theory-scores li').count() === 3,'Incorrect report')
    await page.setViewportSize({width:390,height:844})
    await page.locator('#theory-repeat').click()
    assert(await prompt.innerText() === first,'Retry card changed')
    await answer()
    await page.locator('#theory-next').click()
    assert(await prompt.innerText() === '1/1 oikein' && await page.locator('#theory-repeat').isHidden(),'Retry result')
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
    if ((await page.locator('#theory-counter').textContent()).startsWith('Monivalinta')) {
      await answer()
      await page.locator('#theory-next').click()
    }
    await page.locator('#theory-description[open]').waitFor()
    assert((await page.locator('#theory-media-status').innerText()).includes('sanallisen kuvauksen'),'Missing fallback')
    await answer()
    return {kinds,score:'5/6',retry:'1/1',saved,accessibleFallback:true}
  } finally { await context.close() }
}
