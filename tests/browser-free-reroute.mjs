import assert from 'node:assert/strict'

export async function installDriveClock(page) {
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=fn=>pending.push(fn)
    window.step=(ticks=1)=>{
      while(ticks>0) {
        const count=Math.min(ticks,8)
        ticks-=count
        time+=count*1000/60+0.000001
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    }
  })
}

export default async function reroute(page,base) {
  await page.setViewportSize({width:980,height:700})
  await installDriveClock(page)
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const text=id=>by(id).textContent()
  const ready=()=>by('startup').waitFor({state:'hidden'})
  async function checkReplay() {
    await by('timeline').waitFor()
    const moment=by('junction-guide').locator('button').filter({hasText:'Route changed · Library'})
    await moment.evaluate(node=>{node.click(); window.step()})
    const tick=await by('timeline').inputValue()
    assert.match(await text('shared-reading'),/Suggested · Left turn · Torikatu\nYour route · Straight ahead · Keskuskatu/)
    assert.match(await text('junction-phase'),/Turn left · Kirjastokatu/)
    assert.equal(await by('free-suggested-exit').getAttribute('d'),'M0 -2.5l-18 0')
    await by('timeline').evaluate(node=>{
      node.value=String(Number(node.value)-1)
      node.dispatchEvent(new Event('input',{bubbles:true}))
      window.step()
    })
    assert.doesNotMatch(await text('shared-reading'),/Suggested/)
    assert.equal(await by('free-suggested-exit').getAttribute('d'),'')
    await by('observations').selectOption(tick)
    assert.equal(await by('timeline').inputValue(),tick)
    return tick
  }

  await page.goto(base)
  await ready()
  await click('open-settings')
  await by('settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
  await click('free-mode')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  await page.evaluate(()=>{
    window.step()
    window.step(150)
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true}))
    window.step(560)
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowUp',bubbles:true}))
  })
  await click('primary')
  const map=by('free-itinerary')
  await map.locator('summary').evaluate(node=>node.click())
  assert.match(await map.locator('li').nth(1).textContent(),/Turn left · Kirjastokatu/)
  await click('primary')
  await by('free-finish').waitFor()
  await page.evaluate(()=>window.step())
  await click('free-finish')
  await page.evaluate(()=>window.step(2))
  await by('review').waitFor()
  await click('review')
  const tick=await checkReplay()

  await page.reload()
  await ready()
  await click('open-history')
  await by('history-replay').waitFor()
  await click('history-replay')
  assert.equal(await checkReplay(),tick)
  return {tick,paused:true,archived:true}
}
