import assert from 'node:assert/strict'
import {installDriveClock} from './browser-free-reroute.mjs'

// Measure the same driver view with all three mirrors enabled. The canvas
// counters are for the main pass, before the mirror passes are submitted.
export default async function freeScenery(page,base) {
  await page.setViewportSize({width:1280,height:720})
  await installDriveClock(page)
  const by=id=>page.locator('#'+id)
  const click=id=>by(id).evaluate(node=>node.click())
  const results={}
  for(const quality of ['low','standard']) {
    await page.goto(base)
    await by('startup').waitFor({state:'hidden'})
    await click('open-settings')
    await by('graphics-quality').selectOption(quality)
    await page.locator('#settings form[method=dialog] button').evaluate(node=>node.click())
    await click('free-mode')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(()=>{window.step(1);window.step(8)})
    assert.equal(await page.locator('#mirrors .mirror:visible').count(),3)
    const canvas=page.locator('main canvas').first()
    const sample=()=>canvas.evaluate(el=>({calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles)}))
    const start=await sample()
    await page.keyboard.down('ArrowUp')
    await page.evaluate(()=>window.step(400))
    await page.keyboard.up('ArrowUp')
    const approach=await sample()
    assert.ok(Number(await by('speed').textContent())>0,'car has moved towards the junction')
    // Bound geometry growth independently of the test machine's frame rate.
    for(const {calls,triangles} of [start,approach]) {
      assert.ok(calls>0 && calls<=170,`${quality} draw calls: ${calls}`)
      assert.ok(triangles>0 && triangles<=52000,`${quality} triangles: ${triangles}`)
    }
    results[quality]={start,approach}
  }
  return results
}
