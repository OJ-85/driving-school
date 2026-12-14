async root => {
  const context = await root.context().browser().newContext()
  try {
    await context.addInitScript(() => {
      let time=0, callbacks=[]
      window.requestAnimationFrame=fn=>callbacks.push(fn)
      window.advanceFrames=count=>{
        for(let i=0;i<count;) {
          const n=Math.min(8,count-i)
          const pending=callbacks
          callbacks=[]
          time+=n*1000/60+0.000001
          pending.forEach(fn=>fn(time))
          i+=n
        }
      }
    })
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const click=selector=>page.locator(selector).evaluate(node=>node.click())
    const frames=n=>page.evaluate(n=>window.advanceFrames(n),n)
    const title=page.locator('#title')
    const retry='#rule-events button[aria-describedby^="rule-event-"]'
    const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup && !document.getElementById('primary').disabled && !document.getElementById('guided-mode').disabled,null,{polling:25})
    await page.goto(root.url())
    await ready()
    await click('#guided-mode')
    await ready()
    await click('#primary')
    await frames(1)
    await frames(2)
    await click('[data-cabin="door"]')
    await frames(365)
    await click('[data-cabin="finish"]')
    await frames(2)
    await page.locator(retry).waitFor()
    await click(retry)
    await title.filter({hasText:'Harjoittele ennen virhettä'}).waitFor()
    if(!(await page.locator('#description').innerText()).includes('4 s myöhemmin')) throw Error('Wrong retry interval')
    await click('#primary')
    await frames(2)
    if(await page.locator('[data-cabin="door"]').innerText()!=='Ovi suljettu') throw Error('Earlier cabin state lost')
    if(await page.locator('#instructor-remark').textContent()) throw Error('Lesson introduction repeated on retry')
    for(const action of ['seat-high','belt']) {
      await click('[data-cabin="'+action+'"]')
      await frames(2)
    }
    for(const key of ['1','2','3']) {
      await page.keyboard.down(key)
      await frames(3)
      await page.keyboard.up(key)
      await frames(2)
    }
    await click('[data-cabin="finish"]')
    await frames(2)
    await page.locator('#description').filter({hasText:'Ajo jatkui palautuskohdasta'}).waitFor()
    if(await page.locator('#continue-lesson').isVisible()) throw Error('A retry awarded lesson credit')
    if(await page.locator(retry).count()) throw Error('Clean retry still has the old fault')
    await click('#open-history')
    const picker=page.locator('#history-drive')
    await page.waitForFunction(()=>document.getElementById('history-drive').options.length===2,null,{polling:25})
    const original=await picker.locator('option').last().getAttribute('value')
    await page.reload()
    await ready()
    await click('#open-history')
    await picker.selectOption(original)
    await click('#history-replay')
    await page.locator(retry).waitFor()
    const originalTicks=Number(await page.locator('#timeline').getAttribute('max'))
    if(originalTicks<360) throw Error('Original recording was truncated')
    await click(retry)
    await click('#primary')
    await frames(2)
    if(await page.locator('[data-cabin="door"]').innerText()!=='Ovi suljettu') throw Error('Archive retry lost recorded inputs')
    await click('[data-cabin="finish"]')
    await frames(2)
    await page.locator(retry).waitFor()
    await click('#review')
    const retriedTicks=Number(await page.locator('#timeline').getAttribute('max'))
    if(retriedTicks < originalTicks-240 || retriedTicks > originalTicks-230) throw Error('Resume did not start at the expected recording tick')
    const tick=async()=>Number(await page.locator('#timeline').inputValue())
    if(await tick()!==originalTicks-240) throw Error('Wrong initial replay frame')
    await page.locator('#jump').filter({hasText:'Näytä ensimmäinen uusi tapahtuma'}).waitFor()
    await click('#jump')
    if(await tick()!==retriedTicks) throw Error('Wrong new event position')
    await click('#retry-start')
    if(await tick()!==originalTicks-240) throw Error('Wrong restart frame')
    return {originalTicks,retriedTicks,cleanPracticeOnly:true,restoredArchive:true}
  } finally {await context.close()}
}
