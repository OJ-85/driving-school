import assert from 'node:assert/strict'
import { controllerFrames, installKallioController } from './browser-kallio-planned.mjs'
import { tsImport } from 'tsx/esm/api'

export default async function cyclistEncounter(page,base) {
  const ends={from:'1525997464',to:'1525997444'}
  const {cyclistStopAt}=await tsImport('../src/sim/kallio-cyclist.ts',import.meta.url)
  const {frames,ticks}=await controllerFrames(ends,{releaseCyclistAt:cyclistStopAt+0.03},'collision')
  await installKallioController(page)
  await page.setViewportSize({width:960,height:640})
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const ready=target=>target.waitForFunction(()=>!!document.getElementById('drive-panel') && !document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  await page.goto(base)
  await ready(page)
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  await click('open-kallio-map')
  await page.locator('#kallio-planner:not([hidden]) summary').evaluate(el=>el.click())
  await page.locator('#kallio-from').selectOption(ends.from)
  await page.locator('#kallio-to').selectOption(ends.to)
  assert.match(await page.locator('#kallio-info').innerText(),/Cyclist at the Agricolankatu crossing/)
  await click('drive-kallio-route')
  await page.locator('#primary:not([disabled])').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(()=>window.kallioFrame())
  const cues=await page.evaluate(batch=>batch.map(frame=>window.kallioFrame(frame)),frames)
  assert.ok(cues.some(line=>line.includes('cyclist approaching on the shared path')))
  assert.ok(cues.some(line=>line.includes('cyclist is crossing the road')))
  assert.equal(await page.locator('#feedback-title').innerText(),'Contact with a cyclist')
  assert.match(await page.locator('#feedback-tip').innerText(),/room to finish safely/)
  assert.match(await page.locator('#source').innerText(),/section 4/i)
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  const history=await page.context().newPage()
  await page.close()
  await history.goto(base,{waitUntil:'commit'})
  await ready(history)
  await history.locator('#open-history').evaluate(button=>button.click())
  await history.locator('#saved-events button').filter({hasText:'Agricolankatu'}).first().evaluate(button=>button.click())
  await history.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay')
  assert.equal(Number(await history.locator('#timeline').inputValue()),ticks)
  assert.match(await history.locator('#timestamp').innerText(),/Contact with a cyclist/)
  return {impactTick:ticks}
}
