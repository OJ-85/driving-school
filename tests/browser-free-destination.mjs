import assert from 'node:assert/strict'
import {installDriveClock} from './browser-free-reroute.mjs'

export default async function changeDestination(page,base) {
  await page.setViewportSize({width:390,height:844})
  await installDriveClock(page)
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const select=by('free-next-destination')
  const map=by('free-itinerary')
  const summary=map.locator('summary')
  const caption=by('road-caption')
  const step=n=>page.evaluate(n=>window.step(n),n)
  async function language(code,label) {
    await click('open-settings')
    await by('settings-language').selectOption(code)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    assert.equal(await page.getByLabel(label,{exact:true}).count(),1)
  }
  async function resume() {
    await click('primary')
    assert.ok(await select.isHidden())
    await step(1)
    await step(5)
  }
  async function checkReplay() {
    await by('timeline').waitFor()
    const markers=by('junction-guide').locator('button').filter({hasText:'Destination changed'})
    assert.equal(await markers.count(),3)
    const ticks=[]
    for(const [index,transition] of ['Library → Park','Park → No directions','No directions → Market square'].entries()) {
      await markers.nth(index).evaluate(node=>{node.click(); window.step()})
      assert.ok((await by('shared-reading').textContent()).includes(transition))
      const tick=Number(await by('timeline').inputValue())
      assert.ok(tick>(ticks.at(-1)??150))
      ticks.push(tick)
    }
    return ticks
  }

  await page.goto(base)
  await by('startup').waitFor({state:'hidden'})
  await click('free-mode')
  assert.ok(await select.isHidden())
  await by('free-traffic-density').selectOption('busy')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await resume()
  await page.keyboard.down('ArrowUp')
  await step(160)
  await page.keyboard.up('ArrowUp')
  await click('primary')
  assert.equal(await page.getByLabel('Määränpää ajon jatkuessa').inputValue(),'library')
  assert.ok(await by('free-traffic-density').isHidden())
  await summary.evaluate(node=>node.click())
  const start=await map.locator('circle').getAttribute('cy')
  assert.ok(Number(start)>0 && Number(start)<68)
  await select.selectOption('market')
  await select.selectOption('park')
  await language('sv','Mål när körningen fortsätter')
  assert.match(await summary.textContent(),/Parken/)
  await language('en','Destination on resume')
  assert.equal(await select.inputValue(),'park')
  assert.equal(await map.locator('circle').getAttribute('cy'),start)
  assert.match(await map.locator('li').nth(1).textContent(),/Turn right · Torikatu/)
  await resume()
  assert.match(await caption.textContent(),/Turn right · Torikatu/)
  await click('primary')
  await select.selectOption('none')
  assert.ok(await map.isHidden())
  await resume()
  assert.ok(await caption.isHidden())
  assert.match(await by('description').textContent(),/Current street/)
  await click('primary')
  await select.selectOption('market')
  await resume()
  assert.match(await by('description').textContent(),/Market square/)
  await click('free-finish')
  await step(2)
  await by('review').waitFor()
  await click('review')
  const ticks=await checkReplay()

  await page.reload()
  await by('startup').waitFor({state:'hidden'})
  await click('open-history')
  await by('history-replay').waitFor()
  await click('history-replay')
  assert.deepEqual(await checkReplay(),ticks)
  return {ticks,archived:true,languages:3}
}
