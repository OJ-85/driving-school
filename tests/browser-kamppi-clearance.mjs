import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
import { beginStationDrive } from './browser-kamppi-crossings.mjs'
import { runControllerFrames } from './browser-kallio-planned.mjs'

export default async function closePassDrive(page,base) {
  const {clearanceDrive}=await tsImport('./kamppi-controller.ts',import.meta.url)
  const {state,frames}=await clearanceDrive()
  const passes=state.events.filter(e=>e.rule==='carNearMiss')
  assert.deepEqual(passes.map(e=>e.carIndex),[1,0])
  const {input,click,ready}=await beginStationDrive(page,base,frames,{
    id:'queue',start:'Drive in traffic to Asema-aukio',title:'In traffic to Asema-aukio',other:'Two cars ahead',
  })
  await runControllerFrames(page,input)
  await page.locator('#rule-events li').first().waitFor({state:'attached'})
  if (process.env.STATION_SCREENSHOTS) await page.screenshot({path:'output/clearance-result.png'})
  const events=page.locator('#rule-events li').filter({hasText:'Near miss with another car'})
  assert.equal(await events.count(),2,'Live report · '+(await page.locator('#rule-events').textContent()).slice(0,320))
  assert.match(await events.first().innerText(),/Blue car · Kaivokatu/)
  assert.match(await events.last().innerText(),/Red car · Kaivokatu/)
  await page.locator('#history-save-status').waitFor({state:'hidden'})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await page.locator('#saved-events li').first().waitFor({state:'attached'})
  const saved=page.locator('#saved-events li').filter({hasText:'Near miss with another car'})
  assert.equal(await saved.count(),2,'Saved report · '+(await page.locator('#saved-events').textContent()).slice(0,320))
  assert.match(await saved.first().innerText(),/Practice clearance between cars/)
  await saved.first().locator('button').evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  const ticks=[]
  for (const {tick,closePass,carIndex} of passes) {
    const colour=carIndex===1 ? 'Blue car' : 'Red car'
    const label=colour+' · Clearance was '+Math.round(closePass.gap*100)+' cm'
    const option=page.locator('#observations option').filter({hasText:label})
    assert.equal(await option.count(),1,label)
    if (ticks.length) await page.locator('#observations').selectOption(await option.getAttribute('value'))
    await page.evaluate(()=>window.kallioFrame())
    assert.equal(await page.locator('#camera').textContent(),'Switch to driver view')
    assert.equal(await page.locator('#timeline').inputValue(),String(tick))
    const timestamp=await page.locator('#timestamp').innerText()
    assert.ok(timestamp.includes(label),timestamp)
    assert.ok((await page.locator('#shared-reading').innerText()).includes(label))
    assert.match(await page.locator('#station-gap').getAttribute('d'),/^M.+ L/)
    assert.match(timestamp,/at 20 km\/h\. The other car was travelling at 0 km\/h\./)
    if (process.env.STATION_SCREENSHOTS) await page.screenshot({path:'output/clearance-'+carIndex+'.png'})
    ticks.push(tick)
  }
  return {ticks}
}
