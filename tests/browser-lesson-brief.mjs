import assert from 'node:assert/strict'

// Use the normal first-visit path, including real progress saved by the inspection.
export default async function lessonBrief(root, base) {
  const page = await root.context().browser().newPage({viewport:{width:1280,height:720}})
  const by = id => page.locator('#'+id)
  const button = name => page.getByRole('button',{name,exact:true})
  const checks = []
  async function check(lesson, language) {
    await by('lesson-goal').waitFor()
    await by('physics-loading').waitFor({state:'hidden'})
    assert.equal(await by('lesson').inputValue(),String(lesson))
    assert.equal(await by('lesson-goal').getAttribute('lang'),language)
    assert.ok(await by('primary').isEnabled())
    for (const [width,height] of [[1024,600],[1280,720]]) {
      await page.setViewportSize({width,height})
      const obscured = await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const panel = document.getElementById('drive-panel').getBoundingClientRect()
        const bar = document.getElementById('actions').getBoundingClientRect()
        return ['lesson','stage','title','lesson-goal','description','primary'].filter(id=>{
          const el = document.getElementById(id)
          const r = el.getBoundingClientRect()
          return !el.textContent.trim() || r.top < panel.top-1 || r.bottom > innerHeight+1 ||
            (id !== 'primary' && r.bottom > bar.top+1) ||
            !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
        })
      })
      assert.deepEqual(obscured,[],language+' lesson '+lesson+' at '+width+'px obscured '+obscured)
      checks.push([lesson,language,width])
    }
  }
  try {
    await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{value:false}))
    await page.goto(base+'?seed=fixed')
    await check(1,'fi')
    for (const language of ['sv','en','fi']) {
      await by('lesson-language').selectOption(language)
      await page.reload()
      await check(1,language)
    }
    await by('primary').click()
    for (const name of ['Sulje ovi','Korkea','Kiinnitä vyö']) await button(name).click()
    for (const [key,label] of [['1','Vasen sivupeili'],['2','Taustapeili'],['3','Oikea sivupeili']]) {
      await page.keyboard.down(key)
      await by('gaze').filter({hasText:label}).waitFor()
      await page.keyboard.up(key)
    }
    await button('Päätä tarkastus').click()
    await by('continue-lesson').click()
    assert.ok(await by('title').evaluate(el=>document.activeElement===el))
    await check(2,'fi')
    await page.reload()
    await check(2,'fi')

    // Extra practice can start from an already completed lesson.
    await by('lesson').selectOption('1')
    await by('lesson-extras').locator('summary').click()
    const extra = by('lesson-extras').locator('button').first()
    await extra.click()
    assert.equal(await by('exercise').inputValue(),'course-technical-inspection')
    assert.equal(await by('return-lesson').innerText(),'Palaa tunnille 1')
    await by('guided-mode').click()
    assert.equal(await by('lesson').inputValue(),'1','Extra practice must return to the completed lesson')
    assert.equal(await by('primary').innerText(),'Kertaa tehtävä')
    assert.ok(await extra.evaluate(el=>document.activeElement===el))
    await extra.click()
    await by('exercise').selectOption('koivula-pedestrian')
    assert.ok(await by('return-lesson').isHidden())
    await by('guided-mode').click()
    assert.equal(await by('lesson').inputValue(),'2','A different exercise must clear the temporary return point')

    // At the end of the series, resume the first skipped lesson. Only a
    // deliberate selection should make a later skipped lesson take priority.
    await by('lesson-series').selectOption('risk')
    for (const number of [17,18,19,20]) {
      assert.equal(await by('lesson').inputValue(),String(number))
      await by('lesson-skip').locator('summary').click()
      await by('skip-lesson').click()
      await page.waitForFunction(n=>document.getElementById('lesson').value!==String(n),number)
    }
    assert.equal(await by('lesson').inputValue(),'17')
    await page.reload()
    await by('lesson-goal').waitFor()
    assert.equal(await by('lesson').inputValue(),'17')
    await by('lesson').selectOption('20')
    await page.reload()
    await by('lesson-goal').waitFor()
    assert.equal(await by('lesson').inputValue(),'20')
    return {checks:checks.length,resumed:2,afterLastSkip:17,revisited:20}
  } finally { await page.close() }
}
