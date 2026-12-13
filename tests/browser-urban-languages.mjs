import assert from 'node:assert/strict'

// Drive in one language, change it on the result screen, then reopen from history.
export default async function urbanLanguages(page,base) {
  await page.addInitScript(()=>{
    let time=0, pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.advance=()=>{
      time+=1000/10+0.000001
      const callbacks=pending
      pending=[]
      callbacks.forEach(fn=>fn(time))
    }
  })
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const text=id=>by(id).textContent()
  const ready=()=>page.waitForFunction(()=>!document.documentElement.dataset.startup,null,{polling:25})
  const language=async value=>{
    await click('open-settings')
    await by('settings-language').selectOption(value)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  }
  await page.goto(base)
  await ready()
  const results=[]
  for (const drive of [
    {id:'koivula-pedestrian-cold-start',live:'en',saved:'sv',weather:'Winter · snowfall · snow-covered road',
      title:'Misted windows on a winter morning',cue:/Switch on the demister/,error:/You drove with misted windows/,
      marker:'Demister on',translatedMarker:'Avimning på',translatedError:/Du körde med immiga rutor/,translatedTitle:'Immiga rutor en vintermorgon'},
    {id:'koivula-bicycle-street',live:'sv',saved:'en',weather:'Sommar · torr väg',
      title:'Följ cyklistens fart',cue:/Cykelgatan börjar/,error:/Kollision med en annan trafikant/,
      marker:'Cyklisten börjar cykla',translatedMarker:'Cyclist moves off',translatedError:/Collision with another street user/,translatedTitle:'Following a cyclist’s pace'},
  ]) {
    await language(drive.live)
    await by('exercise').selectOption(drive.id)
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    assert.equal(await text('title'),drive.title)
    assert.equal(await text('conditions'),drive.weather)
    assert.equal(await page.locator('canvas').first().getAttribute('aria-label'),drive.title)
    assert.doesNotMatch(await text('description'),/Finnish only|bara på finska/)
    await click('primary')
    await page.evaluate(()=>window.advance())
    assert.match(await text('description'),drive.cue)
    if (drive.id.endsWith('cold-start')) {
      await click('demister-switch')
      await page.evaluate(()=>window.advance())
      assert.match(await text('description'),/Warm air is clearing/)
    }
    await page.keyboard.down('ArrowUp')
    await page.evaluate(()=>{
      for (let i=0;i<200 && document.getElementById('review').hidden;i++) window.advance()
    })
    await page.keyboard.up('ArrowUp')
    assert.equal(await by('review').isVisible(),true)
    assert.match(await text('rule-events'),drive.error)
    async function seek(label) {
      const tick=await by('observations').locator('option').filter({hasText:label}).first().getAttribute('value')
      assert.ok(Number(tick)>0)
      await by('observations').selectOption(tick)
      assert.equal(await by('timeline').inputValue(),tick)
      return tick
    }
    await click('review')
    const tick=await seek(drive.marker)
    await click('primary')
    await language(drive.saved)
    assert.equal(await text('title'),drive.translatedTitle)
    assert.match(await text('rule-events'),drive.translatedError)
    await page.reload()
    await ready()
    await click('open-history')
    await by('saved-events').locator('span').filter({hasText:drive.translatedError}).first().waitFor({state:'attached'})
    await click('history-replay')
    await by('replay-tools').waitFor()
    assert.equal(await text('title'),drive.translatedTitle)
    assert.equal(await by('conditions').getAttribute('lang'),drive.saved)
    assert.equal(await seek(drive.translatedMarker),tick)
    results.push({id:drive.id,tick})
    await page.reload()
    await ready()
  }
  return results
}
