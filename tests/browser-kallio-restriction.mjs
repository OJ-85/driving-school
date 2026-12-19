import assert from 'node:assert/strict'
import { controllerFrames, installKallioController, runControllerFrames } from './browser-kallio-planned.mjs'

export default async function prohibitedTurn(page,base) {
  const ends={from:'1525997444',to:'edge-139217744-2-1'}
  const {frames,ticks}=await controllerFrames(ends,{
    steerAt:(along,heading)=>along>=42 && heading>0.73 ? -0.85 : 0,
    signalAt:t=>t===444 ? 'left' : undefined,
    observeAt:t=>t===360 ? {check:'mirror-left'} : t===468 ? {check:'shoulder-left'} : {},
  },'off-route')
  await installKallioController(page)
  await page.setViewportSize({width:960,height:640})
  const click=id=>page.locator('#'+id).evaluate(el=>el.click())
  const ready=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  await page.goto(base)
  await ready()
  await click('open-settings')
  await page.locator('#settings-language').selectOption('en')
  await page.locator('#settings form[method=dialog] button').evaluate(el=>el.click())
  async function plan(to) {
    await click('open-kallio-map')
    await page.locator('#kallio-planner summary').evaluate(el=>el.click())
    await page.locator('#kallio-from').selectOption(ends.from)
    await page.locator('#kallio-to').selectOption(to)
    assert.match(await page.locator('#kallio-info').innerText(),/C18 · No left turn · Neljäs linja → Itäinen Papinkatu/)
    assert.equal(await page.locator('#kallio-drawing [data-turn-ban]').count(),1)
  }
  async function drive(inputs) {
    await click('drive-kallio-route')
    await page.locator('#primary:not([disabled])').focus()
    await page.keyboard.press('Enter')
    await page.evaluate(()=>window.kallioFrame())
    return runControllerFrames(page,inputs)
  }
  await plan(ends.to)
  const cues=await drive(frames)
  assert.ok(cues.some(line=>line.includes('Turn right · Siltasaarenkatu') && line.includes('C18 · No left turn')))
  assert.equal(await page.locator('#feedback-title').innerText(),'You made a prohibited left turn')
  assert.match(await page.locator('#feedback-tip').innerText(),/turn right onto Siltasaarenkatu/)
  assert.match(await page.locator('#source').innerText(),/section 8 and Annex 3.3, C18/)
  assert.equal(await page.locator('#rule-events li').count(),1)
  async function checkSource(id) {
    const link=page.locator('#'+id+' li a').filter({hasText:'section 8 and Annex 3.3, C18'})
    assert.equal(await link.getAttribute('href'),'https://www.finlex.fi/fi/lainsaadanto/2018/729')
    assert.equal(await link.locator('..').locator('time').getAttribute('datetime'),'2026-12-19')
  }
  await checkSource('rule-events')
  await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  await click('open-history')
  await checkSource('saved-events')
  await page.locator('#saved-events button').filter({hasText:'prohibited left turn · Neljäs linja → Itäinen Papinkatu'}).evaluate(el=>el.click())
  await page.waitForFunction(()=>document.getElementById('drive-panel').dataset.mode==='replay',null,{polling:25})
  assert.equal(Number(await page.locator('#timeline').inputValue()),ticks)
  await checkSource('rule-events')
  assert.match(await page.locator('#timestamp').innerText(),/You made a prohibited left turn/)
  const checks=page.locator('#observations')
  const warning=await checks.locator('option').filter({hasText:'C18 · No left turn'}).getAttribute('value')
  await checks.selectOption(warning)
  assert.match(await page.locator('#timestamp').innerText(),/Turn right · Siltasaarenkatu.*C18 · No left turn/)
  assert.ok(Number(warning)>0 && Number(warning)<ticks)
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  const to='edge-38026874-1-1'
  await plan(to)
  const directions=await page.locator('#kallio-directions li').allTextContents()
  assert.equal(directions[1],'Continue straight on Neljäs linja · 23 m')
  assert.match(directions[2],/Drive between the blue finish markers/)
  assert.equal(await page.locator('#kallio-drawing [data-arrival="through"]').count(),1)
  const straight=await controllerFrames({...ends,to},{})
  const lines=await drive(straight.frames)
  const approach=lines.findIndex(line=>line.includes('Continue straight · Neljäs linja') && line.includes('C18 · No left turn'))
  assert.ok(approach>=0 && lines.findIndex(line=>line.includes('Drive between the blue finish markers'))>approach)
  assert.equal(await page.locator('#feedback-title').innerText(),'You reached your destination')
  assert.equal(await page.locator('#rule-events li').count(),0)
  return {restriction:1155924,warning:Number(warning),violation:ticks,straight:straight.ticks}
}
